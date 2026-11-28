import { Link, Navigate } from "react-router-dom";
import { Activity, Bookmark, Info, Mail, ShieldCheck } from "lucide-react";
import { FadeIn } from "@/components/shared/MotionPrimitives";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getGoogleLoginUrl, useCurrentUser } from "@/lib/auth";
import { ThemeToggle } from "@/lib/theme";

const HIGHLIGHTS = [
  {
    icon: Bookmark,
    title: "Platform-Independent Capture",
    description: "Save from LinkedIn, Indeed, Greenhouse, or any ATS via Chrome extension or URL.",
  },
  {
    icon: Mail,
    title: "Email Event Intelligence",
    description: "Automatic interview, assessment, and offer tracking from incoming Gmail updates.",
  },
  {
    icon: ShieldCheck,
    title: "Guaranteed Data Ownership",
    description: "100% user-scoped database with real-time one-way Google Sheets export.",
  },
];

export function LoginPage() {
  const { data: user, isLoading } = useCurrentUser();

  if (!isLoading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-surface-subtle p-4">
      <FadeIn className="w-full max-w-[440px]">
        <Card className="border-border/80 bg-card shadow-sm">
          <CardContent className="flex flex-col gap-6 p-7 sm:p-8">
            <div className="flex items-center justify-between">
              <Link to="/" className="flex items-center gap-2.5">
                <div className="flex size-8 items-center justify-center rounded bg-primary text-primary-foreground">
                  <Activity className="size-4" />
                </div>
                <span className="text-base font-semibold tracking-tight text-foreground">
                  ApplyTrack
                </span>
              </Link>
              <ThemeToggle />
            </div>

            <div className="flex flex-col gap-2">
              <h1 className="text-[22px] leading-snug font-semibold tracking-tight text-foreground">
                Your centralized job search command center.
              </h1>
              <p className="text-[13px] leading-relaxed text-muted-foreground">
                Platform-independent job capture, automated Gmail status detection, and real-time
                spreadsheet synchronization.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="flex items-start gap-3 rounded border border-border/50 bg-surface-low/80 p-3.5"
                >
                  <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded bg-background text-stitch-blue shadow-2xs">
                    <Icon className="size-3.5" />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs font-medium text-foreground">{title}</span>
                    <span className="text-[11px] leading-relaxed text-muted-foreground">
                      {description}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2.5">
              <a href={getGoogleLoginUrl()} className="block">
                <Button className="h-11 w-full gap-2.5 rounded text-sm font-medium">
                  <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  Continue with Google
                </Button>
              </a>
              <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
                <Info className="size-3" />
                <span>Existing sessions auto-redirect to /dashboard</span>
              </p>
            </div>

            <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
              By signing in, you agree to our Terms of Service and Privacy Policy. Gmail permissions
              are requested separately in the Integrations hub.
            </p>

            <div className="flex items-center justify-center border-t border-border/70 pt-4 text-[11px] text-muted-foreground">
              <Link to="/" className="hover:text-foreground">
                Back to home
              </Link>
            </div>
          </CardContent>
        </Card>
      </FadeIn>
    </div>
  );
}
