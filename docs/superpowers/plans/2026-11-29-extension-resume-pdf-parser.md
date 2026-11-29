# Extension Resume PDF Parser Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement a PDF resume parser inside the ApplyTrack Chrome Extension that extracts candidate profile details from an uploaded PDF and auto-populates the candidate profile and form inputs.

**Architecture:**
- Uses `pdfjs-dist` to parse PDF files locally in the extension without sending files to any third-party storage.
- A heuristic + regex parser extracts contact details, links, education, titles, and resume body.
- If an OpenAI-compatible LLM is configured, an optional intelligent structured extraction passes the text through `/chat/completions` to extract rich details.
- Stores the parsed profile and the resume file (as Base64/Blob) in `chrome.storage.local`.
- When auto-filling on a job application page, deterministic fields, AI subjective fields, and file upload inputs (`input[type="file"]` for resumes) are filled.

**Tech Stack:** TypeScript, React, `pdfjs-dist`, Vitest, Vite, Manifest V3.

## Global Constraints
- Runs entirely in the extension; 100% private to the user's browser.
- Respect [AGENTS.md](../../../AGENTS.md) Decoupling Rule 3 (no direct DB/Redis calls from extension).
- Full Vitest test coverage for parsing and extraction logic.

---

### Task 1: Resume Text Parser & Field Extractor
**Files:**
- Create: `apps/extension/src/lib/pdf-parser.ts`
- Create: `apps/extension/src/lib/resume-extractor.ts`
- Test: `apps/extension/src/__tests__/resume-extractor.test.ts`

- [ ] **Step 1: Write failing test** in `apps/extension/src/__tests__/resume-extractor.test.ts` testing extraction of name, email, phone, LinkedIn, GitHub, portfolio, experience, and clean resume text.
- [ ] **Step 2:** Implement `apps/extension/src/lib/resume-extractor.ts` with regex and heuristic field matchers.
- [ ] **Step 3:** Implement `apps/extension/src/lib/pdf-parser.ts` integrating `pdfjs-dist` to extract text from `ArrayBuffer`.
- [ ] **Step 4:** Run Vitest and verify PASS.
- [ ] **Step 5:** Commit: `feat(extension): add resume PDF parser and field extractor`.

---

### Task 2: Resume Upload UI & Auto-Population in Popup
**Files:**
- Modify: `apps/extension/src/popup/components/ProfileSettingsTab.tsx`
- Modify: `apps/extension/src/popup/popup.css`
- Modify: `apps/extension/src/lib/storage.ts`

- [ ] **Step 1:** Update `apps/extension/src/lib/storage.ts` to store cached resume file metadata and base64 data.
- [ ] **Step 2:** Add drag-and-drop / click-to-upload PDF file picker in `ProfileSettingsTab.tsx`.
- [ ] **Step 3:** Auto-fill the form fields immediately upon PDF upload, showing real-time feedback of extracted fields.
- [ ] **Step 4:** Update `popup.css` with styling for file dropzone and progress state.
- [ ] **Step 5:** Commit: `feat(extension): add resume upload dropzone and auto-fill in popup`.

---

### Task 3: Content Script Resume File Auto-Upload
**Files:**
- Modify: `apps/extension/src/content/autofill.ts`
- Test: `apps/extension/src/__tests__/autofill-file.test.ts`

- [ ] **Step 1: Write failing test** verifying detection and attachment of resume file onto `input[type="file"]`.
- [ ] **Step 2:** Update `autofill.ts` to detect resume file inputs (`type="file"`, `accept=".pdf"`, name/label "resume" or "cv") and attach file using `DataTransfer`.
- [ ] **Step 3:** Run Vitest and verify PASS.
- [ ] **Step 4:** Commit: `feat(extension): attach resume file to application file inputs`.

---

### Task 4: Full Verification and Build Checks
**Files:**
- Run Vitest, tsc, and build on `apps/extension` and `apps/web`.
- [ ] **Step 1:** Run `vitest run` on `apps/extension`.
- [ ] **Step 2:** Run `tsc -b` on `apps/extension`.
- [ ] **Step 3:** Run `vite build` on `apps/extension` and `apps/web`.
- [ ] **Step 4:** Commit: `chore(extension): verify full suite and build artifacts`.
