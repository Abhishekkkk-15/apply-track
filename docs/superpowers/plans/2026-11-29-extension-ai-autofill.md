# Chrome Extension AI Form Auto-Fill Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a privacy-first AI form auto-fill feature inside the ApplyTrack Chrome Extension that populates job application forms using the user's resume/profile for standard fields and calls an OpenAI-compatible endpoint for custom open-ended questions.

**Architecture:** Stored locally in `chrome.storage.local` within `apps/extension`. The background service worker acts as a secure proxy to fetch models and execute LLM chat completions to avoid CORS. The content script scans active page inputs, matches deterministic profile fields, asks the background worker for AI-generated answers on subjective prompts, and dispatches native DOM events with visual highlight styling.

**Tech Stack:** TypeScript, React, Vite, Chrome Manifest V3, OpenAI-compatible API (`/v1/models`, `/v1/chat/completions`), Vitest.

**Spec:** Local privacy-first extension storage (Option 1:A), Direct Fill with input highlighting (Option 2:A), following [AGENTS.md](../../../AGENTS.md).

## Global Constraints
- Chrome extension communicates only with `chrome.storage.local` and user-configured OpenAI-compatible endpoint.
- Never talk directly to PostgreSQL or Redis from extension (per [AGENTS.md](../../../AGENTS.md) Decoupling Rule 3).
- Preserve existing job capture functionality without regressions.
- All non-trivial new logic covered by unit tests.
- Visuals must adhere to the extension's Stitch minimalist aesthetic.

---

### Task 1: AI Types and Local Storage Manager
**Files:**
- Create: `apps/extension/src/types/ai.ts`
- Create: `apps/extension/src/lib/storage.ts`
- Test: `apps/extension/src/__tests__/storage.test.ts`

- [ ] **Step 1: Write failing test** in `apps/extension/src/__tests__/storage.test.ts` verifying default config retrieval, saving/loading `LLMConfig`, and `UserProfile`.
- [ ] **Step 2:** Implement `apps/extension/src/types/ai.ts` defining `LLMConfig`, `UserProfile`, and `AutofillResult`.
- [ ] **Step 3:** Implement `apps/extension/src/lib/storage.ts` wrapping `chrome.storage.local`.
- [ ] **Step 4:** Run `pnpm run test` in `apps/extension` and verify PASS.
- [ ] **Step 5:** Commit: `feat(extension): add AI types and chrome storage manager`.

---

### Task 2: OpenAI-Compatible Client & Background Worker Proxy
**Files:**
- Create: `apps/extension/src/lib/openai.ts`
- Modify: `apps/extension/src/background/service-worker.ts`
- Test: `apps/extension/src/__tests__/openai.test.ts`

- [ ] **Step 1: Write failing test** in `apps/extension/src/__tests__/openai.test.ts` testing `fetchAvailableModels` parser and `buildCompletionPrompt` / response extractor.
- [ ] **Step 2:** Implement `apps/extension/src/lib/openai.ts` handling `GET /models` and `POST /chat/completions`.
- [ ] **Step 3:** Update `apps/extension/src/background/service-worker.ts` with handlers for `FETCH_MODELS` and `GENERATE_AI_ANSWER`.
- [ ] **Step 4:** Run `pnpm run test` in `apps/extension` and verify PASS.
- [ ] **Step 5:** Commit: `feat(extension): implement OpenAI-compatible client and background proxy`.

---

### Task 3: Content Script Form Scanner & Auto-Filler
**Files:**
- Create: `apps/extension/src/content/autofill.ts`
- Modify: `apps/extension/src/content/index.ts`
- Test: `apps/extension/src/__tests__/autofill.test.ts`

- [ ] **Step 1: Write failing test** in `apps/extension/src/__tests__/autofill.test.ts` testing field classification (deterministic vs subjective) and DOM value dispatching.
- [ ] **Step 2:** Implement `apps/extension/src/content/autofill.ts` to scan inputs, match profile fields, detect open-ended prompts, dispatch React-compatible events (`input`, `change`, `blur`), and add highlight styling.
- [ ] **Step 3:** Wire `AUTOFILL_FORM` listener in `apps/extension/src/content/index.ts`.
- [ ] **Step 4:** Run `pnpm run test` in `apps/extension` and verify PASS.
- [ ] **Step 5:** Commit: `feat(extension): implement DOM form scanner and autofiller`.

---

### Task 4: Popup Multi-Tab UI & Settings Form
**Files:**
- Modify: `apps/extension/src/popup/App.tsx`
- Create: `apps/extension/src/popup/components/AutofillTab.tsx`
- Create: `apps/extension/src/popup/components/ProfileSettingsTab.tsx`
- Modify: `apps/extension/src/popup/popup.css`

- [ ] **Step 1:** Create `ProfileSettingsTab.tsx` with endpoint URL, API key, Fetch Models button, model select dropdown, and User Profile / Resume / Custom info text areas.
- [ ] **Step 2:** Create `AutofillTab.tsx` with "Auto-fill Form" action button, loading state indicator, filled fields summary, and quick status badges.
- [ ] **Step 3:** Update `App.tsx` with top navigation bar switching between **Capture**, **Auto-Fill**, and **AI & Profile Settings**.
- [ ] **Step 4:** Update `popup.css` with styling for tabs, buttons, form controls, and indicators matching Stitch aesthetic.
- [ ] **Step 5:** Run `pnpm run build` and `pnpm run test` in `apps/extension` and verify 0 errors.
- [ ] **Step 6:** Commit: `feat(extension): add multi-tab popup UI with AI autofill and profile settings`.

---

### Task 5: End-to-End Verification & Documentation
**Files:**
- Run complete test suites and verify builds across `apps/extension` and `apps/web`.

- [ ] **Step 1:** Run Vitest in `apps/extension`.
- [ ] **Step 2:** Run `pnpm run build` in `apps/extension`.
- [ ] **Step 3:** Run `pnpm run build` in `apps/web`.
- [ ] **Step 4:** Commit: `chore(extension): verify full suite and extension builds`.
