# ApplyTrack Web UI — Modern Colorful SaaS Aesthetic & Motion Plan

> **For agentic workers:** Visual-only redesign of `apps/web`. Preserve all existing API hooks, routes, event handlers, form submissions, and `shadcn/ui` component contracts per `AGENTS.md` and `anti-slop-ui`.

**Goal:** Elevate `apps/web` from a monochrome neutral dashboard into a cohesive, colorful, animated modern SaaS product experience in both light and dark modes—without changing any application behavior.

**Visual Direction:**
- **Palette (Beyond Black & White):** Deep Indigo (`primary`) paired with Teal/Cyan (`secondary/chart-2`) and semantic status accents (Emerald for Offer/Connected, Violet for Interview, Amber for Assessment, Sky for Applied, Rose for Rejected), resting on softly tinted slate-indigo surfaces (`oklch` light & dark).
- **Motion & Micro-Interactions:** `motion/react` (`MotionConfig reducedMotion="user"`) + `tw-animate-css` for crisp, restrained transitions (page fade-slide, staggered KPI cards, animated trend bars, interactive card hover lift, smooth Table/Kanban switch).
- **Component Constraint:** Strictly `shadcn/ui` primitives (`Button`, `Card`, `Badge`, `Input`, `Select`, `Table`, `Dialog`, `Skeleton`, `Spinner`) composed with Tailwind v4 semantic tokens.

---

## Phase 1 — Design Tokens, Typography & Motion Foundation

**Files:**
- Modify: `apps/web/package.json` (add `motion` for declarative React animations)
- Modify: `apps/web/src/styles/index.css` (rich indigo/cyan light & dark OKLCH tokens, custom subtle utility classes for SaaS glass/surface accents)
- Modify: `apps/web/src/app/providers.tsx` (wrap app in `<MotionConfig reducedMotion="user">`)
- Create: `apps/web/src/components/shared/MotionPrimitives.tsx` (`FadeIn`, `StaggerGrid`, `StaggerItem` thin wrappers)

**Steps:**
- [ ] Install `motion` in `apps/web` (`pnpm --filter @applytrack/web add motion`).
- [ ] Update `:root` and `.dark` CSS variables in `styles/index.css` with indigo primary, cyan/teal secondary, tinted backgrounds/sidebars, and semantic chart tokens (`--chart-1` through `--chart-5`).
- [ ] Wrap `AppProviders` in `<MotionConfig reducedMotion="user">`.
- [ ] Create `MotionPrimitives.tsx` with restrained, GPU-friendly `opacity` + `y` transitions (`duration: 0.22`, `ease: [0.22, 1, 0.36, 1]`).

---

## Phase 2 — App Shell, Navigation & Login Experience

**Files:**
- Modify: `apps/web/src/components/layout/Sidebar.tsx`
- Modify: `apps/web/src/components/layout/Header.tsx`
- Modify: `apps/web/src/components/layout/PageContainer.tsx`
- Modify: `apps/web/src/features/auth/LoginPage.tsx`

**Steps:**
- [ ] **Sidebar:** Gradient-accented brand emblem (`indigo -> cyan`), active nav pill with left accent bar and subtle tinted background, plus a clean bottom workspace/user summary card.
- [ ] **Header:** Translucent frosted-glass sticky bar (`backdrop-blur-md`), animated `ThemeToggle` icon swap, and subtle user pill.
- [ ] **PageContainer:** Smooth `FadeIn` transition on main content mount.
- [ ] **LoginPage:** Subtle radial indigo/cyan ambient backdrop, elevated glass-bordered card, feature highlights strip (Capture · Track · Sync), and animated Google CTA button.

---

## Phase 3 — Overview Dashboard & Pipeline Visualization

**Files:**
- Modify: `apps/web/src/features/dashboard/OverviewPage.tsx`

**Steps:**
- [ ] **Welcome Hero Strip:** Contextual greeting with user's first name, subtle indigo-to-cyan accent border, and primary **Quick Add Job** CTA.
- [ ] **Color-Coded KPI Cards:** Staggered `StaggerGrid` where each of the 6 metric cards has its own tinted icon badge (`indigo`, `cyan`, `violet`, `emerald`, `rose`, `amber`) and hover lift.
- [ ] **Pipeline Progress Bar:** Visual multi-segment bar showing stage distribution (`Active`, `Interviews`, `Offers`, `Rejections`) with animated widths.
- [ ] **Animated Charts & Feeds:** Gradient-filled weekly trend bars (`from-primary to-chart-2`) animating from `width: 0`, and polished activity/reminder timeline items with colored status dots.

---

## Phase 4 — Applications, Kanban, Saved Jobs & Integrations Polish

**Files:**
- Modify: `apps/web/src/features/applications/StatusBadge.tsx`
- Modify: `apps/web/src/features/applications/ApplicationsPage.tsx`
- Modify: `apps/web/src/features/applications/ApplicationsKanban.tsx`
- Modify: `apps/web/src/features/applications/ApplicationDetailPage.tsx`
- Modify: `apps/web/src/features/jobs/SavedJobsPage.tsx`
- Modify: `apps/web/src/features/companies/CompaniesPage.tsx`
- Modify: `apps/web/src/features/integrations/IntegrationsPage.tsx`
- Modify: `apps/web/src/features/email-review/EmailReviewPage.tsx`

**Steps:**
- [ ] **StatusBadge:** Add subtle colored dot indicator + tinted border/background in both light and dark modes.
- [ ] **Kanban Board:** Add colored top-border accents per stage (`saved`, `applied`, `assessment`, `interview`, `offer`, `rejected`) and smooth card hover elevation.
- [ ] **Applications & Saved Jobs Tables:** Crisp tinted hover rows, colored source badges, and smooth Table/Kanban view transition.
- [ ] **Integrations & Email Review:** Distinct brand-tinted icon headers for Google Sheets (emerald), Gmail (rose/amber), and Chrome Extension (indigo), plus animated status badges.

---

## Phase 5 — Diff Review, Verification & Commit

- [ ] Review `git diff` to confirm zero behavioral/API/handler changes (visual-only).
- [ ] Run `pnpm --filter @applytrack/web lint` (`tsc --noEmit`) and `pnpm --filter @applytrack/web build` (`vite build`).
- [ ] Verify both light and dark modes on `http://localhost:5173`.
- [ ] Commit with conventional commit: `feat(web): elevate SaaS UI with colorful theme tokens and motion`.
