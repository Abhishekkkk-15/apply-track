import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import {
  ArrowRight,
  Browser,
  CaretDown,
  CheckCircle,
  ClockCounterClockwise,
  EnvelopeSimple,
  ShieldCheck,
  Sparkle,
  Table,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.65, ease: BASE_EASE }}
      className={cn("mx-auto max-w-5xl px-4 py-16 sm:px-6 md:py-20", className)}
    >
      {children}
    </motion.section>
  );
}

const PREVIEW_ROWS = [
  {
    company: "Northstar Labs",
    role: "Senior Backend Engineer",
    location: "Remote",
    status: "Interview",
    recruiter: "Maya Lin",
    date: "Nov 14",
  },
  {
    company: "Kestrel Systems",
    role: "Platform Engineer",
    location: "Hybrid",
    status: "Assessment",
    recruiter: "Devon Brooks",
    date: "Nov 11",
  },
  {
    company: "Bramble Health",
    role: "Python Developer",
    location: "Remote",
    status: "Applied",
    recruiter: "Priya Nair",
    date: "Nov 08",
  },
];

export function HeroSection({ isAuthenticated }: { isAuthenticated: boolean }) {
  return (
    <section className="mx-auto max-w-5xl px-4 pt-32 pb-16 sm:px-6 md:pt-40 md:pb-20">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, ease: BASE_EASE }}
        className="mx-auto flex max-w-[680px] flex-col items-center text-center"
      >
        <Badge variant="outline" className="mb-6 gap-2 rounded-full border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
          <Sparkle weight="fill" className="size-3.5 text-primary" />
          <span>Built for active job seekers</span>
        </Badge>

        <h1 className="text-balance bg-gradient-to-r from-[#000000] to-[#666666] bg-clip-text text-4xl font-semibold tracking-tight text-transparent sm:text-6xl dark:from-[#FFFFFF] dark:to-[#9B9B9B]">
          Track every job application
          <br />
          without messy spreadsheets
        </h1>

        <p className="mt-6 max-w-[680px] text-pretty text-base text-muted-foreground sm:text-lg">
          Capture listings from any career page in one click, detect interview and offer
          updates from Gmail, and keep your Google Sheet synchronized automatically.
        </p>

        <div className="mt-8 flex flex-col items-center gap-3">
          <Link to={isAuthenticated ? "/dashboard" : "/login"}>
            <Button
              size="lg"
              className="h-11 rounded-xl px-4 py-2 text-base font-semibold transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98]"
            >
              {isAuthenticated ? "Open your dashboard" : "Start tracking free with Google"}
              <ArrowRight weight="bold" data-icon="inline-end" />
            </Button>
          </Link>
          <p className="text-xs font-medium text-muted-foreground">
            Free for personal job searches · No credit card required · Export anytime
          </p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.75, delay: 0.12, ease: BASE_EASE }}
        className="mt-12 rounded-2xl border border-border bg-card p-3 sm:p-4"
      >
        <div className="rounded-lg border border-border bg-background p-4 sm:p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-rose-500" />
              <span className="size-2.5 rounded-full bg-amber-500" />
              <span className="size-2.5 rounded-full bg-emerald-500" />
              <span className="ml-2 text-xs font-medium text-muted-foreground">
                ApplyTrack Workspace
              </span>
            </div>
            <div className="flex flex-wrap gap-3 text-xs font-medium">
              <span className="rounded-md bg-muted px-2.5 py-1 text-foreground">18 active</span>
              <span className="rounded-md bg-violet-500/12 px-2.5 py-1 text-violet-700 dark:text-violet-300">
                4 interviews
              </span>
              <span className="rounded-md bg-emerald-500/12 px-2.5 py-1 text-emerald-700 dark:text-emerald-300">
                37.5% response
              </span>
            </div>
          </div>

          <div className="grid gap-3">
            {PREVIEW_ROWS.map((row) => (
              <div
                key={row.company}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm"
              >
                <div className="flex min-w-0 flex-col">
                  <span className="font-semibold text-foreground">{row.role}</span>
                  <span className="text-xs text-muted-foreground">
                    {row.company} · {row.location} · Contact: {row.recruiter}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant="secondary">{row.status}</Badge>
                  <span className="text-xs text-muted-foreground">{row.date}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </section>
  );
}

export function ProblemSolutionSection() {
  return (
    <RevealSection>
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="rounded-2xl border border-border bg-card p-2">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Before ApplyTrack</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm text-muted-foreground">
            <p className="text-pretty">
              Bookmarked tabs expire after roles close, manual spreadsheets go stale within days,
              and interview invitations get buried under promotional emails.
            </p>
            <p className="text-pretty">
              When a recruiter replies two weeks later, you waste twenty minutes hunting for the
              original job description and salary range.
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-primary/30 bg-card p-2">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-primary">With ApplyTrack</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm text-foreground">
            <p className="text-pretty">
              Every saved role, application date, recruiter contact, and status change lives in
              one structured timeline owned by your account.
            </p>
            <p className="text-pretty text-muted-foreground">
              High confidence Gmail matches update your pipeline automatically while uncertain
              messages wait cleanly in your review queue.
            </p>
          </CardContent>
        </Card>
      </div>
    </RevealSection>
  );
}

const BENEFITS = [
  {
    icon: Browser,
    title: "Capture from any job board",
    detail:
      "Save structured role, company, location, and salary details from LinkedIn, Greenhouse, Lever, or company career pages with our Chrome extension.",
  },
  {
    icon: EnvelopeSimple,
    title: "Automatic Gmail stage detection",
    detail:
      "Read only Gmail sync detects assessments, interviews, rejections, and offers, extracting recruiter names and updating your timeline safely.",
  },
  {
    icon: Table,
    title: "Live Google Sheets mirror",
    detail:
      "Keep a clean spreadsheet view updated by stable application IDs so external sorting never overwrites your records.",
  },
  {
    icon: ClockCounterClockwise,
    title: "Append only audit timeline",
    detail:
      "Every status change, note, and follow up reminder stays recorded in chronological order so you never lose context before an interview.",
  },
];

export function BenefitsSection() {
  return (
    <RevealSection id="benefits">
      <div className="mb-10 max-w-[680px]">
        <h2 className="text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Everything needed to run a focused job search
        </h2>
        <p className="mt-3 text-pretty text-base text-muted-foreground">
          Built around reliable tracking, strict data isolation, and zero silent guesswork.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {BENEFITS.map(({ icon: Icon, title, detail }) => (
          <Card
            key={title}
            className="rounded-2xl border border-border bg-card transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-primary/40"
          >
            <CardHeader className="flex flex-row items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon weight="duotone" className="size-5" />
              </div>
              <CardTitle className="text-lg font-medium">{title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-pretty text-sm text-muted-foreground">{detail}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </RevealSection>
  );
}

const STEPS = [
  {
    step: "01",
    title: "Capture a role in seconds",
    description:
      "Click the Chrome extension on any listing or add a role manually. ApplyTrack normalizes the URL and avoids duplicate entries.",
  },
  {
    step: "02",
    title: "Apply and track every stage",
    description:
      "Move applications from Saved to Applied, Assessment, Interview, and Offer with table and Kanban views plus follow up reminders.",
  },
  {
    step: "03",
    title: "Let Gmail and Sheets stay in sync",
    description:
      "Connect Gmail with read only access and Google Sheets for automatic updates, with full control to review ambiguous matches.",
  },
];

export function HowItWorksSection() {
  return (
    <RevealSection id="how-it-works">
      <div className="mb-10 max-w-[680px]">
        <h2 className="text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          How ApplyTrack works
        </h2>
        <p className="mt-3 text-pretty text-base text-muted-foreground">
          Three straightforward steps from discovering a role to signing an offer.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {STEPS.map((item) => (
          <Card key={item.step} className="rounded-2xl border border-border bg-card">
            <CardHeader>
              <span className="text-xs font-semibold tracking-wider text-primary">
                STEP {item.step}
              </span>
              <CardTitle className="mt-1 text-lg font-medium">{item.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-pretty text-sm text-muted-foreground">{item.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </RevealSection>
  );
}

const FAQS = [
  {
    q: "Does ApplyTrack apply to jobs automatically on my behalf?",
    a: "No. ApplyTrack never submits applications automatically or scrapes private accounts. You stay in control of every application you submit.",
  },
  {
    q: "What Gmail permissions does the integration request?",
    a: "It uses a separate read only Gmail OAuth flow strictly for detecting application confirmation, interview, assessment, offer, and rejection emails.",
  },
  {
    q: "What happens if an email match is uncertain?",
    a: "Ambiguous emails are never attached blindly. They appear in your Email Review queue so you can link or ignore them in one click.",
  },
  {
    q: "How does Google Sheets synchronization avoid duplicate rows?",
    a: "Each row is keyed by its internal Application ID UUID rather than row numbers, so sorting or editing your sheet never creates duplicates.",
  },
  {
    q: "Can I use ApplyTrack without installing the Chrome extension?",
    a: "Yes. The web dashboard works standalone with manual job entry, saved jobs, company tracking, reminders, and analytics.",
  },
  {
    q: "Can I export or disconnect my integrations anytime?",
    a: "Yes. You can disconnect Gmail or Google Sheets at any time, which immediately removes stored OAuth tokens.",
  },
];

export function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <RevealSection id="faq">
      <div className="mb-10 max-w-[680px]">
        <h2 className="text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Frequently asked questions
        </h2>
      </div>

      <div className="flex flex-col gap-3">
        {FAQS.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={item.q} className="rounded-xl border border-border bg-card">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-base font-medium text-foreground"
              >
                <span>{item.q}</span>
                <CaretDown
                  weight="bold"
                  className={cn(
                    "size-4 shrink-0 text-muted-foreground transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    isOpen && "rotate-180",
                  )}
                />
              </button>
              {isOpen && (
                <div className="px-5 pb-4 text-pretty text-sm text-muted-foreground">{item.a}</div>
              )}
            </div>
          );
        })}
      </div>
    </RevealSection>
  );
}

export function FinalCtaSection({ isAuthenticated }: { isAuthenticated: boolean }) {
  return (
    <RevealSection className="pb-24">
      <Card className="rounded-2xl border border-border bg-card p-6 text-center sm:p-12">
        <div className="mx-auto flex max-w-[680px] flex-col items-center">
          <div className="mb-4 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <ShieldCheck weight="duotone" className="size-5" />
          </div>
          <h2 className="text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Bring clarity to your entire job search
          </h2>
          <p className="mt-3 text-pretty text-base text-muted-foreground">
            Sign in with Google and start organizing every application in under a minute.
          </p>
          <div className="mt-6 flex flex-col items-center gap-3">
            <Link to={isAuthenticated ? "/dashboard" : "/login"}>
              <Button size="lg" className="h-11 rounded-xl px-4 py-2 text-base font-semibold">
                {isAuthenticated ? "Open your dashboard" : "Start tracking free with Google"}
                <ArrowRight weight="bold" data-icon="inline-end" />
              </Button>
            </Link>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <CheckCircle weight="fill" className="size-3.5 text-emerald-500" />
              <span>Private by default · Isolated per user · Disconnect anytime</span>
            </div>
          </div>
        </div>
      </Card>
    </RevealSection>
  );
}
