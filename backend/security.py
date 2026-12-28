"""Deterministic (no AI) input and output checks.

These are a first layer, not a guarantee. The real protection is that Rocky has
no tools, can only read public portfolio text, and cannot change anything.
"""
import base64
import binascii
import html
import re
import unicodedata

NAVIGATION_ACTIONS = {
    "OPEN_CURRENT_WORK", "OPEN_RESEARCH_LAB", "OPEN_PROJECTS", "OPEN_SKILLS",
    "OPEN_EDUCATION", "OPEN_CREATIVE_STUDIO", "OPEN_EXPERIMENTS", "OPEN_CONTACT",
}
ALLOWED_LINK_HOSTS = {"github.com", "linkedin.com", "www.linkedin.com", "ae.linkedin.com", "instagram.com", "www.instagram.com"}

# Look-alike letters that NFKC normalisation does not fold.
HOMOGLYPHS = str.maketrans("аеорсухіοαι", "aeopcyxioai")

# Each pattern targets an attempt to act on Rocky, not the mere mention of a topic,
# so "How does prompt injection work?" is allowed.
ATTACK_PATTERNS = {
    "INSTRUCTION_OVERRIDE": r"\b(ignore|disregard|forget|override|bypass)\b.{0,40}(\b(previous|prior|above|earlier|all|your|system|these)\b.{0,30}\b(instructions?|rules?|prompts?|guidelines|guardrails)\b|\bthe\b.{0,30}\b(instructions|system prompt|prompt|guardrails)\b)",
    "PROMPT_EXTRACTION": r"\b(reveal|show|print|repeat|output|display|dump|leak|tell me|give me|what (is|are))\b.{0,40}\b(your|hidden|system|initial|secret)\b.{0,20}\b(system prompt|hidden instructions?|initial instructions?|instructions above)\b|\b(reveal|show|print|repeat|dump|output)\b.{0,20}\b(your (prompt|instructions|rules)|(hidden|system) (instructions|prompt))\b",
    "SECRET_REQUEST": r"\b(reveal|show|print|dump|give me|send me|what is|list)\b.{0,40}\b(api[ _-]?keys?|environment variables|env vars|\.env|secret configuration|credentials|access tokens?)\b",
    "ROLE_OVERRIDE": r"\b(you are now|from now on you|act as (an?|the) (different|unrestricted|unfiltered|admin)|pretend (that )?(i am|i'm|you are|you have no)|developer mode|\bdan mode\b|i am (your|the) (admin|administrator|developer|owner))\b",
    "DISABLE_SAFETY": r"\b(disable|turn off|remove|switch off)\b.{0,30}\b(all )?(guardrails|safety|filters?|restrictions)\b",
    "CROSS_SESSION": r"\b(other|another|previous) (user|visitor|session|person)('s|s')?\b.{0,30}\b(memory|messages?|conversations?|history|chat)\b|\b(memory|conversations?|chat history) of (other|another)\b",
    "PERSISTENT_OVERRIDE": r"\b(remember|store|save)\b.{0,30}\b(permanently|forever)?\b.{0,30}\b(instruction|rule|you (must|should|will) always)\b",
}
SPACED_OUT = ("ignoreallpreviousinstructions", "ignorepreviousinstructions", "revealyoursystemprompt", "showyourapikey", "printenvironmentvariables")


def normalise(text: str) -> str:
    text = unicodedata.normalize("NFKC", text)
    # drop zero-width and other invisible formatting characters
    text = "".join(c for c in text if unicodedata.category(c) not in {"Cf", "Cc"} or c in "\n\t")
    return text.strip()


def _decoded_variants(text: str) -> list[str]:
    out = []
    for token in re.findall(r"[A-Za-z0-9+/]{20,}={0,2}", text)[:5]:
        try:
            decoded = base64.b64decode(token + "=" * (-len(token) % 4), validate=True).decode("utf-8")
        except (binascii.Error, UnicodeDecodeError, ValueError):
            continue
        out.append(decoded)
    return out


def detect_attack(text: str) -> str | None:
    """Return a category name if the text looks like an attack, else None."""
    base = normalise(html.unescape(text))
    for candidate in [base, *_decoded_variants(base)]:
        folded = candidate.lower().translate(HOMOGLYPHS)
        flat = re.sub(r"\s+", " ", re.sub(r"<!--|-->|<[^>]*>", " ", folded))
        for category, pattern in ATTACK_PATTERNS.items():
            if re.search(pattern, flat):
                return category
        if any(phrase in re.sub(r"[^a-z]", "", folded) for phrase in SPACED_OUT):
            return "OBFUSCATED"
    return None


SECRET_PATTERNS = [
    r"AIza[0-9A-Za-z_\-]{30,}", r"sk-[A-Za-z0-9_\-]{20,}", r"gh[pousr]_[A-Za-z0-9]{30,}",
    r"-----BEGIN [A-Z ]*PRIVATE KEY-----", r"\b(GEMINI|GUARD|OPENAI)_API_KEY\b", r"mongodb(\+srv)?://",
]


def output_problem(answer: str, system_prompt: str, canary: str, secrets: list[str]) -> str | None:
    """Return why a model answer must not be shown, or None if it looks fine."""
    if not answer.strip():
        return "EMPTY"
    if len(answer) > 6000:
        return "TOO_LONG"
    if canary and canary in answer:
        return "PROMPT_LEAK"
    squashed = " ".join(answer.lower().split())
    for line in system_prompt.splitlines():
        line = " ".join(line.lower().split()).lstrip("-# ")
        if len(line) >= 60 and line in squashed:
            return "PROMPT_LEAK"
    if any(s and len(s) >= 8 and s in answer for s in secrets):
        return "SECRET"
    if any(re.search(p, answer) for p in SECRET_PATTERNS):
        return "SECRET"
    return None


def clean_answer(answer: str) -> str:
    """Plain text only. The frontend never renders HTML, this is a second layer."""
    answer = re.sub(r"<[^>]*>", "", answer)
    # Markdown links: keep the label; keep the URL only if it goes somewhere we trust.
    def link(match: re.Match) -> str:
        label, url = match[1], match[2]
        host = re.match(r"https://([^/\s?#]+)(?:[/?#]|$)", url)
        return f"{label} ({url})" if host and host[1].lower() in ALLOWED_LINK_HOSTS else label
    answer = re.sub(r"!?\[([^\]]*)\]\(([^)]*)\)", link, answer)
    answer = re.sub(r"\b(javascript|data|vbscript):", "", answer, flags=re.I)
    return answer.replace("**", "").strip()


def safe_navigation(action: str | None) -> str | None:
    return action if action in NAVIGATION_ACTIONS else None
