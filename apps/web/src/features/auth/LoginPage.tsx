import { Navigate } from "react-router-dom";
import { ArrowRight, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getGoogleLoginUrl, useCurrentUser } from "@/lib/auth";
import { ThemeToggle } from "@/lib/theme";

export function LoginPage() {
  const { data: user, isLoading } = useCurrentUser();

  if (!isLoading && user) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background p-4">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <Card className="w-full max-w-sm shadow-sm">
        <CardHeader className="gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Layers className="size-5" />
          </div>
          <div className="flex flex-col gap-1">
            <CardTitle className="text-lg tracking-tight">Sign in to ApplyTrack</CardTitle>
            <CardDescription>
              Centralize job captures, application timelines, and follow-up reminders.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <a href={getGoogleLoginUrl()} className="block">
            <Button className="w-full">
              Continue with Google
              <ArrowRight data-icon="inline-end" />
            </Button>
          </a>
        </CardContent>
      </Card>
    </div>
  );
}
