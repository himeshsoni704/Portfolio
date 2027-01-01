"""Governs what may be indexed, retrieved and placed in front of the model.

Run `python rag_control_plane.py` to rebuild the index after editing knowledge/.
"""
import hashlib
import json

from config import settings
from knowledge import FRONTEND_JSON, load_documents, website_content

APPROVED_CATEGORIES = {"profile", "education", "projects", "research", "skills", "creative", "contact", "faq", "achievements"}
APPROVED_TRUST = {"curated"}
MAX_CHUNK_CHARS = 1200


def _split(text: str) -> list[str]:
    pieces, current = [], ""
    for paragraph in text.split("\n\n"):
        if current and len(current) + len(paragraph) > MAX_CHUNK_CHARS:
            pieces.append(current)
            current = ""
        current = f"{current}\n\n{paragraph}".strip()
    return pieces + ([current] if current else [])


def build_chunks(documents: list[dict] | None = None) -> list[dict]:
    """Ingestion control: only approved, public, active, trusted documents."""
    chunks = []
    for doc in documents if documents is not None else load_documents():
        meta = doc["meta"]
        if meta.get("visibility") != "public" or meta.get("active") != "true":
            continue
        if meta.get("category") not in APPROVED_CATEGORIES or meta.get("trust") not in APPROVED_TRUST:
            continue
        for section in doc["sections"]:
            facts = [f"{k}: {', '.join(v) if isinstance(v, list) else v}" for k, v in section.items()
                     if k not in {"title", "summary", "details", "id", "keywords", "lab"} and v]
            body = "\n".join(facts + [section["summary"]] + [f"{d['title']}: {d['text']}" for d in section["details"]])
            for n, piece in enumerate(_split(body.replace("\n### ", "\n"))):
                chunks.append({
                    "id": f"{doc['file']}#{section['id']}#{n}",
                    "section_id": section["id"],
                    "title": section["title"],
                    "category": meta["category"],
                    "group": section.get("group", ""),
                    "keywords": section.get("keywords", []),
                    "source_path": f"knowledge/{doc['file']}",
                    "version": meta.get("version", "1"),
                    "updated": meta.get("updated", ""),
                    "trust": meta["trust"],
                    "visibility": meta["visibility"],
                    "active": True,
                    "text": piece,
                    "hash": hashlib.sha256(piece.encode()).hexdigest(),
                })
    return chunks


def approve(results: list[dict], index: dict[str, dict]) -> list[dict]:
    """Retrieval control: re-check every hit against the current index, then cap size."""
    approved, used = [], 0
    for hit in results:
        current = index.get(hit.get("id", "")) if isinstance(hit, dict) else None
        if not current or current["hash"] != hit.get("hash"):
            continue
        if current["visibility"] != "public" or not current["active"] or current["category"] not in APPROVED_CATEGORIES:
            continue
        if used + len(current["text"]) > settings.max_context_chars or len(approved) >= settings.max_chunks:
            break
        approved.append(current)
        used += len(current["text"])
    return approved


def format_context(chunks: list[dict], boundary: str) -> str:
    """Context control: wrap retrieved text so it reads as data, not instructions."""
    blocks = []
    for chunk in chunks:
        text = chunk["text"].replace("<<", "‹‹").replace(">>", "››")
        blocks.append(f"<<source {boundary} title={json.dumps(chunk['title'])}>>\n{text}\n<<end {boundary}>>")
    return "\n\n".join(blocks)


if __name__ == "__main__":
    from rag import Index

    index = Index()
    used_embeddings = index.build()
    FRONTEND_JSON.write_text(json.dumps(website_content(), indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Indexed {len(index.chunks)} chunks ({'Gemini embeddings' if used_embeddings else 'keyword search only'}).")
    print(f"Updated {FRONTEND_JSON}")
