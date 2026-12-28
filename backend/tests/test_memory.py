import sqlite3
import time

import memory
from config import settings


def test_nothing_saved_without_consent(client):
    r = client.post("/api/chat", json={"message": "tell me about quantum"})
    assert not settings.database_path.exists() or not sqlite3.connect(settings.database_path).execute("select * from memory").fetchall()
    assert client.get("/api/memory/status", headers={"X-Session-Id": r.headers["x-session-id"]}).json()["consent"] is False


def test_consent_save_and_delete(client):
    sid = client.post("/api/memory/consent", json={"consent": True}).headers["x-session-id"]
    h = {"X-Session-Id": sid}
    memory.update_session_summary(sid, "explain the QKD work in detail, my password is hunter2")
    saved = client.get("/api/memory/status", headers=h).json()["saved"]
    assert saved["topics"] == ["quantum"] and saved["detail"] == "detailed"
    raw = str(sqlite3.connect(settings.database_path).execute("select * from memory").fetchall())
    assert "hunter2" not in raw and sid not in raw
    client.delete("/api/memory", headers=h)
    assert client.get("/api/memory/status", headers=h).json()["saved"] is None


def test_expiry(monkeypatch):
    sid, _ = memory.get_session(None)
    memory.save_session_memory(sid, {})
    later = time.time() + 31 * 86400
    monkeypatch.setattr(memory.time, "time", lambda: later)
    assert memory.get_session_memory(sid) is None
    memory.clear_expired_memory()
    assert not sqlite3.connect(settings.database_path).execute("select * from memory").fetchall()


def test_sessions_are_isolated(client, ai):
    a = client.post("/api/chat", json={"message": "My project idea is called Zebra"}).headers["x-session-id"]
    client.post("/api/chat", json={"message": "what did I say?"})
    assert "Zebra" not in str(ai["calls"][-1][1])
    client.post("/api/chat", json={"message": "again"}, headers={"X-Session-Id": a})
    assert "Zebra" in str(ai["calls"][-1][1])
    client.post("/api/conversation/clear", headers={"X-Session-Id": a})
    client.post("/api/chat", json={"message": "and now"}, headers={"X-Session-Id": a})
    assert "Zebra" not in str(ai["calls"][-1][1])


def test_client_cannot_choose_session_id(client):
    r = client.post("/api/chat", json={"message": "hi"}, headers={"X-Session-Id": "admin"})
    assert r.headers["x-session-id"] != "admin" and len(r.headers["x-session-id"]) > 30


def test_history_is_bounded():
    _, session = memory.get_session(None)
    for i in range(30):
        memory.add_turn(session, str(i), str(i))
    assert len(session["messages"]) == settings.max_history
