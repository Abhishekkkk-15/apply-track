# Google Docs AI Tailoring Integration Implementation Plan

**Goal:** Allow users to connect Google Docs in ApplyTrack, configure an existing Google Doc as their base resume/cover letter template, have AI suggest formatting-preserving targeted edits tailored to a specific job, review the diff, and clone/apply those edits into a new Google Doc with a direct clickable link.

**Architecture:**
- **Backend (`apps/api/app/modules/integrations/google_docs/`)**: Mirrors `google_sheets/` module boundaries (`client.py`, `schemas.py`, `service.py`, `router.py`). Reuses `Integration` model (`provider="google_docs"`), `encrypt_token`, and `ensure_fresh_access_token`. Uses Google Drive v3 `files.copy` and Google Docs v1 `documents.get` + `documents.batchUpdate` (`replaceAllText`) so all original Google Doc styling is preserved.
- **Web (`apps/web`)**: Reuses `ai-client.ts` (client-side OpenAI-compatible LLM) to generate `{ find, replace, reason }` diff edits from the base Google Doc text + job description. Adds a Google Docs integration card + config modal in `IntegrationsPage.tsx`, and `TailorGoogleDocCard.tsx` on `ApplicationDetailPage.tsx` using only `shadcn/ui` primitives.

## Global Constraints
- Follow `AGENTS.md`: routers have zero business logic; multi-user isolation via `current_user.id`; OAuth tokens encrypted at rest and never sent to frontend; `application_events` append-only.
- Frontend uses only `shadcn/ui` components.
- Unit/integration tests cover OAuth connect/callback, ID parsing, clone + batchUpdate, multi-user isolation on `application_id`, and disconnect.

## Tasks
1. **Backend Google Docs integration module**: `enums.py`, `config.py`, `.env.example`, `integrations/router.py`, `main.py`, `google_docs/{client,schemas,service,router}.py`, and `test_docs_integration.py`.
2. **Web Integrations UI**: `integrations/api.ts`, `DocsConfigModal.tsx`, `IntegrationsPage.tsx`.
3. **Web AI Tailor Google Doc card**: `lib/ai-client.ts`, `applications/TailorGoogleDocCard.tsx`, `ApplicationDetailPage.tsx`.
4. **Verification**: Run backend `py_compile` / `pytest` (if available) and `apps/web` `tsc -b` + `vite build`, then commit.
