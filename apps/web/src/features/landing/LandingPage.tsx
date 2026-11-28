import { Link } from "react-router-dom";
import { Stack } from "@phosphor-icons/react";
import { useCurrentUser } from "@/lib/auth";
import { LandingNav } from "./LandingNav";
import {
  BenefitsSection,
  FaqSection,
  FinalCtaSection,
  HeroSection,
  HowItWorksSection,
  ProblemSolutionSection,
} from "./LandingSections";
import { TaglineReveal } from "./TaglineReveal";

export function LandingPage() {
  const { data: user } = useCurrentUser();
  const isAuthenticated = Boolean(user);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <LandingNav isAuthenticated={isAuthenticated} />

      <main id="main-content">
        <HeroSection isAuthenticated={isAuthenticated} />
        <ProblemSolutionSection />
        <BenefitsSection />
        <TaglineReveal />
        <HowItWorksSection />
        <FaqSection />
        <FinalCtaSection isAuthenticated={isAuthenticated} />
      </main>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-xs text-muted-foreground sm:px-6">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <Stack weight="bold" className="size-4 text-primary" />
            <span>ApplyTrack</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#faq" className="hover:text-foreground">
              Privacy policy
            </a>
            <a href="#faq" className="hover:text-foreground">
              Terms of service
            </a>
            <Link to="/login" className="hover:text-foreground">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
