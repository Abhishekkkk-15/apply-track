from collections.abc import AsyncGenerator
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase

from app.core.config import get_settings


class Base(DeclarativeBase):
    """Base class for all SQLAlchemy ORM models."""


def normalize_async_database_url(raw_url: str) -> str:
    """Normalize standard PostgreSQL URLs to postgresql+asyncpg for SQLAlchemy async."""
    url = raw_url.strip()
    if url.startswith("postgres://"):
        url = "postgresql+asyncpg://" + url[len("postgres://") :]
    elif url.startswith("postgresql://"):
        url = "postgresql+asyncpg://" + url[len("postgresql://") :]
    elif url.startswith("postgresql+psycopg://"):
        url = "postgresql+asyncpg://" + url[len("postgresql+psycopg://") :]

    if url.startswith("postgresql+asyncpg://"):
        parsed = urlparse(url)
        if parsed.query:
            params: list[tuple[str, str]] = []
            for k, v in parse_qsl(parsed.query, keep_blank_values=True):
                if k == "sslmode":
                    params.append(("ssl", v))
                elif k == "channel_binding":
                    continue
                else:
                    params.append((k, v))
            url = urlunparse(parsed._replace(query=urlencode(params)))
    return url


def create_engine_and_sessionmaker(
    database_url: str | None = None,
) -> tuple[AsyncEngine, async_sessionmaker[AsyncSession]]:
    """Create an async SQLAlchemy engine and session factory."""
    settings = get_settings()
    url = normalize_async_database_url(database_url or settings.database_url)
    engine = create_async_engine(url, pool_pre_ping=True, echo=settings.debug)
    session_factory = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)
    return engine, session_factory


engine, async_session_factory = create_engine_and_sessionmaker()


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Yield a scoped async database session per request."""
    async with async_session_factory() as session:
        yield session
