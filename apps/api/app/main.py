import asyncio
from collections.abc import Awaitable, Callable
from pathlib import Path

from fastapi import APIRouter, Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from redis.asyncio import from_url as redis_from_url
from sqlalchemy import text

from app.core.config import get_settings
from app.core.database import async_session_factory
from app.core.logging import configure_logging
from app.modules.analytics.router import router as analytics_router
from app.modules.applications.router import router as applications_router
from app.modules.auth.router import router as auth_router
from app.modules.companies.router import router as companies_router
from app.modules.integrations.gmail.review_router import router as email_review_router
from app.modules.integrations.gmail.router import router as gmail_router
from app.modules.integrations.google_docs.router import router as docs_router
from app.modules.integrations.google_sheets.router import router as sheets_router
from app.modules.integrations.router import router as integrations_router
from app.modules.jobs.router import router as jobs_router
from app.modules.reminders.router import router as reminders_router
from app.shared.exceptions import register_exception_handlers
from app.shared.schemas import HealthResponse

ProbeFn = Callable[[], Awaitable[bool]]


async def check_database() -> bool:
    """Probe PostgreSQL connectivity."""
    try:
        async with async_session_factory() as session:
            await asyncio.wait_for(session.execute(text("SELECT 1")), timeout=10.0)
        return True
    except Exception:
        return False


async def check_redis() -> bool:
    """Probe Redis connectivity."""
    settings = get_settings()
    client = redis_from_url(settings.redis_url, socket_connect_timeout=5.0, socket_timeout=5.0)
    try:
        await client.ping()
        return True
    except Exception:
        return False
    finally:
        await client.aclose()


def get_health_probes() -> tuple[ProbeFn, ProbeFn]:
    """Dependency provider for health probes (overridable in tests)."""
    return check_database, check_redis


def create_app() -> FastAPI:
    """Application factory for the ApplyTrack modular monolith."""
    settings = get_settings()
    settings.validate_production_security()
    configure_logging(debug=settings.debug)

    app = FastAPI(
        title=settings.app_name,
        version="0.1.0",
        docs_url=f"{settings.api_prefix}/docs",
        openapi_url=f"{settings.api_prefix}/openapi.json",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=[settings.frontend_url],
        allow_origin_regex=r"^chrome-extension://.*$",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(app)

    api_router = APIRouter(prefix=settings.api_prefix)

    @api_router.get("/health", response_model=HealthResponse, tags=["system"])
    async def health_check(
        probes: tuple[ProbeFn, ProbeFn] = Depends(get_health_probes),
    ) -> HealthResponse:
        db_probe, redis_probe = probes
        db_ok, redis_ok = await asyncio.gather(db_probe(), redis_probe())
        overall = "ok" if (db_ok and redis_ok) else "degraded"
        return HealthResponse(
            status=overall,
            database="ok" if db_ok else "unavailable",
            redis="ok" if redis_ok else "unavailable",
        )

    api_router.include_router(auth_router)
    api_router.include_router(companies_router)
    api_router.include_router(jobs_router)
    api_router.include_router(applications_router)
    api_router.include_router(reminders_router)
    api_router.include_router(analytics_router)
    api_router.include_router(integrations_router)
    api_router.include_router(sheets_router)
    api_router.include_router(docs_router)
    api_router.include_router(gmail_router)
    api_router.include_router(email_review_router)
    app.include_router(api_router)

    _mount_spa_frontend(app, settings.static_dir, settings.api_prefix)
    return app


def _resolve_static_dir(configured_dir: str) -> Path | None:
    """Resolve the built frontend directory when present on disk."""
    candidate = (
        Path(configured_dir)
        if configured_dir
        else Path(__file__).resolve().parents[1] / "static"
    )
    resolved = candidate.resolve()
    if (resolved / "index.html").is_file():
        return resolved
    return None


def _mount_spa_frontend(app: FastAPI, configured_dir: str, api_prefix: str) -> None:
    """Serve the built Vite SPA and assets from FastAPI in single-container deployments."""
    static_path = _resolve_static_dir(configured_dir)
    if static_path is None:
        return

    assets_dir = static_path / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    api_prefix_clean = api_prefix.lstrip("/")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa(full_path: str) -> FileResponse:
        if full_path == api_prefix_clean or full_path.startswith(f"{api_prefix_clean}/"):
            raise HTTPException(status_code=404, detail="Not Found")

        if full_path:
            target = (static_path / full_path).resolve()
            if target.is_relative_to(static_path) and target.is_file():
                return FileResponse(target)

        return FileResponse(static_path / "index.html")


app = create_app()
