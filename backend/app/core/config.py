"""Application settings loaded from environment variables."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    APP_NAME: str = "ScamRadar"
    APP_TAGLINE: str = "Detect Scams Before They Detect You."
    APP_ENV: str = "development"
    DEBUG: bool = False
    API_V1_PREFIX: str = "/api/v1"

    JWT_SECRET_KEY: str = "scamradar-local-dev-secret-change-in-production-32chars"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 120

    DATABASE_URL: str = f"sqlite:///{(PROJECT_ROOT / 'backend' / 'scamradar.db').as_posix()}"
    CORS_ORIGINS: str = "http://localhost:3000"
    REDIS_URL: str = "redis://localhost:6379/0"

    ENABLE_LIVE_URL_CHECKS: bool = True
    URL_CHECK_TIMEOUT_SECONDS: float = 5.0
    URL_MAX_REDIRECTS: int = 3
    PHISHING_FEED_PATH: str = str(PROJECT_ROOT / "backend" / "app" / "data" / "phishing_feed.json")
    GOOGLE_SAFE_BROWSING_API_KEY: str = ""

    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM_EMAIL: str = "noreply@scamradar.local"
    SMTP_USE_TLS: bool = True

    ML_MODEL_PATH: str = str(PROJECT_ROOT / "ml" / "artifacts" / "model.joblib")
    ML_VECTORIZER_PATH: str = str(PROJECT_ROOT / "ml" / "artifacts" / "vectorizer.joblib")
    ML_METADATA_PATH: str = str(PROJECT_ROOT / "ml" / "artifacts" / "metadata.json")
    ML_METRICS_PATH: str = str(PROJECT_ROOT / "ml" / "artifacts" / "metrics.json")

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @field_validator("JWT_SECRET_KEY")
    @classmethod
    def validate_secret_key(cls, value: str, info) -> str:
        env = info.data.get("APP_ENV", "development")
        if env == "production" and (len(value) < 32 or "replace-with" in value or "change-in-production" in value):
            raise ValueError("A strong JWT_SECRET_KEY (>= 32 chars) must be set in production.")
        return value


@lru_cache
def get_settings() -> Settings:
    return Settings()
