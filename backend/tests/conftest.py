import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import guard  # noqa: E402
import memory  # noqa: E402
from config import settings  # noqa: E402
from ratelimit import limiter  # noqa: E402


@pytest.fixture(autouse=True)
def isolated(tmp_path, monkeypatch):
    """No real keys, a throwaway database and fresh rate limits for every test."""
    for name, value in {
        "app_env": "production", "gemini_api_key": "", "gemini_model": "", "gemini_embedding_model": "",
        "guard_provider": "", "guard_api_key": "", "guard_model": "", "guard_required": True,
        "database_path": tmp_path / "m.db", "vector_store_path": tmp_path / "vec", "enable_memory": True,
    }.items():
        monkeypatch.setattr(settings, name, value)
    limiter.reset()
    memory._sessions.clear()


@pytest.fixture
def client():
    from fastapi.testclient import TestClient
    import main

    with TestClient(main.app) as c:
        yield c


@pytest.fixture
def ai(monkeypatch):
    """Fake Gemini and fake guard. Tests change ai['answer'] / ai['verdict']."""
    import gemini

    state = {"answer": "The QKD project is research code, simulation only.", "navigation": None,
             "verdict": "ALLOW", "calls": [], "guard_calls": []}
    for name, value in {"gemini_api_key": "test-gemini-key-123456", "gemini_model": "fake-model",
                        "guard_provider": "openai", "guard_api_key": "test-guard-key-123456", "guard_model": "fake-guard"}.items():
        monkeypatch.setattr(settings, name, value)

    def generate(system, turns):
        state["calls"].append((system, turns))
        if isinstance(state["answer"], Exception):
            raise state["answer"]
        return {"answer": state["answer"], "navigation": state["navigation"]}

    def provider(instructions, content):
        state["guard_calls"].append(content)
        if isinstance(state["verdict"], Exception):
            raise state["verdict"]
        if isinstance(state["verdict"], dict):
            return state["verdict"]
        return {"decision": state["verdict"], "category": "NONE", "confidence": 0.9}

    monkeypatch.setattr(gemini, "generate", generate)
    monkeypatch.setitem(guard.PROVIDERS, "openai", provider)
    return state
