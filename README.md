# ApplyTrack

Multi-user SaaS job application tracking platform.

## Repository Layout

- `apps/api` — FastAPI backend, SQLAlchemy 2.0 async models, Alembic migrations, ARQ workers
- `apps/web` — React + TypeScript + Vite dashboard
- `apps/extension` — Chrome Manifest V3 capture extension
- `packages/shared-types` — Shared TypeScript contracts
- `packages/config` — Shared configuration presets
- `spec/` — Technical implementation specification
- `docs/` — Architecture, plans, and operational documentation

## Local Development

1. Copy `.env.example` to `.env` and set `DATABASE_URL` and `REDIS_URL`.
2. **Backend (`apps/api`):**
   ```bash
   cd apps/api
   uv sync
   uv run alembic upgrade head
   uv run uvicorn app.main:app --reload
   ```
3. **Worker (`apps/api`):**
   ```bash
   cd apps/api
   uv run arq app.workers.worker.WorkerSettings
   ```
4. **Frontend (`apps/web`):**
   ```bash
   cd apps/web
   pnpm install
   pnpm dev
   ```
