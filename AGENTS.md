# AGENTS.md — ApplyTrack Engineering Guide

This file governs all AI agents and contributors working in the ApplyTrack repository.

## 1. Mandatory Workflow

Every feature, bugfix, or phase MUST follow this exact sequence:

1. **Plan** — Define the exact files, interfaces, constraints, and acceptance checks before writing code.
2. **Implementation** — Write clean, modular, decoupled code following the module boundaries below.
3. **Review / Analyze (Debug)** — Inspect the diff and connected code for coupling, edge cases, security/ownership gaps, and potential runtime failures; debug root causes rather than patching symptoms.
4. **Tests** — Write and run unit, integration, and multi-user isolation tests covering happy paths and failure modes.
5. **Proof-Based Verification** — Run the relevant test suites, linters, and builds *after* the final edit and report only directly observed command results. Never claim work is done without fresh verification output.
6. **Github** - Commit the changes with proper Github commit conventions. eg., feat(), fix(), refactor() and other.
---

## 2. Architecture & Modularity Rules

ApplyTrack is a **modular monolith** with strict separation of concerns:

- **Backend (`apps/api/app/`):**
  - `core/` — Config, async DB engine/session, security/JWT, encryption, dependencies, structured logging, rate limiting, SSRF guard.
  - `shared/` — Cross-cutting enums, exception handlers, pagination, shared response schemas.
  - `modules/<feature>/` — Feature-oriented modules (`auth`, `users`, `companies`, `jobs`, `applications`, `events`, `reminders`, `matching`, `analytics`, `integrations/gmail`, `integrations/google_sheets`, `extraction`).
    - `router.py`: HTTP routing, request/response serialization, FastAPI dependencies only. **Zero business logic.**
    - `schemas.py`: Pydantic v2 input/output contracts.
    - `models.py`: SQLAlchemy 2.0 async ORM models.
    - `service.py`: Domain logic, validation, and database transaction boundaries.
    - `repository.py`: Optional query abstraction only when queries become complex.
  - `workers/` — ARQ background tasks (`worker.py`, `outbox_tasks.py`, `sheets_tasks.py`, `email_tasks.py`, `reminder_tasks.py`).s
- **Frontend (`apps/web/src/`):**
  - `app/` — App shell, providers, router.
  - `components/` — Layout (`Sidebar`, `Header`, `PageContainer`) and reusable `ui/` primitives.
  - `features/<feature>/` — Self-contained feature pages, hooks, and feature-local API clients.
  - `lib/` — Shared API fetch client, auth helpers, query client, utilities.
- **Extension (`apps/extension/src/`):**
  - `background/`, `content/extractors/`, `popup/`, `lib/` — Capture-only interface communicating exclusively with `/api/v1`.

### Decoupling Rules
1. Never put business logic inside FastAPI route handlers.
2. Never let integrations (Gmail, Google Sheets, Chrome extension) mutate application state directly—always call domain services.
3. Never let the Chrome extension talk directly to PostgreSQL or Redis.
4. Keep `packages/shared-types` limited to genuinely shared contracts; do not couple backend Pydantic models to frontend Zod schemas at runtime.
5. Avoid over-abstraction (no unnecessary repository classes for simple CRUD).

---

## 3. Non-Negotiable Constraints

- **UI components:** Use **only** `shadcn/ui` and `EasyUI` components across the frontend. Do **not** build new custom UI components unless there is an extreme need where neither library can satisfy the requirement even through composition or configuration.
- **Multi-user isolation:** Every query on user-owned data MUST filter by `user_id` derived from the authenticated principal. Never trust a `user_id` from a request payload.
- **Append-only history:** `application_events` is append-only. Never mutate or delete historical events; record compensating events instead.
- **Transactional outbox:** Write `sync_outbox` rows in the same PostgreSQL transaction as application state changes. Never rely solely on Redis as the durable record of pending work.
- **Data integrity:** Use UUID primary keys and UTC `TIMESTAMPTZ` timestamps. Enforce one active application per `(user_id, job_id)` in MVP. Missing extracted fields must remain `null`, never fabricated.
- **Safe matching:** Do not auto-merge low-confidence job matches or auto-attach ambiguous emails; route uncertain emails to `needs_review`.
- **OAuth & secrets:** Keep Google login scopes separate from Gmail/Sheets integration scopes. Encrypt OAuth tokens at rest. Never log tokens or expose integration credentials to the frontend.
- **API conventions:** Base path `/api/v1`. Consistent error envelope:
  ```json
  { "error": { "code": "ERROR_CODE", "message": "Human readable message", "details": null } }
  ```
- **Local environment:** No local Docker, Nginx, or Kubernetes. Connect directly to PostgreSQL (`DATABASE_URL`) and Redis (`REDIS_URL`) configured in `.env`.
