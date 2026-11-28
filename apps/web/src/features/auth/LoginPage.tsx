import { Navigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, Layers, Mail, Sparkles } from "lucide-react";
import { FadeIn } from "@/components/shared/MotionPrimitives";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getGoogleLoginUrl, useCurrentUser } from "@/lib/auth";
import { ThemeToggle } from "@/lib/theme";

const HIGHLIGHTS = [
  { icon: Sparkles, label: "One-click job capture from any career page" },
  { icon: Mail, label: "Automatic status updates from Gmail" },
  { icon: CheckCircle2, label: "Live Google Sheets & timeline sync" },
];

export function LoginPage() {
  const { data: user, isLoading } = useCurrentUser();

  if (!isLoading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background p-4">
      <div className="pointer-events-none absolute -top-32 left-1/2 size-[520px] -translate-x-1/2 rounded-full bg-gradient-to-tr from-primary/20 via-chart-2/15 to-chart-5/15 blur-3xl" />
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <FadeIn className="relative w-full max-w-sm">
        <Card className="border-border/80 bg-card/95 shadow-xl shadow-primary/5 backdrop-blur-sm">
          <CardHeader className="gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-chart-2 text-white shadow-md shadow-primary/25">
              <Layers className="size-5" />
            </div>
            <div className="flex flex-col gap-1">
              <CardTitle className="text-xl tracking-tight">Welcome to ApplyTrack</CardTitle>
              <CardDescription>
                Your modern command center for job applications, interviews, and follow-ups.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <ul className="flex flex-col gap-2.5 rounded-lg border border-border/70 bg-muted/40 p-3 text-xs text-muted-foreground">
              {HIGHLIGHTS.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-2">
                  <Icon className="size-3.5 shrink-0 text-primary" />
                  <span>{label}</span>
                </li>
              ))}
            </ul>
            <a href={getGoogleLoginUrl()} className="block">
              <Button className="w-full bg-gradient-to-r from-primary to-chart-1 shadow-sm shadow-primary/20 transition-all hover:opacity-95">
                Continue with Google
                <ArrowRight data-icon="inline-end" />
              </Button>
            </a>
          </CardContent>
        </Card>
      </FadeIn>
    </div>
  );
}
