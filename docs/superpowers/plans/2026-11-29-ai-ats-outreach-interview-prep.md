# AI Enhancements: ATS Match, Recruiter Outreach, and Interview Prep Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement 3 high-value AI features:
1. **ATS Match & Gap Analyzer**: Evaluates candidate resume vs. active job posting, outputs score %, matched skills, and missing requirements in the extension.
2. **1-Click Recruiter Outreach Generator**: Generates LinkedIn connection request notes (< 300 chars) and recruiter InMails in the extension.
3. **AI Interview Prep Cheat Sheet**: On the Web Dashboard Application Detail page, generates tailored technical questions, behavioral prep, and reverse questions based on the job description.

**Architecture:**
- **Extension (`apps/extension`)**: Reuses the OpenAI-compatible client (`apps/extension/src/lib/openai.ts`) and resume extractor to run ATS gap analysis and generate outreach messages directly from the active tab.
- **Web App (`apps/web`)**: Client-side OpenAI-compatible helper (`apps/web/src/lib/openai.ts`) using browser `localStorage` for privacy, integrated into an "AI Interview Prep" card on `ApplicationDetailPage.tsx`.

**Tech Stack:** TypeScript, React, Tailwind CSS, shadcn/ui, Vitest, Vite.

## Global Constraints
- Strictly follow [AGENTS.md](../../../AGENTS.md) rules and workflow.
- In `apps/web`, use only `shadcn/ui` components.
- Sensitive API keys remain purely local in client storage (`chrome.storage.local` in extension, `localStorage` in web app).
- All new logic covered by unit tests.

---

### Task 1: ATS Match & Gap Analysis Engine & Extension Tab
**Files:**
- Create: `apps/extension/src/lib/ats-analyzer.ts`
- Create: `apps/extension/src/popup/components/AtsMatchTab.tsx`
- Modify: `apps/extension/src/popup/App.tsx`
- Modify: `apps/extension/src/popup/popup.css`
- Test: `apps/extension/src/__tests__/ats-analyzer.test.ts`

- [ ] **Step 1: Write failing test** in `apps/extension/src/__tests__/ats-analyzer.test.ts` testing keyword matching, gap extraction, and match percentage calculations.
- [ ] **Step 2:** Implement `apps/extension/src/lib/ats-analyzer.ts` with keyword extraction and prompt generation.
- [ ] **Step 3:** Implement `AtsMatchTab.tsx` in popup with match score circle/badge, matched vs missing skills, and quick recommendation list.
- [ ] **Step 4:** Add "ATS Match" tab to `App.tsx` and styling in `popup.css`.
- [ ] **Step 5:** Run Vitest and verify PASS.
- [ ] **Step 6:** Commit: `feat(extension): add ATS match and keyword gap analyzer`.

---

### Task 2: 1-Click Recruiter Outreach & InMail Generator
**Files:**
- Create: `apps/extension/src/lib/outreach-generator.ts`
- Create: `apps/extension/src/popup/components/OutreachTab.tsx`
- Modify: `apps/extension/src/popup/App.tsx`
- Test: `apps/extension/src/__tests__/outreach-generator.test.ts`

- [ ] **Step 1: Write failing test** in `apps/extension/src/__tests__/outreach-generator.test.ts` testing connection note length limit (< 300 chars) and InMail format.
- [ ] **Step 2:** Implement `apps/extension/src/lib/outreach-generator.ts` with system prompts and formatting.
- [ ] **Step 3:** Implement `OutreachTab.tsx` in popup with 1-click generate, character count badge, and copy-to-clipboard buttons.
- [ ] **Step 4:** Add "Outreach" tab to `App.tsx`.
- [ ] **Step 5:** Run Vitest and verify PASS.
- [ ] **Step 6:** Commit: `feat(extension): add 1-click recruiter outreach and InMail generator`.

---

### Task 3: AI Interview Prep Cheat Sheet in Web Dashboard
**Files:**
- Create: `apps/web/src/lib/ai-client.ts`
- Create: `apps/web/src/features/applications/InterviewPrepCard.tsx`
- Modify: `apps/web/src/features/applications/ApplicationDetailPage.tsx`
- Test: `apps/web/src/__tests__/ai-client.test.ts` (or extension vitest)

- [ ] **Step 1:** Implement `apps/web/src/lib/ai-client.ts` to manage web-local LLM configuration and call `/chat/completions`.
- [ ] **Step 2:** Implement `InterviewPrepCard.tsx` in `apps/web` with prompt builder for top 5 role questions, behavioral questions, talking points, and reverse questions.
- [ ] **Step 3:** Integrate `InterviewPrepCard` into `ApplicationDetailPage.tsx`.
- [ ] **Step 4:** Verify `apps/web` build and linting.
- [ ] **Step 5:** Commit: `feat(web): add AI interview prep cheat sheet to application details`.

---

### Task 4: Complete Verification and Build Checks
**Files:**
- Run complete test suites across `apps/extension` and `apps/web`.
- [ ] **Step 1:** Run `vitest run` on `apps/extension`.
- [ ] **Step 2:** Run `vite build` on `apps/extension`.
- [ ] **Step 3:** Run `vite build` on `apps/web`.
- [ ] **Step 4:** Commit: `chore: verify builds and test suites for AI features`.
