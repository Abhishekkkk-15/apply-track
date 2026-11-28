import { Link } from "react-router-dom";
import { ArrowLeft, Stack } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

export function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <div className="mb-4 flex size-12 items-center justify-center rounded-xl border border-border bg-card text-primary">
        <Stack weight="bold" className="size-6" />
      </div>
      <h1 className="text-3xl font-semibold tracking-tight text-foreground">Page not found</h1>
      <p className="mt-2 max-w-md text-pretty text-sm text-muted-foreground">
        The page you requested does not exist or has been moved.
      </p>
      <Link to="/" className="mt-6">
        <Button>
          <ArrowLeft weight="bold" data-icon="inline-start" />
          Back to ApplyTrack
        </Button>
      </Link>
    </main>
  );
}
