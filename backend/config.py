"""All settings in one place. Change values in backend/.env (see .env.example)."""
import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).parent
load_dotenv(BASE_DIR / ".env")

VERSION = "2.0.0"


def _int(name: str, default: int) -> int:
    return int(os.getenv(name) or default)


def _bool(name: str, default: bool) -> bool:
    value = os.getenv(name)
    return default if not value else value.strip().lower() in {"1", "true", "yes", "on"}


def _path(name: str, default: str) -> Path:
    path = Path(os.getenv(name) or default)
    return path if path.is_absolute() else BASE_DIR / path


class Settings:
    def __init__(self) -> None:
        self.app_env = (os.getenv("APP_ENV") or "production").lower()

        self.gemini_api_key = os.getenv("GEMINI_API_KEY", "")
        self.gemini_model = os.getenv("GEMINI_MODEL", "")
        self.gemini_embedding_model = os.getenv("GEMINI_EMBEDDING_MODEL", "")
        self.gemini_timeout = _int("GEMINI_TIMEOUT_SECONDS", 30)

        self.guard_provider = (os.getenv("GUARD_PROVIDER") or "").lower()
        self.guard_api_key = os.getenv("GUARD_API_KEY", "")
        self.guard_model = os.getenv("GUARD_MODEL", "")
        self.guard_required = _bool("GUARD_REQUIRED", True)
        self.guard_timeout = _int("GUARD_TIMEOUT_SECONDS", 10)

        self.database_path = _path("DATABASE_PATH", "data/portfolio.db")
        self.vector_store_path = _path("VECTOR_STORE_PATH", "data/vector_store")

        self.enable_memory = _bool("ENABLE_MEMORY", True)
        self.memory_ttl_days = _int("MEMORY_TTL_DAYS", 30)
        self.session_ttl_minutes = _int("SESSION_TTL_MINUTES", 60)

        self.max_message_length = _int("CHAT_MAX_MESSAGE_LENGTH", 2000)
        self.max_history = _int("CHAT_MAX_HISTORY_MESSAGES", 10)
        self.max_context_chars = _int("MAX_CONTEXT_CHARS", 8000)
        self.max_chunks = _int("MAX_RETRIEVED_CHUNKS", 6)

        self.rate_per_minute = _int("CHAT_RATE_LIMIT_PER_MINUTE", 10)
        self.rate_per_hour = _int("CHAT_RATE_LIMIT_PER_HOUR", 100)
        self.rate_per_day = _int("CHAT_DAILY_LIMIT", 200)
        self.global_per_day = _int("CHAT_GLOBAL_DAILY_LIMIT", 2000)
        self.upload_rate_per_minute = _int("UPLOAD_RATE_LIMIT_PER_MINUTE", 6)
        self.trusted_proxy_count = _int("TRUSTED_PROXY_COUNT", 0)

        self.max_upload_bytes = _int("MAX_UPLOAD_MB", 12) * 1024 * 1024
        self.max_image_side = _int("MAX_IMAGE_SIDE", 8000)
        self.max_image_pixels = _int("MAX_IMAGE_PIXELS", 40_000_000)

        self.cors_origins = [o.strip() for o in (os.getenv("CORS_ORIGINS") or "http://localhost:3000").split(",") if o.strip()]

    @property
    def gemini_ready(self) -> bool:
        return bool(self.gemini_api_key and self.gemini_model)

    @property
    def guard_ready(self) -> bool:
        return bool(self.guard_provider and self.guard_api_key and self.guard_model)


settings = Settings()
