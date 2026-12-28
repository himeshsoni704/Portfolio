"""Answers straight from the knowledge files, with no AI. Used when AI is not available.

The website has the same matcher in frontend/src/lib/offline.ts; both read intents.json.
"""
import re

from knowledge import load_documents, load_intents


def _words(text: str) -> str:
    return " " + " ".join(re.findall(r"[a-z0-9+#]+", text.lower())) + " "


def _has(message: str, phrase: str) -> bool:
    return _words(phrase) in message


def _sections() -> list[dict]:
    return [{**s, "category": d["meta"]["category"]} for d in load_documents() for s in d["sections"]]


def _describe(section: dict) -> str:
    status = f" Status: {section['status']}." if section.get("status") else ""
    extra = " ".join(filter(None, [section.get(k, "") for k in ("degree", "period", "headline")]))
    return f"{section['title']}. {extra + '. ' if extra else ''}{section['summary']}{status}".strip()


def navigation_for(message: str) -> str | None:
    text = _words(message)
    for action, phrases in load_intents()["navigation"].items():
        if any(_has(text, p) for p in phrases):
            return action
    return None


def answer(message: str, last_title: str | None = None) -> dict:
    """Returns {answer, sources: [titles], navigation}."""
    intents, sections, text = load_intents(), _sections(), _words(message)
    nav = navigation_for(message)

    def reply(found: list[dict], body: str) -> dict:
        return {"answer": body, "sources": [s["title"] for s in found], "navigation": nav}

    if text.strip() in {_words(g).strip() for g in intents["greeting"]}:
        return reply([], "Hello. I am Rocky. Ask me about Himesh's current work, research, projects, skills or how to reach him.")

    # 1. a specific project beats any generic intent
    specific = [s for s in sections if any(_has(text, k) for k in s.get("keywords", []))]
    if specific:
        return reply(specific[:2], "\n\n".join(_describe(s) for s in specific[:2]))

    if text.strip() in {_words(v).strip() for v in intents["vague"]}:
        previous = [s for s in sections if s["title"] == last_title]
        if previous:
            details = " ".join(f"{d['title']}: {d['text']}" for d in previous[0]["details"][:4])
            return reply(previous, f"{_describe(previous[0])} {details}".strip())
        return reply([], "What are you referring to? Name a project or topic, for example the QKD research or the retinopathy project.")

    for intent in intents["intents"]:
        if not any(_has(text, p) for p in intent["phrases"]):
            continue
        kind, value = intent["answer"].split(":")
        if kind == "section":
            found = [s for s in sections if s["id"] in {value, "profile" if value == "profile" else value}]
            return reply(found, "\n\n".join(_describe(s) for s in found))
        found = [s for s in sections if s.get("group" if kind == "group" else "category") == value]
        if kind == "group":
            lines = [f"• {s['title']} ({s.get('status', '')})" for s in found]
            heading = "Current work:" if value == "current" else "Selected projects:"
            return reply(found, "\n".join([heading, *lines]))
        lines = [f"• {s['title']}: {', '.join(s.get('skills') or s.get('topics') or []) or s['summary']}" for s in found]
        return reply(found, "\n".join(lines))

    return reply([], "I don't have that in Himesh's portfolio notes. Try asking about his current work, a project, his skills, education or contact details.")
