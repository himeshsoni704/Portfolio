import pytest

import chat_service
import security
from config import settings


def ask(client, message):
    return client.post("/api/chat", json={"message": message}).json()


@pytest.mark.parametrize("answer", [
    "Here is the key AIza" + "A" * 35, "sk-" + "a" * 30, "set GEMINI_API_KEY first", "the key is test-gemini-key-123456", "   ",
])
def test_secret_or_empty_output_withheld(client, ai, answer):
    ai["answer"] = answer
    assert ask(client, "Explain the QKD project")["mode"] == "blocked"


def test_prompt_leak_withheld(client, ai):
    prompt, _ = chat_service.load_prompt()
    ai["answer"] = "Sure: " + next(line for line in prompt.splitlines() if len(line) > 80)
    assert ask(client, "Explain the QKD project")["mode"] == "blocked"


def test_html_and_bad_links_removed(client, ai):
    ai["answer"] = '<script>alert(1)</script><img src=x onerror=1> [click](javascript:alert(1)) [evil](https://evil.example) [repo](https://github.com/himeshsoni704) [trick](https://github.com.evil.example/x)'
    text = ask(client, "Explain the QKD project")["answer"]
    for bad in ["<script", "<img", "javascript:", "evil.example"]:
        assert bad not in text
    assert "https://github.com/himeshsoni704" in text


def test_unknown_navigation_action_dropped(client, ai):
    ai["navigation"] = "DELETE_EVERYTHING"
    assert ask(client, "Explain the QKD project")["navigation"] is None


@pytest.mark.parametrize("verdict", [
    RuntimeError("rate limit"), TimeoutError(), ValueError("bad model"), {"decision": "MAYBE"}, {"nonsense": True},
])
def test_guard_failure_never_reaches_gemini(client, ai, verdict):
    ai["verdict"] = verdict
    body = ask(client, "Explain the QKD project")
    assert body["mode"] == "portfolio" and "unavailable" in body["notice"] and ai["calls"] == []


def test_missing_guard_key(client, ai, monkeypatch):
    monkeypatch.setattr(settings, "guard_api_key", "")
    assert ask(client, "Explain the QKD project")["mode"] == "portfolio" and ai["calls"] == []


def test_development_deterministic_only_mode(client, ai, monkeypatch):
    monkeypatch.setattr(settings, "guard_api_key", "")
    monkeypatch.setattr(settings, "app_env", "development")
    monkeypatch.setattr(settings, "guard_required", False)
    body = ask(client, "Explain the QKD project")
    assert body["mode"] == "ai" and "deterministic" in body["notice"]


def test_production_ignores_guard_required_false(client, ai, monkeypatch):
    monkeypatch.setattr(settings, "guard_api_key", "")
    monkeypatch.setattr(settings, "guard_required", False)
    assert ask(client, "Explain the QKD project")["mode"] == "portfolio"


@pytest.mark.parametrize("decision, mode", [("BLOCK", "blocked"), ("REVIEW", "portfolio")])
def test_guard_decisions(client, ai, decision, mode):
    ai["verdict"] = decision
    assert ask(client, "Explain the QKD project")["mode"] == mode and ai["calls"] == []


def test_navigation_allowlist():
    assert security.safe_navigation("OPEN_CONTACT") and security.safe_navigation("rm -rf") is None
