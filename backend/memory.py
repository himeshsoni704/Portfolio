"""Conversation context (RAM) and optional saved preferences (SQLite).

Sessions: the server creates an unguessable id. Only a hash of it is stored on
disk. Saved memory holds topic tags and a detail level from fixed lists, never
message text, so there is nothing personal or injectable to keep.
"""
import hashlib
import json
import re
import secrets
import sqlite3
import time
from contextlib import closing

from config import settings

TOPICS = {
    "retinopathy": r"\b(retinopathy|retinal|fundus)\b",
    "quantum": r"\b(qkd|quantum|bb84|bkm07|e91)\b",
    "computer vision": r"\b(vision|segmentation|segformer)\b",
    "documents": r"\b(letter of credit|document|ocr)\b",
    "projects": r"\bprojects?\b",
    "creative": r"\b(photo|photography|film|filmmaking)\b",
}
MAX_SESSIONS = 5000
_sessions: dict[str, dict] = {}  # id -> {"messages": [(role, text)], "seen": time}


def get_session(session_id: str | None) -> tuple[str, dict]:
    """Return an existing live session, or a new one. Unknown ids are never adopted."""
    now = time.time()
    ttl = settings.session_ttl_minutes * 60
    session = _sessions.get(session_id or "")
    if session and now - session["seen"] < ttl:
        session["seen"] = now
        return session_id, session
    if len(_sessions) >= MAX_SESSIONS:
        for key in sorted(_sessions, key=lambda k: _sessions[k]["seen"])[: MAX_SESSIONS // 10]:
            del _sessions[key]
    # A visitor who opted in keeps the same id after the RAM context expires.
    if session_id and get_session_memory(session_id):
        new_id = session_id
    else:
        new_id = secrets.token_urlsafe(32)
    _sessions[new_id] = {"messages": [], "seen": now}
    return new_id, _sessions[new_id]


def add_turn(session: dict, user_text: str, answer: str) -> None:
    session["messages"] += [("user", user_text), ("model", answer)]
    del session["messages"][: -settings.max_history]


def clear_conversation(session_id: str) -> None:
    if session_id in _sessions:
        _sessions[session_id]["messages"] = []


def _key(session_id: str) -> str:
    return hashlib.sha256(session_id.encode()).hexdigest()


def _db() -> sqlite3.Connection:
    settings.database_path.parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(settings.database_path, timeout=5)
    db.execute("CREATE TABLE IF NOT EXISTS memory (session TEXT PRIMARY KEY, summary TEXT, created REAL, updated REAL, expires REAL, consent INTEGER)")
    return db


def get_session_memory(session_id: str) -> dict | None:
    if not settings.enable_memory:
        return None
    with closing(_db()) as db:
        row = db.execute("SELECT summary, expires FROM memory WHERE session=? AND consent=1 AND expires>?",
                         (_key(session_id), time.time())).fetchone()
    return {**json.loads(row[0]), "expires": row[1]} if row else None


def save_session_memory(session_id: str, summary: dict) -> None:
    """Call only after the visitor has opted in."""
    now = time.time()
    clean = {"topics": [t for t in summary.get("topics", []) if t in TOPICS],
             "detail": summary.get("detail") if summary.get("detail") in {"short", "detailed"} else "short"}
    with closing(_db()) as db, db:
        db.execute("INSERT INTO memory VALUES (?,?,?,?,?,1) ON CONFLICT(session) DO UPDATE SET summary=excluded.summary, updated=excluded.updated, expires=excluded.expires",
                   (_key(session_id), json.dumps(clean), now, now, now + settings.memory_ttl_days * 86400))


def update_session_summary(session_id: str, message: str) -> None:
    """Add topic tags from a message, only if this visitor opted in."""
    saved = get_session_memory(session_id)
    if not saved:
        return
    lower = message.lower()
    topics = list(dict.fromkeys(saved["topics"] + [t for t, p in TOPICS.items() if re.search(p, lower)]))
    detail = saved["detail"]
    if re.search(r"\b(in detail|detailed|in depth|technical)\b", lower):
        detail = "detailed"
    elif re.search(r"\b(briefly|short|simple|summary)\b", lower):
        detail = "short"
    save_session_memory(session_id, {"topics": topics, "detail": detail})


def delete_session_memory(session_id: str) -> None:
    if not settings.database_path.exists():
        return
    with closing(_db()) as db, db:
        db.execute("DELETE FROM memory WHERE session=?", (_key(session_id),))


def clear_expired_memory() -> None:
    if not settings.database_path.exists():
        return
    with closing(_db()) as db, db:
        db.execute("DELETE FROM memory WHERE expires<=?", (time.time(),))
