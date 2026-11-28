# syntax=docker/dockerfile:1

# --- Stage 1: Build React/Vite frontend + Chrome extension ---
FROM node:22-alpine AS web-builder
WORKDIR /app

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/package.json
COPY apps/extension/package.json apps/extension/package.json

RUN pnpm install --frozen-lockfile --filter @applytrack/web... --filter @applytrack/extension...

COPY apps/web apps/web
COPY apps/extension apps/extension
RUN pnpm --filter @applytrack/web build && pnpm --filter @applytrack/extension build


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
COPY --from=web-builder /app/apps/extension/dist /tmp/extension-dist

RUN mkdir -p /app/apps/api/static/downloads \
    && python3 -c "import shutil; shutil.make_archive('/app/apps/api/static/downloads/applytrack-extension', 'zip', '/tmp/extension-dist')" \
    && rm -rf /tmp/extension-dist \
    && sed -i 's/\r$//' /app/apps/api/start.sh \
    && chmod +x /app/apps/api/start.sh

EXPOSE 8000

CMD ["/app/apps/api/start.sh"]
