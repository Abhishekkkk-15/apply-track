# ApplyTrack All-Phases Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build ApplyTrack, a multi-user SaaS job application tracking platform with a FastAPI modular monolith backend, React + TypeScript dashboard, Chrome Manifest V3 capture extension, Google Sheets one-way sync, and Gmail event detection across Phases 0–8.

**Architecture:** Modular monolith in `apps/api` (FastAPI + SQLAlchemy 2.0 async + PostgreSQL + ARQ/Redis workers) serving `/api/v1`, paired with a React + TypeScript + Vite dashboard in `apps/web` and a Chrome Manifest V3 capture extension in `apps/extension`. All state changes happen through domain services with strict `user_id` isolation, append-only `application_events`, and a PostgreSQL `sync_outbox` for reliable background synchronization.

**Tech Stack:** Python 3.12+, FastAPI, Pydantic v2, SQLAlchemy 2.0 async, Alembic, PostgreSQL, Redis, ARQ, `uv`, React, TypeScript, Vite, Tailwind CSS, shadcn/ui, TanStack Query, React Router, React Hook Form + Zod, `pnpm`, Chrome Manifest V3.

**Spec:** [spec/writing-block.md](../../../spec/writing-block.md)

## Global Constraints

- Base API URL is `/api/v1`; all IDs are UUIDs and all timestamps are ISO 8601 UTC (`TIMESTAMPTZ`).
- Every user-owned query must scope by the authenticated `user_id` derived from the session/token—never trust a `user_id` in a request payload.
- Business logic must live in domain `service.py` modules, never inside FastAPI route handlers.
- `application_events` is append-only; corrections create new compensating events rather than mutating history.
- `sync_outbox` in PostgreSQL is the durable record of pending background sync work, written in the same DB transaction as the state change.
- One active application per `(user_id, job_id)` in MVP; missing extracted fields stay `null` rather than being fabricated.
- Error responses use `{"error": {"code": str, "message": str, "details": Any | null}}`.
- OAuth login scopes and Gmail/Sheets integration scopes must remain separate; OAuth tokens are encrypted at rest and never logged or exposed to the frontend.
- Google Sheets sync is one-way (`ApplyTrack -> Google Sheets`) keyed by stable `Application ID` (UUID), never by row number.
- Ambiguous email matches and low-confidence job matches must not be auto-merged; emails go to `needs_review`.

## Review Focus

- **Cross-user IDOR on nested resources:** User A passing User B's `job_id`, `company_id`, or `application_id` in `POST /applications`, `PATCH /applications/{id}`, or `GET /applications/{id}/events` must return `404` (or `403`) without leaking existence; pinned in Phase 1 & Phase 2 multi-user tests.
- **Duplicate `/jobs/capture` with concurrent or repeated `idempotency_key`:** Retries from the Chrome extension must return the canonical `job_id` and `application_id` without creating duplicate jobs, applications, or outbox rows; pinned in Phase 2 capture tests.
- **SSRF on backend URL fetch (if used):** Fetching `http://127.0.0.1`, `169.254.169.254`, `10.0.0.0/8`, `file://`, or redirects to internal IPs must be rejected before connecting; pinned in Phase 2/4 extraction tests.
- **External row edits/deletes in Google Sheets:** If a user reorders or deletes rows in the target worksheet, `sync_application_to_sheet` must reconcile by `Application ID` column and never overwrite another application's row by row index; pinned in Phase 5 Sheets tests.
- **Ambiguous or duplicate Gmail messages:** Re-delivering the same `gmail_message_id` must be a no-op, and a message matching only by company name (with multiple open roles) must land in `needs_review` without mutating application status; pinned in Phase 6 Gmail tests.

---

## Phase 0 — Project Foundation

**Goal:** Establish a runnable monorepo with local PostgreSQL/Redis connectivity, FastAPI health check, React/Vite shell, Alembic, structured logging, and CI checks.

### Task 0.1: Monorepo scaffolding and local environment
**Files:**
- Create: `.env.example`, `.gitignore`, `README.md`
- Create: `packages/shared-types/package.json`, `packages/config/package.json`

- [ ] **Step 1:** Create root `.gitignore`, `.env.example` (with `DATABASE_URL`, `REDIS_URL`, `SECRET_KEY`, `ENCRYPTION_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `FRONTEND_URL`).
- [ ] **Step 2:** Create `packages/shared-types` and `packages/config` workspace stubs and root `README.md` documenting direct local dev commands (`uv`, `pnpm`, local/managed PostgreSQL & Redis).
- [ ] **Step 3:** Verify local PostgreSQL and Redis instances are reachable using `DATABASE_URL` and `REDIS_URL`.
- [ ] **Step 4:** Commit: `chore: initialize monorepo structure and environment config`.

### Task 0.2: FastAPI app, config, logging, database, and health endpoint
**Files:**
- Create: `apps/api/pyproject.toml`, `apps/api/alembic.ini`, `apps/api/.env.example`
- Create: `apps/api/app/main.py`, `apps/api/app/core/config.py`, `apps/api/app/core/logging.py`, `apps/api/app/core/database.py`
- Create: `apps/api/app/shared/exceptions.py`, `apps/api/app/shared/schemas.py`, `apps/api/app/shared/enums.py`
- Create: `apps/api/migrations/env.py`, `apps/api/migrations/script.py.mako`
- Test: `apps/api/app/tests/test_health.py`

**Interfaces:**
- Produces: `app.core.config.get_settings() -> Settings`, `app.core.database.get_db() -> AsyncGenerator[AsyncSession, None]`, `app.core.database.Base` (SQLAlchemy DeclarativeBase).

- [ ] **Step 1: Write failing test** in `apps/api/app/tests/test_health.py`: `test_health_check_returns_ok` asserting `GET /api/v1/health` returns `200` with `{"status": "ok", "database": "ok", "redis": "ok"}`.
- [ ] **Step 2:** Run `cd apps/api && uv run pytest app/tests/test_health.py -v` and verify it fails.
- [ ] **Step 3:** Initialize `apps/api/pyproject.toml` (FastAPI, Pydantic v2, pydantic-settings, SQLAlchemy 2.0 async, asyncpg, alembic, arq, redis, structlog, pytest, httpx, ruff) and `uv sync`.
- [ ] **Step 4:** Implement `config.py`, `logging.py` (JSON structured logging), `database.py` (async engine + `async_sessionmaker` + `Base`), `exceptions.py` (global exception handler returning `{"error": {"code", "message", "details"}}`), `enums.py` (all 5 `StrEnum` classes from Spec 4.2), and `main.py` with `/api/v1/health`.
- [ ] **Step 5:** Configure `alembic.ini` and `migrations/env.py` for async SQLAlchemy.
- [ ] **Step 6:** Run `uv run pytest app/tests/test_health.py -v` and `uv run alembic current`; verify PASS.
- [ ] **Step 7:** Commit: `feat(api): scaffold FastAPI app, async DB, logging, and health endpoint`.

### Task 0.3: React + Vite frontend shell and CI workflow
**Files:**
- Create: `apps/web/package.json`, `apps/web/vite.config.ts`, `apps/web/tsconfig.json`, `apps/web/index.html`
- Create: `apps/web/src/app/App.tsx`, `apps/web/src/app/providers.tsx`, `apps/web/src/app/router.tsx`
- Create: `apps/web/src/lib/api.ts`, `apps/web/src/lib/query-client.ts`, `apps/web/src/styles/index.css`
- Create: `.github/workflows/ci.yml`

- [ ] **Step 1:** Scaffold `apps/web` with Vite + React + TypeScript, Tailwind CSS, TanStack Query, React Router, React Hook Form, Zod, and shadcn/ui base setup.
- [ ] **Step 2:** Implement `providers.tsx` (QueryClientProvider), `router.tsx` (placeholder routes), and `api.ts` (fetch wrapper with `credentials: "include"` and `/api/v1` base).
- [ ] **Step 3:** Add `.github/workflows/ci.yml` running `ruff check`, `pytest` for `apps/api`, and `pnpm lint && pnpm build` for `apps/web`.
- [ ] **Step 4:** Verify `cd apps/web && pnpm build` succeeds with 0 errors.
- [ ] **Step 5:** Commit: `feat(web): initialize React Vite shell and CI workflow`.

---

## Phase 1 — Authentication and Database

**Goal:** Implement the complete PostgreSQL schema via Alembic, Google OAuth sign-in with secure HttpOnly refresh cookies, `get_current_user` dependency, and multi-user isolation tests.

### Task 1.1: Core SQLAlchemy models and initial Alembic migration
**Files:**
- Create: `apps/api/app/modules/users/models.py` (`User`)
- Create: `apps/api/app/modules/companies/models.py` (`Company`)
- Create: `apps/api/app/modules/jobs/models.py` (`Job`)
- Create: `apps/api/app/modules/applications/models.py` (`Application`)
- Create: `apps/api/app/modules/events/models.py` (`ApplicationEvent`)
- Create: `apps/api/app/modules/reminders/models.py` (`FollowUpReminder`)
- Create: `apps/api/app/modules/integrations/models.py` (`Integration`, `EmailRecord`, `EmailSyncState`, `SheetSyncState`, `SyncOutbox`)
- Create: `apps/api/migrations/versions/0001_initial_schema.py`
- Test: `apps/api/app/tests/test_models.py`

**Interfaces:**
- Produces: All 11 SQLAlchemy models matching Spec 4.3 (UUID PKs, UTC `TIMESTAMPTZ`, indexes, unique constraints `(user_id, job_id)` on `applications`, `(user_id, provider)` on `integrations`, `(user_id, gmail_message_id)` on `email_records`).

- [ ] **Step 1: Write failing test** `test_unique_application_per_user_job` in `apps/api/app/tests/test_models.py` verifying DB constraint rejects a second `Application` for the same `(user_id, job_id)`.
- [ ] **Step 2:** Implement all 11 SQLAlchemy 2.0 models with exact columns, types, FKs, indexes, and unique constraints from Spec 4.3.
- [ ] **Step 3:** Generate and review `0001_initial_schema.py` via `uv run alembic revision --autogenerate -m "initial schema"` and apply `uv run alembic upgrade head`.
- [ ] **Step 4:** Run `uv run pytest app/tests/test_models.py -v` and verify PASS.
- [ ] **Step 5:** Commit: `feat(db): add core SQLAlchemy models and initial migration`.

### Task 1.2: Security utilities, token encryption, and JWT/cookie session handling
**Files:**
- Create: `apps/api/app/core/security.py` (JWT access/refresh creation & verification, OAuth state signing)
- Create: `apps/api/app/core/encryption.py` (Fernet/AES-GCM encrypt/decrypt for OAuth tokens)
- Create: `apps/api/app/core/dependencies.py` (`get_current_user`)
- Test: `apps/api/app/tests/test_security.py`

**Interfaces:**
- Produces: `create_access_token(user_id: UUID) -> str`, `create_refresh_token(user_id: UUID) -> str`, `decode_token(token: str) -> TokenPayload`, `encrypt_token(plaintext: str) -> str`, `decrypt_token(ciphertext: str) -> str`, `get_current_user(...) -> User`.

- [ ] **Step 1: Write failing tests** in `test_security.py` for JWT round-trip, expired token rejection (`401`), encryption round-trip, and `get_current_user` rejecting missing/invalid tokens.
- [ ] **Step 2:** Run `uv run pytest app/tests/test_security.py -v` (expected FAIL).
- [ ] **Step 3:** Implement `security.py`, `encryption.py`, and `dependencies.py`.
- [ ] **Step 4:** Run `uv run pytest app/tests/test_security.py -v` (expected PASS).
- [ ] **Step 5:** Commit: `feat(auth): add JWT, encryption, and get_current_user dependency`.

### Task 1.3: Google OAuth login, refresh, logout, and `/auth/me`
**Files:**
- Create: `apps/api/app/modules/auth/schemas.py`, `apps/api/app/modules/auth/service.py`, `apps/api/app/modules/auth/router.py`
- Modify: `apps/api/app/main.py` (mount `/api/v1/auth` router)
- Test: `apps/api/app/tests/test_auth_api.py`

**Interfaces:**
- Produces: `GET /api/v1/auth/google/login`, `GET /api/v1/auth/google/callback`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me`.

- [ ] **Step 1: Write failing tests** in `test_auth_api.py`: `test_google_login_redirects_with_state`, `test_callback_rejects_invalid_state`, `test_callback_creates_user_and_sets_httponly_cookie` (mocking Google token exchange), `test_refresh_rotates_access_token`, `test_logout_clears_cookie`, `test_me_returns_authenticated_user`, `test_me_unauthenticated_returns_401`.
- [ ] **Step 2:** Run tests to verify failure.
- [ ] **Step 3:** Implement `auth/schemas.py`, `auth/service.py` (state validation, upsert user by `google_sub`/email, issue access + HttpOnly/SameSite refresh cookie; login scopes `openid email profile` only), and `auth/router.py`.
- [ ] **Step 4:** Run `uv run pytest app/tests/test_auth_api.py -v` and verify PASS.
- [ ] **Step 5:** Commit: `feat(auth): implement Google OAuth login, refresh, logout, and /auth/me`.

---

## Phase 2 — Core Job and Application Management

**Goal:** Deliver full backend CRUD, normalization, deduplication, idempotent `/jobs/capture`, append-only application events, follow-up reminders, and cross-user isolation tests.

### Task 2.1: URL normalization, company normalization, and job deduplication
**Files:**
- Create: `apps/api/app/modules/matching/normalizer.py`
- Create: `apps/api/app/modules/matching/job_matcher.py`
- Test: `apps/api/app/tests/test_normalization_and_matching.py`

**Interfaces:**
- Produces: `normalize_url(url: str) -> str`, `normalize_company_name(name: str) -> str`, `extract_domain(url: str) -> str | None`, `find_matching_job(db: AsyncSession, user_id: UUID, normalized_url: str | None, external_job_id: str | None, source_platform: str | None, company_id: UUID | None, title: str) -> Job | None`.

- [ ] **Step 1: Write failing unit tests** for stripping `utm_*`/`fbclid`/`gclid` while preserving `gh_jid`/`lever`/`jobId` params, trailing slash & host-casing normalization, company suffix normalization (`Pvt Ltd`, `Inc`, `LLC`), and confidence-tiered job matching (no auto-merge on company-only).
- [ ] **Step 2:** Run tests (expected FAIL).
- [ ] **Step 3:** Implement `normalizer.py` and `job_matcher.py`.
- [ ] **Step 4:** Run `uv run pytest app/tests/test_normalization_and_matching.py -v` (expected PASS).
- [ ] **Step 5:** Commit: `feat(matching): add URL/company normalization and job deduplication`.

### Task 2.2: Companies module (`/api/v1/companies`)
**Files:**
- Create: `apps/api/app/modules/companies/schemas.py`, `apps/api/app/modules/companies/service.py`, `apps/api/app/modules/companies/router.py`
- Modify: `apps/api/app/main.py`
- Test: `apps/api/app/tests/test_companies_api.py`

- [ ] **Step 1: Write failing tests** for `GET /companies`, `POST /companies`, `GET /companies/{id}`, `PATCH /companies/{id}`, `GET /companies/{id}/applications`, and cross-user `404` isolation.
- [ ] **Step 2:** Implement `companies` schemas, service (user-scoped queries, `normalized_name` computation), and router.
- [ ] **Step 3:** Run `uv run pytest app/tests/test_companies_api.py -v` (expected PASS).
- [ ] **Step 4:** Commit: `feat(companies): implement user-scoped company CRUD and applications lookup`.

### Task 2.3: Jobs module and idempotent `/api/v1/jobs/capture`
**Files:**
- Create: `apps/api/app/modules/jobs/schemas.py`, `apps/api/app/modules/jobs/service.py`, `apps/api/app/modules/jobs/router.py`
- Modify: `apps/api/app/main.py`
- Test: `apps/api/app/tests/test_jobs_api.py`

**Interfaces:**
- Produces: `POST /api/v1/jobs`, `POST /api/v1/jobs/capture`, `GET /api/v1/jobs`, `GET /api/v1/jobs/{job_id}`, `PATCH /api/v1/jobs/{job_id}`, `DELETE /api/v1/jobs/{job_id}`.

- [ ] **Step 1: Write failing tests** for manual job creation, list filtering/pagination (`search`, `company_id`, `source`, `page`, `page_size`, `sort`), soft-delete protection when referenced by an application, `POST /jobs/capture` with `action="save"` and `action="applied"`, idempotency on repeated `idempotency_key`, and cross-user `404`.
- [ ] **Step 2:** Implement `jobs` schemas, service (transactional company upsert, deduplication via `job_matcher`, optional application + initial event + `sync_outbox` record), and router.
- [ ] **Step 3:** Run `uv run pytest app/tests/test_jobs_api.py -v` (expected PASS).
- [ ] **Step 4:** Commit: `feat(jobs): implement job CRUD and idempotent /jobs/capture endpoint`.

### Task 2.4: Applications, append-only events, and follow-up reminders
**Files:**
- Create: `apps/api/app/modules/events/schemas.py`, `apps/api/app/modules/events/service.py`
- Create: `apps/api/app/modules/applications/schemas.py`, `apps/api/app/modules/applications/service.py`, `apps/api/app/modules/applications/router.py`
- Create: `apps/api/app/modules/reminders/schemas.py`, `apps/api/app/modules/reminders/service.py`, `apps/api/app/modules/reminders/router.py`
- Modify: `apps/api/app/main.py`
- Test: `apps/api/app/tests/test_applications_api.py`

- [ ] **Step 1: Write failing tests** for `POST /applications` (creates application + initial event + outbox in one transaction; rejects duplicate `(user_id, job_id)` with `409`; rejects another user's `job_id` with `404`), `GET /applications` (filters `search`, `status`, `company_id`, `source`, `applied_from`, `applied_to`), `GET /applications/{id}`, `PATCH /applications/{id}` (appends `STATUS_CHANGED` event + outbox), `GET/POST /applications/{id}/events`, `POST /applications/{id}/reminders`, and multi-user isolation.
- [ ] **Step 2:** Implement `events/service.py` (append-only helper), `applications` module, and `reminders` module.
- [ ] **Step 3:** Run `uv run pytest app/tests/test_applications_api.py -v` (expected PASS).
- [ ] **Step 4:** Commit: `feat(applications): add applications, append-only events, and reminders`.

---

## Phase 3 — Dashboard MVP

**Goal:** Deliver the primary React + TypeScript web interface so a user can sign in, manage jobs, applications, companies, and view overview metrics without any external integration.

### Task 3.1: Auth context, protected routing, and app shell layout
**Files:**
- Create: `apps/web/src/lib/auth.ts`, `apps/web/src/components/layout/Sidebar.tsx`, `apps/web/src/components/layout/Header.tsx`, `apps/web/src/components/layout/PageContainer.tsx`
- Create: `apps/web/src/features/auth/LoginPage.tsx`
- Modify: `apps/web/src/app/router.tsx`

- [ ] **Step 1:** Implement `auth.ts` (`useCurrentUser`, login redirect to `/api/v1/auth/google/login`, silent refresh on `401`, logout).
- [ ] **Step 2:** Build responsive `Sidebar`, `Header`, `PageContainer`, and `ProtectedRoute` wrapper.
- [ ] **Step 3:** Verify `pnpm build` passes.
- [ ] **Step 4:** Commit: `feat(web): add auth context, protected routes, and dashboard layout`.

### Task 3.2: Overview page and basic metrics endpoint
**Files:**
- Create: `apps/api/app/modules/analytics/schemas.py`, `apps/api/app/modules/analytics/service.py`, `apps/api/app/modules/analytics/router.py`
- Modify: `apps/api/app/main.py`
- Create: `apps/web/src/features/dashboard/OverviewPage.tsx`, `apps/web/src/features/dashboard/QuickAddJobModal.tsx`
- Test: `apps/api/app/tests/test_analytics_overview.py`

- [ ] **Step 1: Write failing backend test** for `GET /api/v1/analytics/overview` returning user-scoped counts (`total_applications`, `active_applications`, `interviews`, `offers`, `rejections`, `response_rate`, `recent_activity`).
- [ ] **Step 2:** Implement `analytics/service.py` and `analytics/router.py` for `/overview` and verify test passes.
- [ ] **Step 3:** Build `OverviewPage.tsx` (metric cards, recent activity timeline, upcoming follow-ups, quick-add job modal) with loading/empty/error states.
- [ ] **Step 4:** Commit: `feat(dashboard): add overview analytics endpoint and OverviewPage`.

### Task 3.3: Applications table, filters, and Application Details view
**Files:**
- Create: `apps/web/src/features/applications/ApplicationsPage.tsx`, `apps/web/src/features/applications/ApplicationDetailPage.tsx`, `apps/web/src/features/applications/StatusBadge.tsx`, `apps/web/src/features/applications/api.ts`

- [ ] **Step 1:** Implement TanStack Query hooks in `applications/api.ts` for list, detail, status patch, manual event creation, and reminder creation.
- [ ] **Step 2:** Build `ApplicationsPage.tsx` with high-density table (`Company | Role | Status | Applied date | Source | Last activity`), search input, status/company/date filters, sorting, pagination, and inline quick status update.
- [ ] **Step 3:** Build `ApplicationDetailPage.tsx` showing job/company info, description, status selector, notes, chronological timeline, reminders, and placeholder related-emails section.
- [ ] **Step 4:** Verify `pnpm build` passes.
- [ ] **Step 5:** Commit: `feat(web): add Applications table and ApplicationDetailPage`.

### Task 3.4: Saved Jobs, Companies, and Settings (profile) pages
**Files:**
- Create: `apps/web/src/features/jobs/SavedJobsPage.tsx`, `apps/web/src/features/jobs/JobFormModal.tsx`
- Create: `apps/web/src/features/companies/CompaniesPage.tsx`, `apps/web/src/features/companies/CompanyDetailPage.tsx`
- Create: `apps/web/src/features/settings/SettingsPage.tsx`
- Modify: `apps/web/src/app/router.tsx`

- [ ] **Step 1:** Build `SavedJobsPage.tsx` (open listing, mark as applied, edit, remove, create application) and `JobFormModal.tsx` (React Hook Form + Zod).
- [ ] **Step 2:** Build `CompaniesPage.tsx` and `CompanyDetailPage.tsx` (company metadata, application count, latest status, notes).
- [ ] **Step 3:** Build `SettingsPage.tsx` shell (profile display; export/deletion wired in Phase 8).
- [ ] **Step 4:** Verify `pnpm lint && pnpm build` passes; manually verify Phase 3 end-to-end milestone (sign in -> add job -> create application -> update status -> see timeline & dashboard).
- [ ] **Step 5:** Commit: `feat(web): add Saved Jobs, Companies, and Settings pages`.

---

## Phase 4 — Chrome Extension

**Goal:** Build the Manifest V3 Chrome extension to extract job details from arbitrary pages, let users review/edit, and capture to `/api/v1/jobs/capture`.

### Task 4.1: Manifest V3 setup, auth bridge, and API client
**Files:**
- Create: `apps/extension/package.json`, `apps/extension/tsconfig.json`, `apps/extension/manifest.json`
- Create: `apps/extension/src/background/service-worker.ts`, `apps/extension/src/lib/api.ts`, `apps/extension/src/lib/auth.ts`, `apps/extension/src/types/job.ts`

- [ ] **Step 1:** Configure Manifest V3 (`activeTab`, `storage`, host permissions for ApplyTrack API) and TypeScript build.
- [ ] **Step 2:** Implement `ExtractedJob` type (Spec 8.2), `api.ts` (`POST /api/v1/jobs/capture` with deterministic/UUID `idempotency_key`), and `auth.ts` (authenticate via ApplyTrack web session / token handoff).
- [ ] **Step 3:** Verify `cd apps/extension && pnpm build` succeeds.
- [ ] **Step 4:** Commit: `feat(extension): initialize Manifest V3 extension and API client`.

### Task 4.2: Extraction pipeline (JSON-LD -> Metadata -> Generic DOM -> Adapters)
**Files:**
- Create: `apps/extension/src/content/extractors/json-ld.ts`
- Create: `apps/extension/src/content/extractors/metadata.ts`
- Create: `apps/extension/src/content/extractors/generic-dom.ts`
- Create: `apps/extension/src/content/extractors/platform-adapters/index.ts`
- Create: `apps/extension/src/content/extractor.ts`, `apps/extension/src/content/index.ts`
- Create: `apps/extension/src/lib/normalizer.ts`
- Test: `apps/extension/src/__tests__/extractor.test.ts`

- [ ] **Step 1: Write failing unit tests** (Vitest + jsdom) covering: Schema.org `JobPosting` JSON-LD page, OpenGraph-only page, generic career page DOM, incomplete page (verifying missing fields stay `null`, never fabricated).
- [ ] **Step 2:** Run `pnpm test` (expected FAIL).
- [ ] **Step 3:** Implement tiered extraction in `extractor.ts` following Spec 8.2 order, returning `ExtractedJob` with `confidence`.
- [ ] **Step 4:** Run `pnpm test` (expected PASS).
- [ ] **Step 5:** Commit: `feat(extension): implement tiered job extraction pipeline`.

### Task 4.3: Extension Popup UI (Review, Edit, Save Job, Mark as Applied)
**Files:**
- Create: `apps/extension/src/popup/App.tsx`, `apps/extension/src/popup/components/JobReviewForm.tsx`

- [ ] **Step 1:** Build popup UI displaying extracted fields in an editable form, "Save Job" (`action: "save"`), "Mark as Applied" (`action: "applied"` — explicit confirmation only), and "Open ApplyTrack Dashboard" link.
- [ ] **Step 2:** Verify `pnpm build` and `pnpm test` pass.
- [ ] **Step 3:** Commit: `feat(extension): add popup review form and capture actions`.

---

## Phase 5 — Google Sheets Integration

**Goal:** Implement transactional outbox processing with ARQ + Redis and one-way `ApplyTrack -> Google Sheets` synchronization keyed by stable Application ID.

### Task 5.1: ARQ worker setup and transactional outbox dispatcher
**Files:**
- Create: `apps/api/app/workers/worker.py`, `apps/api/app/workers/outbox_tasks.py`
- Test: `apps/api/app/tests/test_outbox_worker.py`

**Interfaces:**
- Produces: `WorkerSettings` for ARQ, `process_outbox(ctx)` polling `sync_outbox` (`status = 'pending'`, `available_at <= now()`) with exponential backoff and max retry limit.

- [ ] **Step 1: Write failing tests** for `process_outbox`: dispatches pending event and marks `processed`, retries failed dispatch with exponential backoff, marks permanently failed after max attempts without discarding row.
- [ ] **Step 2:** Implement `worker.py` and `outbox_tasks.py`.
- [ ] **Step 3:** Run `uv run pytest app/tests/test_outbox_worker.py -v` (expected PASS).
- [ ] **Step 4:** Commit: `feat(workers): add ARQ worker and transactional outbox dispatcher`.

### Task 5.2: Google Sheets OAuth, configuration, mapper, and sync task
**Files:**
- Create: `apps/api/app/modules/integrations/google_sheets/client.py`, `mapper.py`, `service.py`, `router.py`, `tasks.py`
- Create: `apps/api/app/workers/sheets_tasks.py`
- Modify: `apps/api/app/main.py`, `apps/api/app/workers/worker.py`
- Test: `apps/api/app/tests/test_sheets_integration.py`

**Interfaces:**
- Produces: `POST /api/v1/integrations/sheets/connect`, `POST /api/v1/integrations/sheets/configure`, `POST /api/v1/integrations/sheets/sync`, `POST /api/v1/integrations/sheets/disconnect`, `GET /api/v1/integrations`.

- [ ] **Step 1: Write failing tests** for row mapping (all 11 columns from Spec 10.2), upsert by `Application ID` column when rows were reordered or deleted externally (never by row number), idempotent double-sync, `202` async response on `/sync`, and credential removal on `/disconnect`.
- [ ] **Step 2:** Implement `google_sheets` client, mapper, service, router, and ARQ `sync_application_to_sheet` task.
- [ ] **Step 3:** Run `uv run pytest app/tests/test_sheets_integration.py -v` (expected PASS).
- [ ] **Step 4:** Commit: `feat(sheets): implement Google Sheets OAuth, outbox sync, and row reconciliation`.

### Task 5.3: Integrations UI for Google Sheets
**Files:**
- Create: `apps/web/src/features/integrations/IntegrationsPage.tsx`, `apps/web/src/features/integrations/SheetsConfigModal.tsx`
- Modify: `apps/web/src/app/router.tsx`

- [ ] **Step 1:** Build `IntegrationsPage.tsx` with cards for Gmail, Google Sheets, and Chrome Extension showing connection state, `last_synced_at`, `last_error`, connect/configure/sync/disconnect actions.
- [ ] **Step 2:** Verify `pnpm build` passes.
- [ ] **Step 3:** Commit: `feat(web): add Integrations management page and Sheets configuration`.

---

## Phase 6 — Gmail Integration

**Goal:** Detect application-related emails via Gmail History API, classify and match them deterministically, auto-update high-confidence matches, and route ambiguous emails to the Review Queue.

### Task 6.1: Gmail OAuth, History API incremental sync, and deduplication
**Files:**
- Create: `apps/api/app/modules/integrations/gmail/client.py`, `schemas.py`, `service.py`, `router.py`, `tasks.py`
- Create: `apps/api/app/workers/email_tasks.py`
- Modify: `apps/api/app/main.py`, `apps/api/app/workers/worker.py`
- Test: `apps/api/app/tests/test_gmail_sync.py`

**Interfaces:**
- Produces: `POST /api/v1/integrations/gmail/connect`, `POST /api/v1/integrations/gmail/sync`, `POST /api/v1/integrations/gmail/disconnect`, `sync_gmail` ARQ task.

- [ ] **Step 1: Write failing tests** for incremental `history_id` sync, `gmail_message_id` deduplication (no duplicate `email_records`), not storing full email body by default, handling revoked token (`IntegrationStatus.REAUTH_REQUIRED`), and clearing tokens on `/disconnect`.
- [ ] **Step 2:** Implement Gmail OAuth (separate read-only scope), `email_sync_state` tracking, and `sync_gmail` worker task.
- [ ] **Step 3:** Run `uv run pytest app/tests/test_gmail_sync.py -v` (expected PASS).
- [ ] **Step 4:** Commit: `feat(gmail): implement Gmail OAuth, incremental History API sync, and deduplication`.

### Task 6.2: Email parser, classifier, application matcher, and confidence routing
**Files:**
- Create: `apps/api/app/modules/integrations/gmail/parser.py`, `classifier.py`
- Create: `apps/api/app/modules/matching/email_matcher.py`
- Test: `apps/api/app/tests/test_email_processing.py`

**Interfaces:**
- Produces: `parse_gmail_message(...) -> ParsedEmail`, `classify_email(parsed: ParsedEmail) -> EmailClassification`, `match_email_to_application(db, user_id, parsed: ParsedEmail) -> EmailMatchResult`.

- [ ] **Step 1: Write failing tests** for deterministic classification of all 8 email types (Spec 9.3), matching order (1. job URL/ATS ID -> 2. company domain + normalized title -> 3. company name + title -> 4. thread history -> 5. other details), rejecting company-name-only auto-match, high-confidence auto-event + status update + Sheets outbox enqueue, and uncertain match routing to `needs_review`.
- [ ] **Step 2:** Implement `parser.py`, `classifier.py` (deterministic rules first, optional LLM structured fallback interface), and `email_matcher.py`.
- [ ] **Step 3:** Run `uv run pytest app/tests/test_email_processing.py -v` (expected PASS).
- [ ] **Step 4:** Commit: `feat(gmail): add email parser, classifier, and confidence-gated matcher`.

### Task 6.3: Email Review API, Pub/Sub webhook, watch renewal, and Email Review UI
**Files:**
- Create: `apps/api/app/modules/integrations/gmail/review_router.py` (`GET /emails/review`, `POST /emails/{id}/match`, `POST /emails/{id}/ignore`, Pub/Sub push webhook)
- Modify: `apps/api/app/workers/worker.py` (add `renew_gmail_watch` cron)
- Create: `apps/web/src/features/email-review/EmailReviewPage.tsx`
- Modify: `apps/web/src/app/router.tsx`
- Test: `apps/api/app/tests/test_email_review_api.py`

- [ ] **Step 1: Write failing tests** for `GET /emails/review` (user-scoped), `POST /emails/{id}/match` (links email, creates event, updates status), `POST /emails/{id}/ignore`, cross-user `404`, and webhook enqueuing `sync_gmail` without inline processing.
- [ ] **Step 2:** Implement `review_router.py` and `renew_gmail_watch` task; verify backend tests pass.
- [ ] **Step 3:** Build `EmailReviewPage.tsx` (list unmatched/ambiguous emails, view extracted details, link to application, confirm status change, ignore) and verify `pnpm build` passes.
- [ ] **Step 4:** Commit: `feat(gmail): add email review queue API, webhook, watch renewal, and UI`.

---

## Phase 7 — Analytics and Automation

**Goal:** Expand dashboard visibility with trend/source analytics, automated follow-up reminder processing, and an optional Kanban view.

### Task 7.1: Trend and source-performance analytics endpoints + Overview charts
**Files:**
- Modify: `apps/api/app/modules/analytics/service.py`, `apps/api/app/modules/analytics/router.py`
- Modify: `apps/web/src/features/dashboard/OverviewPage.tsx`
- Test: `apps/api/app/tests/test_analytics_trends.py`

- [ ] **Step 1: Write failing tests** for `GET /api/v1/analytics/application-trends` (grouped by day/week/month) and `GET /api/v1/analytics/source-performance` (user-scoped).
- [ ] **Step 2:** Implement endpoints and add trend chart + source performance breakdown to `OverviewPage.tsx`.
- [ ] **Step 3:** Run `uv run pytest app/tests/test_analytics_trends.py -v` and `pnpm build`; verify PASS.
- [ ] **Step 4:** Commit: `feat(analytics): add application trends and source performance metrics`.

### Task 7.2: Reminder worker and optional Kanban view
**Files:**
- Create: `apps/api/app/workers/reminder_tasks.py`
- Modify: `apps/api/app/workers/worker.py`
- Create: `apps/web/src/features/applications/ApplicationsKanban.tsx`
- Modify: `apps/web/src/features/applications/ApplicationsPage.tsx`
- Test: `apps/api/app/tests/test_reminders_worker.py`

- [ ] **Step 1: Write failing test** for `process_reminders` finding due uncompleted reminders (`remind_at <= now()`, `completed_at IS NULL`).
- [ ] **Step 2:** Implement `reminder_tasks.py` and register in ARQ worker.
- [ ] **Step 3:** Add table/Kanban view toggle to `ApplicationsPage.tsx` keeping table as default.
- [ ] **Step 4:** Run `uv run pytest app/tests/test_reminders_worker.py -v` and `pnpm build`; verify PASS.
- [ ] **Step 5:** Commit: `feat(automation): add reminder worker and optional Kanban view`.

---

## Phase 8 — Production Readiness

**Goal:** Harden security, data lifecycle (export/delete), rate limiting, and PaaS deployment configuration (e.g., Render).

### Task 8.1: Data export, account deletion, and retention cleanup
**Files:**
- Create: `apps/api/app/modules/users/router.py`, `apps/api/app/modules/users/service.py`
- Modify: `apps/api/app/main.py`, `apps/web/src/features/settings/SettingsPage.tsx`
- Test: `apps/api/app/tests/test_account_lifecycle.py`

- [ ] **Step 1: Write failing tests** for `GET /api/v1/users/me/export` (exports user's companies, jobs, applications, events, reminders as JSON without encrypted tokens) and `DELETE /api/v1/users/me` (cascades/deletes user data and revokes/removes integration credentials).
- [ ] **Step 2:** Implement backend export/delete endpoints and wire buttons + confirmation dialog in `SettingsPage.tsx`.
- [ ] **Step 3:** Run `uv run pytest app/tests/test_account_lifecycle.py -v` (expected PASS).
- [ ] **Step 4:** Commit: `feat(users): add account data export and deletion`.

### Task 8.2: Rate limiting, CSRF protection, SSRF guard, and deployment docs
**Files:**
- Create: `apps/api/app/core/rate_limit.py`, `apps/api/app/core/ssrf.py`
- Create: `docs/architecture.md`, `docs/database.md`, `docs/api-contracts.md`, `docs/integrations.md`, `docs/development.md`
- Test: `apps/api/app/tests/test_security_hardening.py`

- [ ] **Step 1: Write failing tests** for rate limiting (`429`), CSRF token check on cookie-authenticated mutations, and SSRF guard blocking private/loopback/link-local IPs and non-HTTP(S) schemes.
- [ ] **Step 2:** Implement `rate_limit.py`, CSRF middleware/dependency, `ssrf.py`, and `docs/*.md` (including PaaS/Render start commands for API, ARQ worker, and web static build).
- [ ] **Step 3:** Run full backend test suite (`uv run pytest`), `ruff check`, `apps/web` (`pnpm lint && pnpm build`), and `apps/extension` (`pnpm test && pnpm build`); verify all pass.
- [ ] **Step 4:** Commit: `chore(prod): add security hardening and deployment docs`.
