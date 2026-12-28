"""The only file that talks to Google Gemini (official `google-genai` SDK)."""
import json
import logging

from google import genai
from google.genai import errors, types

from config import settings

log = logging.getLogger("gemini")


class GeminiError(Exception):
    """`code` is safe to show to the frontend; details stay in the log."""

    def __init__(self, code: str) -> None:
        super().__init__(code)
        self.code = code


def _client() -> genai.Client:
    if not settings.gemini_api_key:
        raise GeminiError("not_configured")
    return genai.Client(
        api_key=settings.gemini_api_key,
        http_options=types.HttpOptions(timeout=settings.gemini_timeout * 1000, retry_options=types.HttpRetryOptions(attempts=2)),
    )


def _call(fn):
    try:
        return fn()
    except GeminiError:
        raise
    except errors.APIError as exc:
        log.warning("Gemini API error %s", exc.code)
        codes = {400: "bad_request", 401: "auth", 403: "auth", 404: "model_unavailable", 429: "rate_limited", 504: "timeout"}
        raise GeminiError(codes.get(exc.code, "unavailable")) from None
    except Exception as exc:  # network errors and timeouts from the HTTP layer
        log.warning("Gemini request failed: %s", type(exc).__name__)
        raise GeminiError("timeout" if "Timeout" in type(exc).__name__ else "network") from None


ANSWER_SCHEMA = {
    "type": "object",
    "properties": {"answer": {"type": "string"}, "navigation": {"type": "string", "nullable": True}},
    "required": ["answer"],
}


def generate(system_prompt: str, turns: list[tuple[str, str]]) -> dict:
    """turns = [(role, text)] with role 'user' or 'model'. Returns {answer, navigation}."""
    contents = [types.Content(role=role, parts=[types.Part(text=text)]) for role, text in turns]
    config = types.GenerateContentConfig(
        system_instruction=system_prompt, temperature=0.3, max_output_tokens=2048,
        response_mime_type="application/json", response_json_schema=ANSWER_SCHEMA,
    )
    response = _call(lambda: _client().models.generate_content(model=settings.gemini_model, contents=contents, config=config))
    text = response.text
    if not text:
        raise GeminiError("empty")
    try:
        data = json.loads(text)
        if not isinstance(data.get("answer"), str):
            raise ValueError
    except (ValueError, AttributeError):
        raise GeminiError("malformed") from None
    return data


def embed(texts: list[str], task_type: str) -> list[list[float]]:
    if not settings.gemini_embedding_model:
        raise GeminiError("not_configured")
    out: list[list[float]] = []
    for start in range(0, len(texts), 50):
        batch = texts[start:start + 50]
        response = _call(lambda: _client().models.embed_content(
            model=settings.gemini_embedding_model, contents=batch,
            config=types.EmbedContentConfig(task_type=task_type, output_dimensionality=768)))
        out.extend([list(e.values) for e in response.embeddings])
    if len(out) != len(texts):
        raise GeminiError("malformed")
    return out
