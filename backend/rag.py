"""Retrieval over the approved chunks.

The knowledge base is tiny, so vectors live in one JSON file and similarity is
plain numpy; a vector database would add weight without adding anything.
Without an embedding key, retrieval falls back to keyword scoring.
"""
import json
import logging
import math
import re
from collections import Counter

import numpy as np

import gemini
from config import settings
from rag_control_plane import approve, build_chunks

log = logging.getLogger("rag")
STOPWORDS = set("a an and are at be been by can could did do does for from has have he her his how i in is it its me my of on or our she tell that the their them they this to was we what when where which who why will with would you your about explain show himesh work".split())


def tokens(text: str) -> list[str]:
    return [t for t in re.findall(r"[a-z0-9+#]+", text.lower()) if t not in STOPWORDS]


class Index:
    def __init__(self) -> None:
        self.chunks: list[dict] = []
        self.vectors: np.ndarray | None = None
        self.by_id: dict[str, dict] = {}

    @property
    def file(self):
        return settings.vector_store_path / "index.json"

    def build(self) -> bool:
        """(Re)build. Returns True if embeddings were stored."""
        self.load(use_saved=False)
        if not (settings.gemini_api_key and settings.gemini_embedding_model):
            return False
        vectors = gemini.embed([f"{c['title']}\n{c['text']}" for c in self.chunks], "RETRIEVAL_DOCUMENT")
        settings.vector_store_path.mkdir(parents=True, exist_ok=True)
        self.file.write_text(json.dumps({"model": settings.gemini_embedding_model,
                                         "vectors": {c["hash"]: v for c, v in zip(self.chunks, vectors)}}))
        self.load()
        return True

    def load(self, use_saved: bool = True) -> None:
        self.chunks = build_chunks()
        self.by_id = {c["id"]: c for c in self.chunks}
        self.vectors = None
        if not use_saved or not self.file.exists():
            return
        saved = json.loads(self.file.read_text())
        if saved.get("model") != settings.gemini_embedding_model:
            return
        vectors = [saved["vectors"].get(c["hash"]) for c in self.chunks]
        if all(vectors):  # any edited chunk means the index is stale: use keywords until rebuilt
            matrix = np.array(vectors, dtype=np.float32)
            self.vectors = matrix / np.linalg.norm(matrix, axis=1, keepdims=True).clip(min=1e-9)
        else:
            log.warning("Vector index is stale; run: python rag_control_plane.py")

    def keyword_scores(self, query: str) -> list[float]:
        words = tokens(query)
        counts = [Counter(tokens(f"{c['title']} {c['title']} {' '.join(c['keywords'])} {c['category']} {c['text']}")) for c in self.chunks]
        total = len(self.chunks) or 1
        scores = []
        for chunk, bag in zip(self.chunks, counts):
            score = sum(math.log(1 + total / (1 + sum(w in other for other in counts))) * (bag[w] / (bag[w] + 1.5))
                        for w in words if w in bag)
            if any(re.search(rf"\b{re.escape(k)}\b", query.lower()) for k in chunk["keywords"]):
                score += 5
            scores.append(score)
        return scores

    def search(self, query: str) -> list[dict]:
        if not self.chunks:
            self.load()
        scores = None
        if self.vectors is not None:
            try:
                vector = np.array(gemini.embed([query], "RETRIEVAL_QUERY")[0], dtype=np.float32)
                scores = (self.vectors @ (vector / max(float(np.linalg.norm(vector)), 1e-9))).tolist()
                floor = 0.3
            except gemini.GeminiError:
                log.warning("Query embedding failed; using keyword search")
        if scores is None:
            scores, floor = self.keyword_scores(query), 0.1
        ranked = sorted(zip(scores, range(len(self.chunks))), reverse=True)
        hits = [self.chunks[i] for s, i in ranked[: settings.max_chunks * 2] if s > floor]
        return approve(hits, self.by_id)


index = Index()
