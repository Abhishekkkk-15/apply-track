# syntax=docker/dockerfile:1

# --- Stage 1: Build React/Vite frontend ---
FROM node:22-alpine AS web-builder
WORKDIR /app

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/package.json

RUN pnpm install --frozen-lockfile --filter @applytrack/web...

COPY apps/web apps/web
RUN pnpm --filter @applytrack/web build


# --- Stage 2: Single-container Python API + Worker + Frontend static runtime ---
FROM python:3.12-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_LINK_MODE=copy \
    ENVIRONMENT=production \
    PORT=8000

COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

WORKDIR /app/apps/api

COPY apps/api/pyproject.toml apps/api/uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

COPY apps/api/alembic.ini ./
COPY apps/api/migrations ./migrations
COPY apps/api/app ./app
COPY apps/api/start.sh ./start.sh
COPY --from=web-builder /app/apps/web/dist ./static

RUN sed -i 's/\r$//' /app/apps/api/start.sh && chmod +x /app/apps/api/start.sh

EXPOSE 8000

CMD ["/app/apps/api/start.sh"]
