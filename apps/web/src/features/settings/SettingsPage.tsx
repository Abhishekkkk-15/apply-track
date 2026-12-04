import { Cpu, ShieldCheck, SunMoon, User } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { LLMConfigPanel } from "@/components/shared/LLMConfigPanel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCurrentUser } from "@/lib/auth";
import { ThemeToggle, useTheme } from "@/lib/theme";

export function SettingsPage() {
  const { data: user } = useCurrentUser();
  const { theme } = useTheme();

  return (
    <PageContainer>
      <div className="mb-1 text-[11px] uppercase tracking-wider text-muted-foreground">
        System / Workspace Preferences
      </div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Settings</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Manage your authenticated profile, appearance preferences, and workspace lifecycle.
        </p>
      </div>

      <div className="flex max-w-3xl flex-col gap-5">
        <Card className="border-border/70 shadow-none">
          <CardHeader className="flex flex-row items-center gap-2.5 border-b border-border/60 pb-3">
            <User className="size-4 text-stitch-blue" />
            <CardTitle className="text-xs font-semibold uppercase tracking-wider">
              Authenticated Profile
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 pt-4 sm:grid-cols-2">
            <div className="rounded bg-surface-subtle p-3">
              <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Full Name
              </span>
              <p className="mt-1 text-xs font-semibold text-foreground">{user?.name ?? "—"}</p>
            </div>
            <div className="rounded bg-surface-subtle p-3">
              <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Email Address
              </span>
              <p className="mt-1 font-mono text-xs font-medium text-foreground">
                {user?.email ?? "—"}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-none">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 pb-3">
            <div className="flex items-center gap-2.5">
              <SunMoon className="size-4 text-foreground" />
              <CardTitle className="text-xs font-semibold uppercase tracking-wider">
                Appearance
              </CardTitle>
            </div>
            <ThemeToggle />
          </CardHeader>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">
              Active theme mode:{" "}
              <span className="rounded bg-surface-low px-2 py-0.5 font-mono font-medium capitalize text-foreground">
                {theme}
              </span>
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-none">
          <CardHeader className="flex flex-row items-center gap-2.5 border-b border-border/60 pb-3">
            <Cpu className="size-4 text-stitch-blue" />
            <CardTitle className="text-xs font-semibold uppercase tracking-wider">
              AI &amp; OpenAI-Compatible LLM Provider
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <p className="mb-3 text-xs text-muted-foreground">
              Connect any OpenAI-compatible provider (OpenAI, OpenRouter, Groq, Together, Ollama,
              vLLM) for AI Interview Prep and Google Docs tailoring.
            </p>
            <LLMConfigPanel />
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-none">
          <CardHeader className="flex flex-row items-center gap-2.5 border-b border-border/60 pb-3">
            <ShieldCheck className="size-4 text-stitch-emerald" />
            <CardTitle className="text-xs font-semibold uppercase tracking-wider">
              Data &amp; Account Lifecycle
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              All job records, applications, and integration tokens are strictly isolated to your
              authenticated user ID. Export and account deletion controls will be expanded in an
              upcoming release.
            </p>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
