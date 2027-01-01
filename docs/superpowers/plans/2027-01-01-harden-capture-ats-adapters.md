# Harden Job Capture, Platform/ATS Adapters & ATS Match Plan

**Goal:** Expand ApplyTrack's Chrome Extension job capture to support Y Combinator (`workatastartup.com` / `ycombinator.com/jobs`), Ashby (`jobs.ashbyhq.com`), Workday (`myworkdayjobs.com`), SmartRecruiters (`jobs.smartrecruiters.com`), and Rippling (`ats.rippling.com`) alongside improved Lever/LinkedIn/Wellfound extraction, and harden the ATS Match analyzer with synonym normalization, broader skill taxonomy, and AI fallback transparency.

## Scope & Files
1. **`apps/extension/src/lib/normalizer.ts`**
   - Expand `detectSourcePlatform(url)` to detect:
     - `ycombinator` (`workatastartup.com`, `ycombinator.com`)
     - `ashby` (`ashbyhq.com`)
     - `smartrecruiters` (`smartrecruiters.com`)
     - `rippling` (`rippling.com`)
     - `bamboohr` (`bamboohr.com`)
     - `icims` (`icims.com`)
     - Existing: `greenhouse`, `lever`, `workday`, `linkedin`, `indeed`, `wellfound`, `naukri`.
2. **`apps/extension/src/content/extractors/platform-adapters/index.ts`**
   - Refactor into clean per-platform adapter functions/map (`ADAPTERS`) using shared `firstText` helper (no duplicated selector boilerplate):
     - `greenhouse` (existing)
     - `lever` (add `companyName` from document title / logo and `description` from `.section-wrapper` / `.content`)
     - `ycombinator` (`workatastartup.com` / `ycombinator.com/jobs`: title, company name, location, description)
     - `ashby` (`[class*="ashby-job-posting"]`, `h1`, location, description, company from title/logo)
     - `workday` (`[data-automation-id="jobPostingHeader"]`, `[data-automation-id="locations"]`, `[data-automation-id="jobPostingDescription"]`)
     - `smartrecruiters` (`h1.job-title`, `.company-name`, `[data-test="job-location"]`, `[data-test="job-description"]`)
     - `rippling` (`h1`, location/description selectors)
     - `wellfound` & `linkedin` (targeted selectors for title/company/location/description)
3. **`apps/extension/src/lib/ats-analyzer.ts` & `apps/extension/src/popup/components/AtsMatchTab.tsx`**
   - Add `SKILL_SYNONYMS` normalization map (e.g. `k8s` → `kubernetes`, `postgres` → `postgresql`, `js` → `javascript`, `ts` → `typescript`, `golang` → `go`, `react.js`/`reactjs` → `react`, `node.js`/`node` → `nodejs`, `next.js` → `nextjs`, `c#`/`csharp` → `c#`, `amazon web services` → `aws`, `google cloud` → `gcp`, `cicd` → `ci/cd`).
   - Expand `COMMON_SKILLS` with modern AI/ML, cloud, and backend terms (`llm`, `rag`, `pytorch`, `tensorflow`, `langchain`, `openai`, `prometheus`, `grafana`, `datadog`, `snowflake`, `spark`, `dbt`, `rust`, `nextjs`, `prisma`, `drizzle`, `supabase`).
   - Add `source: "ai" | "heuristic"` to `AtsMatchResult` so `AtsMatchTab.tsx` displays whether the score came from **AI Analysis** or **Local Heuristic** (e.g., if LLM wasn't configured or returned invalid JSON).
4. **Tests (`apps/extension/src/__tests__/`)**
   - `extractor.test.ts`: Add tests for `ycombinator` (`workatastartup.com`), `ashby`, `workday`, `smartrecruiters`, and `lever`.
   - `ats-analyzer.test.ts`: Add tests for synonym normalization (`k8s` matching `kubernetes`, `postgres` matching `postgresql`, `golang` matching `go`) and `source` field (`"heuristic"`).

## Definition of Done
- [ ] `detectSourcePlatform` recognizes all new platforms (`ycombinator`, `ashby`, `smartrecruiters`, `rippling`, `bamboohr`, `icims`).
- [ ] `extractFromPlatformAdapter` cleanly extracts `title`, `companyName`, `location`, and `description` for `ycombinator`, `ashby`, `workday`, `smartrecruiters`, and `lever` without fabricating missing fields.
- [ ] `ats-analyzer.ts` normalizes common skill synonyms before matching and reports `source: "ai" | "heuristic"` in `AtsMatchResult`.
- [ ] `AtsMatchTab.tsx` renders the `AI` vs `Heuristic` badge.
- [ ] `./apps/extension/node_modules/.bin/vitest run --dir apps/extension/src` passes with 0 failures.
- [ ] `./apps/extension/node_modules/.bin/tsc -b apps/extension/tsconfig.json` passes with 0 errors.
- [ ] `cd apps/extension && ./node_modules/.bin/vite build` succeeds and `apps/web/public/downloads/applytrack-extension.zip` is updated.
- [ ] Independent reviewer subagent reviews the final `git diff` with no unresolved Critical/High issues.
- [ ] Committed and pushed to `origin/main`.
