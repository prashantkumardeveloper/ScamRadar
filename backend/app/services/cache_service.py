"""Optional Redis cache wrapper that gracefully degrades when Redis is unavailable."""

from __future__ import annotations

import json
import logging
from typing import Any

import redis

from app.core.config import get_settings

logger = logging.getLogger(__name__)


class CacheService:
    def __init__(self) -> None:
        self._client: redis.Redis | None = None
        self._attempted = False

    def _get_client(self) -> redis.Redis | None:
        if self._attempted:
            return self._client
        self._attempted = True
        settings = get_settings()
        if not settings.REDIS_URL:
            return None
        try:
            client = redis.from_url(
                settings.REDIS_URL,
                socket_connect_timeout=0.5,
                socket_timeout=0.5,
                decode_responses=True,
            )
            client.ping()
            self._client = client
        except Exception:
            logger.info("Redis unavailable; continuing without cache.")
            self._client = None
        return self._client

    @property
    def is_available(self) -> bool:
        return self._get_client() is not None

    def get_json(self, key: str) -> Any | None:
        client = self._get_client()
        if client is None:
            return None
        try:
            raw = client.get(key)
            return json.loads(raw) if raw else None
        except Exception:
            return None

    def set_json(self, key: str, value: Any, ttl_seconds: int = 300) -> None:
        client = self._get_client()
        if client is None:
            return
        try:
            client.setex(key, ttl_seconds, json.dumps(value))
        except Exception:
            pass


cache_service = CacheService()
