import { Link } from "react-router-dom";
import { Activity } from "lucide-react";
import { useCurrentUser } from "@/lib/auth";
import { LandingNav } from "./LandingNav";
import {
  ArchitectureSection,
  CommandGridSection,
  ComparisonSection,
  FinalCtaSection,
  HeroSection,
  ReviewsSection,
} from "./LandingSections";

export function LandingPage() {
  const { data: user } = useCurrentUser();
  const isAuthenticated = Boolean(user);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded focus:bg-primary focus:px-3 py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <LandingNav isAuthenticated={isAuthenticated} />

      <main id="main-content">
        <HeroSection isAuthenticated={isAuthenticated} />
        <ArchitectureSection />
        <CommandGridSection />
        <ComparisonSection />
        <ReviewsSection />
        <FinalCtaSection isAuthenticated={isAuthenticated} />
      </main>

      <footer className="border-t border-border/70 bg-card">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 text-xs sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div className="flex flex-col gap-3">
            <Link to="/" className="flex items-center gap-2 font-semibold text-foreground">
              <span className="flex size-6 items-center justify-center rounded bg-primary text-primary-foreground">
                <Activity className="size-3.5" />
              </span>
              <span>ApplyTrack</span>
            </Link>
            <p className="leading-relaxed text-muted-foreground">
              Centralized job application tracking with Chrome Extension capture, Gmail stage
              detection, and Google Sheets synchronization.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Platform
            </span>
            <a href="#architecture" className="text-muted-foreground hover:text-foreground">
              Architecture
            </a>
            <a href="#features" className="text-muted-foreground hover:text-foreground">
              Command Grid
            </a>
            <a href="#comparison" className="text-muted-foreground hover:text-foreground">
              Comparison
            </a>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Workspace
            </span>
            <Link to="/dashboard" className="text-muted-foreground hover:text-foreground">
              Overview
            </Link>
            <Link to="/applications" className="text-muted-foreground hover:text-foreground">
              Applications
            </Link>
            <Link to="/integrations" className="text-muted-foreground hover:text-foreground">
              Integrations
            </Link>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Account
            </span>
            <Link to="/login" className="text-muted-foreground hover:text-foreground">
              Sign In with Google
            </Link>
            <Link to="/email-review" className="text-muted-foreground hover:text-foreground">
              Email Review Queue
            </Link>
            <Link to="/settings" className="text-muted-foreground hover:text-foreground">
              Settings
            </Link>
          </div>
        </div>
        <div className="border-t border-border/60">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 font-mono text-[11px] text-muted-foreground sm:px-6">
            <span>ApplyTrack</span>
            <span>User-scoped job search command center</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
