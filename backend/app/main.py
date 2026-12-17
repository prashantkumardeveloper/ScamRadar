"""FastAPI entrypoint for ScamRadar backend."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import analyze, auth, dashboard, health, history, intelligence, trusted_circle
from app.core.config import get_settings
from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.services.ml_service import ml_service
from app.services.seed_service import seed_demo_templates


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure tables exist in local SQLite dev if migrations weren't run separately, and seed demo templates
    Base.metadata.create_all(bind=engine)
    ml_service.load()
    db = SessionLocal()
    try:
        seed_demo_templates(db)
    finally:
        db.close()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.APP_NAME,
        description=settings.APP_TAGLINE,
        version="1.0.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    prefix = settings.API_V1_PREFIX
    app.include_router(health.router, prefix=prefix)
    app.include_router(auth.router, prefix=prefix)
    app.include_router(analyze.router, prefix=prefix)
    app.include_router(history.router, prefix=prefix)
    app.include_router(trusted_circle.router, prefix=prefix)
    app.include_router(intelligence.router, prefix=prefix)
    app.include_router(dashboard.router, prefix=prefix)

    @app.get("/")
    def root() -> dict:
        return {
            "name": settings.APP_NAME,
            "tagline": settings.APP_TAGLINE,
            "docs": "/docs",
            "health": f"{prefix}/health",
        }

    return app


app = create_app()
