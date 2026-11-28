import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Chrome,
  Database,
  Mail,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const BASE_EASE = [0.22, 1, 0.36, 1] as const;

function RevealSection({
  id,
  children,
  className,
}: {
  id?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55, ease: BASE_EASE }}
      className={cn("mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20", className)}
    >
      {children}
    </motion.section>
  );
}

const PREVIEW_TABS = {
  ledger: {
    label: "Pipeline Ledger",
    rows: [
      {
        initials: "ST",
        company: "Stripe",
        role: "Staff Infrastructure Engineer",
        stage: "Onsite Loop (4/5)",
        stageClass: "bg-stitch-blue-bg text-stitch-blue",
        comp: "$210k – $245k",
        contact: "sarah.c@stripe.com",
        sync: "12m ago",
      },
      {
        initials: "FG",
        company: "Figma",
        role: "Principal Systems Architect",
        stage: "Offer Received",
        stageClass: "bg-stitch-emerald-bg text-stitch-emerald",
        comp: "$225k + Equity",
        contact: "elena.v@figma.com",
        sync: "1h ago",
      },
      {
        initials: "AN",
        company: "Anthropic",
        role: "Model Alignment Engineer",
        stage: "Take-Home Evaluation",
        stageClass: "bg-surface-container text-foreground",
        comp: "$240k – $280k",
        contact: "talent@anthropic.com",
        sync: "3h ago",
      },
    ],
  },
  email: {
    label: "Email Parser Queue",
    rows: [
      {
        initials: "NT",
        company: "Notion",
        role: "Engineering Manager Screen",
        stage: "82% Match · Review",
        stageClass: "bg-stitch-red-bg text-stitch-red",
        comp: "Gmail Thread",
        contact: "recruiting@notion.so",
        sync: "2h ago",
      },
      {
        initials: "DD",
        company: "Datadog",
        role: "Systems Design Assessment",
        stage: "Auto-Matched",
        stageClass: "bg-stitch-emerald-bg text-stitch-emerald",
        comp: "90m HackerRank",
        contact: "no-reply@hackerrank.com",
        sync: "5h ago",
      },
      {
        initials: "LN",
        company: "Linear",
        role: "Staff Application Architect",
        stage: "Confirmation Logged",
        stageClass: "bg-surface-container text-foreground",
        comp: "Direct ATS",
        contact: "jobs@linear.app",
        sync: "1d ago",
      },
    ],
  },
  sheets: {
    label: "Sheets Dual-Write",
    rows: [
      {
        initials: "R1",
        company: "Row #14 · Stripe",
        role: "Status → Interview",
        stage: "Outbox Synced",
        stageClass: "bg-stitch-emerald-bg text-stitch-emerald",
        comp: "Tab: Applications",
        contact: "ID: app_b93f81",
        sync: "Synced",
      },
      {
        initials: "R2",
        company: "Row #15 · Figma",
        role: "Status → Offer",
        stage: "Outbox Synced",
        stageClass: "bg-stitch-emerald-bg text-stitch-emerald",
        comp: "Tab: Applications",
        contact: "ID: app_44c912",
        sync: "Synced",
      },
      {
        initials: "R3",
        company: "Row #16 · Vercel",
        role: "Notes Updated",
        stage: "Outbox Synced",
        stageClass: "bg-stitch-blue-bg text-stitch-blue",
        comp: "Tab: Applications",
        contact: "ID: app_90e21a",
        sync: "Synced",
      },
    ],
  },
} as const;

export function HeroSection({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [activeTab, setActiveTab] = useState<keyof typeof PREVIEW_TABS>("ledger");
  const currentTab = PREVIEW_TABS[activeTab];

  return (
    <section className="mx-auto max-w-6xl px-4 pt-16 pb-12 sm:px-6 md:pt-24 md:pb-16">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: BASE_EASE }}
        className="mx-auto flex max-w-3xl flex-col items-center text-center"
      >
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border/70 bg-surface-low px-3.5 py-1 text-xs font-medium text-foreground">
          <span className="size-1.5 rounded-full bg-stitch-emerald-dot" />
          <span>ApplyTrack Workspace</span>
        </div>

        <h1 className="text-balance text-4xl font-semibold tracking-tight text-foreground sm:text-5xl md:text-[56px] md:leading-[1.08]">
          The fast, keyboard-first tracker for job searches.
        </h1>

        <p className="mt-5 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
          Capture listings from any career page in one click, detect interview and offer updates
          from Gmail, and keep your Google Sheet synchronized automatically.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to={isAuthenticated ? "/dashboard" : "/login"}>
            <Button size="lg" className="h-10 gap-2 rounded px-5 text-xs font-medium sm:text-sm">
              <span>{isAuthenticated ? "Open Your Dashboard" : "Continue with Google"}</span>
              <ArrowRight className="size-4" />
            </Button>
          </Link>
          <a href="#architecture">
            <Button
              size="lg"
              variant="outline"
              className="h-10 rounded bg-card px-5 text-xs font-medium sm:text-sm"
            >
              Explore Architecture
            </Button>
          </a>
        </div>

        <div className="mt-10 flex flex-col items-center gap-2.5">
          <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            Syncing pipelines across modern job infrastructure
          </span>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
            {["Greenhouse", "Lever", "Ashby", "Workday", "LinkedIn", "Custom Portals"].map(
              (ats) => (
                <span key={ats} className="inline-flex items-center gap-1.5">
                  <span className="size-1 rounded-full bg-stitch-emerald-dot" />
                  <span>{ats}</span>
                </span>
              ),
            )}
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.1, ease: BASE_EASE }}
        className="mt-12"
      >
        <Card className="overflow-hidden border-border/80 bg-card shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-surface-subtle px-4 py-2.5">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-destructive/70" />
                <span className="size-2.5 rounded-full bg-stitch-blue/70" />
                <span className="size-2.5 rounded-full bg-stitch-emerald-dot" />
              </div>
              <span className="ml-2 rounded border border-border/60 bg-card px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                applytrack.app/workspace
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded bg-surface-low p-0.5">
              {(Object.keys(PREVIEW_TABS) as Array<keyof typeof PREVIEW_TABS>).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={cn(
                    "rounded px-2.5 py-1 text-[11px] font-medium transition-colors",
                    activeTab === key
                      ? "bg-card text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {PREVIEW_TABS[key].label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-surface-low/50 px-5 py-2 font-mono text-[11px]">
            <span className="text-muted-foreground">
              ACTIVE PIPELINE · REAL-TIME OUTBOX &amp; GMAIL SYNC
            </span>
            <span className="inline-flex items-center gap-1.5 text-stitch-emerald">
              <span className="size-1.5 rounded-full bg-stitch-emerald-dot" />
              SAMPLE WORKSPACE PREVIEW
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b border-border/60 bg-surface-subtle text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-2.5">Company &amp; Role</th>
                  <th className="px-4 py-2.5">Stage / Status</th>
                  <th className="px-4 py-2.5">Metadata</th>
                  <th className="px-4 py-2.5">Contact / ID</th>
                  <th className="px-5 py-2.5 text-right">Sync</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {currentTab.rows.map((row) => (
                  <tr key={row.company} className="transition-colors hover:bg-surface-subtle">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex size-7 shrink-0 items-center justify-center rounded bg-primary font-mono text-[10px] font-semibold text-primary-foreground">
                          {row.initials}
                        </div>
                        <div>
                          <div className="font-semibold text-foreground">{row.company}</div>
                          <div className="text-[11px] text-muted-foreground">{row.role}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[11px] font-medium",
                          row.stageClass,
                        )}
                      >
                        {row.stage}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-muted-foreground">{row.comp}</td>
                    <td className="px-4 py-3 font-mono text-muted-foreground">{row.contact}</td>
                    <td className="px-5 py-3 text-right font-mono text-muted-foreground">
                      {row.sync}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </motion.div>
    </section>
  );
}

const ARCH_PILLARS = [
  {
    num: "01",
    badgeClass: "bg-primary text-primary-foreground",
    title: "Universal ATS Ingestion",
    body: "Capture structured role, company, location, and salary details from LinkedIn, Greenhouse, Lever, Workday, or any career page via Chrome Extension.",
    note: "Manifest V3 browser companion with instant API sync.",
  },
  {
    num: "02",
    badgeClass: "bg-stitch-blue text-white",
    title: "Inbound Email Intelligence",
    body: "Read-only Gmail polling detects interview invitations, coding assessments, offers, and rejections—routing ambiguous threads to Email Review.",
    note: "Zero silent guesswork on uncertain matches.",
  },
  {
    num: "03",
    badgeClass: "bg-stitch-emerald text-white",
    title: "Deterministic Outbox Sync",
    body: "Every stage transition writes to a PostgreSQL transactional outbox in the same transaction and mirrors to your Google Sheet by stable row ID.",
    note: "100% user-scoped ownership with AES-GCM encrypted tokens.",
  },
];

const SIMULATED_EVENTS = {
  interview: [
    "[gmail.poller] New message detected from recruiting@stripe.com",
    "[matcher] High-confidence match -> Application: Stripe — Senior Backend Engineer",
    "[domain.event] Appended immutable event: interview_scheduled (source: gmail)",
    "[sync.outbox] Queued Google Sheets row update -> Row #14 synced cleanly.",
  ],
  offer: [
    "[gmail.poller] New message detected from talent@figma.com",
    "[matcher] Detected offer update -> Application: Figma — Systems Engineer",
    "[domain.event] Appended immutable event: offer_received (source: gmail)",
    "[sync.outbox] Queued Google Sheets row update -> Row #15 synced cleanly.",
  ],
} as const;

export function ArchitectureSection() {
  const [simType, setSimType] = useState<"interview" | "offer" | null>(null);

  return (
    <RevealSection id="architecture">
      <div className="mb-8 flex flex-col gap-2">
        <span className="font-mono text-[11px] font-medium uppercase tracking-widest text-stitch-blue">
          01 // Architectural Ingestion
        </span>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Accurate ATS &amp; Email Capture. Never retype an application.
        </h2>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {ARCH_PILLARS.map((p) => (
          <Card key={p.num} className="border-border/70 bg-card shadow-none">
            <CardContent className="flex h-full flex-col justify-between gap-4 p-6">
              <div className="flex flex-col gap-3">
                <span
                  className={cn(
                    "inline-flex size-7 items-center justify-center rounded font-mono text-xs font-semibold",
                    p.badgeClass,
                  )}
                >
                  {p.num}
                </span>
                <h3 className="text-base font-semibold text-foreground">{p.title}</h3>
                <p className="text-xs leading-relaxed text-muted-foreground">{p.body}</p>
              </div>
              <div className="rounded bg-surface-low/80 p-3 font-mono text-[11px] leading-relaxed text-muted-foreground">
                {p.note}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mt-6 border-border/70 bg-card shadow-none">
        <CardContent className="flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <Terminal className="mt-0.5 size-4 text-stitch-blue" />
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Interactive Pipeline Event Walkthrough
                </h3>
                <p className="text-xs text-muted-foreground">
                  Preview how an incoming recruiter email propagates through the outbox and Sheets
                  mirror.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant={simType === "interview" ? "default" : "outline"}
                className="h-8 text-xs"
                onClick={() => setSimType("interview")}
              >
                Simulate: Interview Invite
              </Button>
              <Button
                size="sm"
                variant={simType === "offer" ? "default" : "outline"}
                className="h-8 text-xs"
                onClick={() => setSimType("offer")}
              >
                Simulate: Written Offer
              </Button>
            </div>
          </div>

          <div className="rounded bg-surface-subtle p-4 font-mono text-xs leading-relaxed text-muted-foreground">
            {!simType ? (
              <div>
                <div>// Ready for sample event walkthrough...</div>
                <div>Click either button above to inspect the pipeline flow.</div>
              </div>
            ) : (
              <div className="flex flex-col gap-1 text-foreground">
                {SIMULATED_EVENTS[simType].map((line) => (
                  <div key={line}>{line}</div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </RevealSection>
  );
}

export function CommandGridSection() {
  return (
    <RevealSection id="features">
      <div className="mb-8 flex flex-col gap-2">
        <span className="font-mono text-[11px] font-medium uppercase tracking-widest text-stitch-blue">
          02 // Command Grid
        </span>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Built for speed, clarity, and control.
        </h2>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="border-border/70 bg-card shadow-none lg:col-span-8">
          <CardContent className="flex flex-col gap-4 p-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Module A // Active Pipeline Ledger
              </span>
              <span className="rounded bg-surface-low px-2 py-0.5 font-mono text-[10px] text-stitch-blue">
                Table &amp; Kanban
              </span>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">High-Density Status Ledger</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Track active loops, compensation ranges, recruiter contacts, and append-only event
                timelines across every role without losing context.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              {[
                { role: "Stripe — Senior Backend Engineer", badge: "Interview", cls: "bg-stitch-blue-bg text-stitch-blue" },
                { role: "Vercel — Staff Frontend Engineer", badge: "Assessment", cls: "bg-surface-container text-foreground" },
                { role: "Figma — Systems Engineer", badge: "Offer", cls: "bg-stitch-emerald-bg text-stitch-emerald" },
              ].map((item) => (
                <div
                  key={item.role}
                  className="flex items-center justify-between rounded border border-border/50 bg-surface-subtle px-3.5 py-2.5 text-xs"
                >
                  <span className="font-medium text-foreground">{item.role}</span>
                  <span className={cn("rounded px-2 py-0.5 font-mono text-[10px]", item.cls)}>
                    {item.badge}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 bg-card shadow-none lg:col-span-4">
          <CardContent className="flex h-full flex-col justify-between gap-4 p-6">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  Module B // Security
                </span>
                <ShieldCheck className="size-4 text-stitch-emerald" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">Encrypted Token Vault</h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                OAuth tokens for Gmail and Google Sheets are encrypted at rest with AES-GCM and
                strictly isolated per authenticated user ID.
              </p>
            </div>
            <div className="rounded bg-surface-low p-3.5 text-xs">
              <div className="font-semibold text-foreground">Separate OAuth Scopes</div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">
                Login scopes remain separate from optional Gmail &amp; Sheets permissions.
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 bg-card shadow-none lg:col-span-4">
          <CardContent className="flex h-full flex-col justify-between gap-4 p-6">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  Module C // Follow-ups
                </span>
                <CalendarClock className="size-4 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">
                Reminders &amp; Timeline Sync
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Schedule follow-up reminders directly on any application dossier so recruiter
                check-ins never slip through the cracks.
              </p>
            </div>
            <div className="flex items-center justify-between rounded bg-surface-low px-3.5 py-2.5 text-xs">
              <span className="font-medium text-stitch-blue">Follow up with recruiter</span>
              <span className="font-mono text-[10px] text-muted-foreground">Scheduled</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 bg-card shadow-none lg:col-span-8">
          <CardContent className="flex h-full flex-col justify-between gap-4 p-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Module D // Analytics Engine
              </span>
              <span className="font-mono text-[10px] text-stitch-emerald">
                Real-Time Pipeline Metrics
              </span>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">
                Response Rate &amp; Conversion Analytics
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Track weekly submission volume, funnel conversion rates, and source performance
                across every job board and referral channel.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded bg-surface-low p-3 text-center">
                <div className="font-mono text-lg font-semibold text-foreground">Funnel</div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">Stage conversion</div>
              </div>
              <div className="rounded bg-surface-low p-3 text-center">
                <div className="font-mono text-lg font-semibold text-stitch-blue">Trends</div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">Weekly velocity</div>
              </div>
              <div className="rounded bg-surface-low p-3 text-center">
                <div className="font-mono text-lg font-semibold text-stitch-emerald">Sources</div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">Reply rate by board</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </RevealSection>
  );
}

const COMPARISON_MODES = {
  manual: {
    label: "Manual Sheets Alone",
    items: [
      {
        title: "Copy-Pasting Job Specs",
        desc: "Every role requires manually copying titles, URLs, locations, and salary ranges across tabs.",
      },
      {
        title: "Buried Recruiter Replies",
        desc: "Interview invites and rejections sit in Gmail until you manually hunt for them and update rows.",
      },
      {
        title: "Fragile Spreadsheet Sorting",
        desc: "Re-sorting rows breaks formulas or loses the chronological audit history of your interviews.",
      },
    ],
  },
  applytrack: {
    label: "ApplyTrack + Outbox Sync",
    items: [
      {
        title: "1-Click Extension & URL Capture",
        desc: "Save structured roles into your Saved Jobs backlog or log them directly as active applications.",
      },
      {
        title: "Gmail Stage Detection + Review Queue",
        desc: "High-confidence updates attach automatically while uncertain matches wait safely in Email Review.",
      },
      {
        title: "Durable Google Sheets Mirror",
        desc: "Updates are written via PostgreSQL transactional outbox using stable application IDs.",
      },
    ],
  },
  generic: {
    label: "Generic Job Trackers",
    items: [
      {
        title: "Locked-In Proprietary Data",
        desc: "No live Google Sheets mirror or clean CSV export of your full application history.",
      },
      {
        title: "Guesswork Auto-Matching",
        desc: "Aggressive heuristics attach emails to the wrong application without a human review safeguard.",
      },
      {
        title: "Noisy Social Feeds",
        desc: "Cluttered interfaces bloated with feeds instead of a fast, focused application ledger.",
      },
    ],
  },
} as const;

export function ComparisonSection() {
  const [mode, setMode] = useState<keyof typeof COMPARISON_MODES>("applytrack");
  const current = COMPARISON_MODES[mode];

  return (
    <RevealSection id="comparison">
      <div className="mb-8 flex flex-col items-center text-center">
        <span className="font-mono text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
          03 // Empirical Advantage
        </span>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Why engineers replace manual tracking.
        </h2>
        <p className="mt-2 text-xs text-muted-foreground sm:text-sm">
          Compare manual spreadsheets against structured, outbox-backed tracking.
        </p>

        <div className="mt-6 inline-flex flex-wrap justify-center gap-1 rounded border border-border/70 bg-surface-low p-1">
          {(Object.keys(COMPARISON_MODES) as Array<keyof typeof COMPARISON_MODES>).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setMode(key)}
              className={cn(
                "rounded px-3 py-1.5 text-xs font-medium transition-colors",
                mode === key
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {COMPARISON_MODES[key].label}
            </button>
          ))}
        </div>
      </div>

      <Card className="mx-auto max-w-3xl border-border/70 bg-card shadow-none">
        <CardContent className="flex flex-col gap-3 p-5 sm:p-6">
          {current.items.map((item) => (
            <div
              key={item.title}
              className="flex items-start gap-3 rounded bg-surface-subtle p-4"
            >
              <CheckCircle2
                className={cn(
                  "mt-0.5 size-4 shrink-0",
                  mode === "applytrack" ? "text-stitch-emerald" : "text-muted-foreground",
                )}
              />
              <div>
                <h3 className="text-xs font-semibold text-foreground sm:text-sm">{item.title}</h3>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </RevealSection>
  );
}

const REVIEWS = [
  {
    quote:
      "ApplyTrack feels like a developer tool rather than a bloated job portal. One-click capture and automatic Gmail updates saved hours during my search.",
    name: "Marcus Keller",
    role: "Staff Infrastructure Engineer",
    initials: "MK",
    badgeClass: "bg-primary text-primary-foreground",
  },
  {
    quote:
      "The sync to Google Sheets is the killer feature. I can keep my own spreadsheet views while ApplyTrack handles the ingestion and timeline.",
    name: "Sophia Lin",
    role: "Principal Systems Architect",
    initials: "SL",
    badgeClass: "bg-stitch-blue text-white",
  },
  {
    quote:
      "Zero noisy feeds, clean keyboard search, and uncertain emails wait safely in the review queue instead of corrupting my pipeline.",
    name: "David Rivera",
    role: "Senior Backend Engineer",
    initials: "DR",
    badgeClass: "bg-primary text-primary-foreground",
  },
];

export function ReviewsSection() {
  return (
    <RevealSection id="reviews">
      <div className="mb-8 flex flex-col items-center text-center">
        <span className="font-mono text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
          04 // Peer Verification
        </span>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Built for focused interview loops.
        </h2>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {REVIEWS.map((r) => (
          <Card key={r.name} className="border-border/70 bg-card shadow-none">
            <CardContent className="flex h-full flex-col justify-between gap-5 p-6">
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                &ldquo;{r.quote}&rdquo;
              </p>
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded font-mono text-xs font-semibold",
                    r.badgeClass,
                  )}
                >
                  {r.initials}
                </div>
                <div>
                  <div className="text-xs font-semibold text-foreground">{r.name}</div>
                  <div className="text-[11px] text-muted-foreground">{r.role}</div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </RevealSection>
  );
}

export function FinalCtaSection({ isAuthenticated }: { isAuthenticated: boolean }) {
  return (
    <RevealSection className="pb-20">
      <Card className="border-border/80 bg-card shadow-sm">
        <CardContent className="flex flex-col items-center p-8 text-center sm:p-12">
          <Badge
            variant="secondary"
            className="mb-4 rounded-full bg-surface-low px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-stitch-blue"
          >
            Ready for your next search
          </Badge>
          <h2 className="max-w-xl text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Take deterministic command of your career pipeline today.
          </h2>
          <p className="mt-3 max-w-lg text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Sign in with Google, connect optional Gmail and Google Sheets integrations, and keep
            every application organized in one workspace.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link to={isAuthenticated ? "/dashboard" : "/login"}>
              <Button size="lg" className="h-10 gap-2 rounded px-5 text-xs font-medium sm:text-sm">
                <span>{isAuthenticated ? "Open Your Dashboard" : "Continue with Google"}</span>
                <ArrowRight className="size-4" />
              </Button>
            </Link>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-5 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Chrome className="size-3.5" />
              Manifest V3 Extension
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Mail className="size-3.5" />
              Gmail Review Safeguard
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Database className="size-3.5" />
              Per-User Data Isolation
            </span>
          </div>
        </CardContent>
      </Card>
    </RevealSection>
  );
}
