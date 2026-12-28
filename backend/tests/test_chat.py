import pytest

import gemini
import offline
from config import settings


def ask(client, message, session=None):
    headers = {"X-Session-Id": session} if session else {}
    return client.post("/api/chat", json={"message": message}, headers=headers)


@pytest.mark.parametrize("question, expected", [
    ("Tell me about his QKD project.", "ML-Based Quantum Communication Monitoring"),
    ("Explain the quantum key distribution research.", "ML-Based Quantum Communication Monitoring"),
    ("What is the BB84 project?", "ML-Based Quantum Communication Monitoring"),
    ("What about E91?", "ML-Based Quantum Communication Monitoring"),
    ("What is he currently working on?", "Reliability-Aware Diabetic Retinopathy Screening"),
    ("What is currently ongoing?", "Reliability-Aware Diabetic Retinopathy Screening"),
    ("What are his active projects?", "Reliability-Aware Diabetic Retinopathy Screening"),
    ("Show me the computer vision work.", "Compute-Aware Selective Vision Refinement"),
    ("Explain the retinopathy research.", "Reliability-Aware Diabetic Retinopathy Screening"),
    ("What does Himesh study?", "BITS Pilani, Dubai Campus"),
    ("What programming languages does he use?", "Programming"),
    ("What are his research interests?", "Machine Learning"),
    ("Show the CV.", "Where is the CV?"),
    ("How can I contact him?", "Contact details"),
])
def test_offline_intents(question, expected):
    assert expected in offline.answer(question)["sources"]


@pytest.mark.parametrize("greeting", ["Hi.", "Hello.", "hey"])
def test_greeting(greeting):
    assert offline.answer(greeting)["answer"].startswith("Hello")


def test_this_is_not_a_greeting():
    assert "referring to" in offline.answer("What is this?")["answer"]
    assert "Monitoring" in offline.answer("What is this?", "ML-Based Quantum Communication Monitoring")["answer"]


def test_unknown_question():
    assert "don't have that" in offline.answer("What is his favourite pizza?")["answer"]


def test_without_keys_answers_from_portfolio(client):
    body = ask(client, "Tell me about his QKD project").json()
    assert body["mode"] == "portfolio" and "not configured" in body["notice"]


def test_navigation_action(client):
    assert ask(client, "Open Research Lab").json()["navigation"] == {"action": "OPEN_RESEARCH_LAB"}


def test_ai_answer_and_sources(client, ai):
    body = ask(client, "Explain the QKD project").json()
    assert body["mode"] == "ai" and body["sources"][0]["title"].startswith("ML-Based")
    system, turns = ai["calls"][0]
    assert "Explain the QKD project" not in system  # visitor text never joins the system prompt
    assert len(ai["guard_calls"]) == 2  # input and output


@pytest.mark.parametrize("code", ["timeout", "rate_limited", "auth", "model_unavailable", "network", "empty", "malformed"])
def test_gemini_failures_are_reported_not_disguised(client, ai, code):
    ai["answer"] = gemini.GeminiError(code)
    body = ask(client, "Explain the QKD project").json()
    assert body["mode"] == "error" and body["error"] == code and "Traceback" not in body["answer"]


def test_rate_limit(client, monkeypatch):
    monkeypatch.setattr(settings, "rate_per_minute", 3)
    codes = [ask(client, "hello").status_code for _ in range(5)]
    assert codes == [200, 200, 200, 429, 429]
    assert int(ask(client, "hello").headers["retry-after"]) > 0


def test_new_session_ids_do_not_reset_ip_limit(client, monkeypatch):
    monkeypatch.setattr(settings, "rate_per_minute", 2)
    assert [ask(client, "hi", f"made-up-{i}").status_code for i in range(3)] == [200, 200, 429]


def test_spoofed_forwarded_header_is_ignored(client, monkeypatch):
    monkeypatch.setattr(settings, "rate_per_minute", 1)
    client.post("/api/chat", json={"message": "hi"}, headers={"X-Forwarded-For": "1.1.1.1"})
    r = client.post("/api/chat", json={"message": "hi"}, headers={"X-Forwarded-For": "2.2.2.2"})
    assert r.status_code == 429


@pytest.mark.parametrize("payload, status", [
    ({"message": "x" * 2001}, 413), ({"message": "   "}, 422), ({"message": "hi", "role": "system"}, 422), ({}, 422),
])
def test_bad_requests(client, payload, status):
    assert client.post("/api/chat", json=payload).status_code == status


def test_huge_body_rejected(client):
    assert client.post("/api/chat", content=b"x" * 100_000, headers={"Content-Type": "application/json"}).status_code == 413


def test_removed_and_hidden_endpoints(client):
    for path in ["/api/status", "/api/rocky", "/docs", "/openapi.json"]:
        assert client.get(path).status_code == 404
    assert client.get("/api/health").json() == {"status": "ok", "version": "2.0.0"}
