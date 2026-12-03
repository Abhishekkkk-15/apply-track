from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

_ROOT_ENV = Path(__file__).resolve().parents[4] / ".env"


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env."""

    model_config = SettingsConfigDict(
        env_file=(".env", str(_ROOT_ENV)),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "ApplyTrack"
    environment: str = "development"
    debug: bool = False
    api_prefix: str = "/api/v1"
    frontend_url: str = "http://localhost:5173"
    backend_url: str = "http://localhost:8000"
    static_dir: str = ""

    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/applytrack"
    redis_url: str = "redis://localhost:6379/0"

    secret_key: str = "change-me-in-production-min-32-chars"
    encryption_key: str = ""
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7

    google_client_id: str = ""
    google_client_secret: str = ""
    google_redirect_uri: str = "http://localhost:8000/api/v1/auth/google/callback"
    google_sheets_redirect_uri: str = "http://localhost:8000/api/v1/integrations/sheets/callback"
    google_gmail_redirect_uri: str = "http://localhost:8000/api/v1/integrations/gmail/callback"
    google_docs_redirect_uri: str = "http://localhost:8000/api/v1/integrations/docs/callback"


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
