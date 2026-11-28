import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Clock,
  Info,
  RefreshCw,
  Search,
  Sparkles,
} from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { StaggerGrid, StaggerItem } from "@/components/shared/MotionPrimitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { formatDate } from "@/lib/utils";
import { useApplications } from "../applications/api";
import { useIntegrations, useSyncGmail } from "../integrations/api";
import { useIgnoreEmail, useMatchEmail, useReviewEmails } from "./api";

export function EmailReviewPage() {
  const { data: emails, isLoading } = useReviewEmails();
  const { data: apps } = useApplications({ page: 1 });
  const { data: integrations } = useIntegrations();
  const syncGmail = useSyncGmail();
  const matchEmail = useMatchEmail();
  const ignoreEmail = useIgnoreEmail();

  const [selectedApps, setSelectedApps] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");

  const gmail = integrations?.find((i) => i.provider === "gmail");
  const pendingCount = emails?.length ?? 0;

  const filteredEmails = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return emails ?? [];
    return (emails ?? []).filter(
      (e) =>
        (e.subject ?? "").toLowerCase().includes(q) ||
        (e.sender ?? "").toLowerCase().includes(q) ||
        (e.detected_type ?? "").toLowerCase().includes(q),
    );
  }, [emails, search]);

  return (
    <PageContainer>
      <div className="mb-1 text-[11px] uppercase tracking-wider text-muted-foreground">
        Pipeline Safeguard / <span className="text-stitch-blue">Inbound Heuristics</span>
      </div>

      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Email Review Queue
            </h1>
            <span
              className={`rounded px-2 py-0.5 font-mono text-[11px] font-medium ${
                pendingCount > 0
                  ? "bg-stitch-red-bg text-stitch-red"
                  : "bg-stitch-emerald-bg text-stitch-emerald"
              }`}
            >
              {pendingCount} {pendingCount === 1 ? "Item" : "Items"} Requiring Review
            </span>
          </div>
          <p className="mt-1 max-w-2xl text-xs text-muted-foreground">
            Inbound messages parsed via Gmail API where matching confidence is ambiguous or multiple
            active roles match the sender. Review and manually link to update the timeline.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 rounded text-xs"
          disabled={syncGmail.isPending || gmail?.status !== "connected"}
          onClick={() => syncGmail.mutate()}
        >
          {syncGmail.isPending ? (
            <Spinner className="size-3.5" />
          ) : (
            <RefreshCw className="size-3.5" />
          )}
          Re-scan Mailbox
        </Button>
      </div>

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded border border-border/70 bg-card p-3.5">
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            In Review
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums text-stitch-red">
              {pendingCount}
            </span>
            <span className="text-xs text-muted-foreground">manual triage</span>
          </div>
          <div className="mt-2.5 h-1 w-full rounded-full bg-surface-high">
            <div
              className="h-full rounded-full bg-destructive"
              style={{ width: pendingCount > 0 ? "35%" : "0%" }}
            />
          </div>
        </div>

        <div className="rounded border border-border/70 bg-card p-3.5">
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Gmail Poller
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-lg font-semibold capitalize text-foreground">
              {gmail?.status ?? "disconnected"}
            </span>
          </div>
          <p className="mt-1 font-mono text-[11px] text-muted-foreground">
            {gmail?.last_synced_at ? `Last: ${formatDate(gmail.last_synced_at)}` : "Not synced yet"}
          </p>
        </div>

        <div className="rounded border border-border/70 bg-card p-3.5">
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Target Applications
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums text-stitch-blue">
              {apps?.total ?? 0}
            </span>
            <span className="text-xs text-muted-foreground">available</span>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">Ready for linking</p>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded border border-border/70 bg-surface-subtle p-2.5">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="h-8 bg-card pl-8 text-xs"
            placeholder="Filter by subject, sender, or event type..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <span className="font-mono text-[11px] text-muted-foreground">
          Showing {filteredEmails.length} of {pendingCount} queued
        </span>
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded border border-stitch-blue/20 bg-surface-low px-3.5 py-2.5 text-xs text-foreground">
        <div className="flex items-center gap-2">
          <Sparkles className="size-3.5 shrink-0 text-stitch-blue" />
          <span>
            <strong>Gmail Auto-Linker active:</strong> Uncertain matches are routed here instead of
            auto-attaching to the wrong application.
          </span>
        </div>
        <Link
          to="/integrations"
          className="font-medium text-stitch-blue hover:underline"
        >
          Integration Settings →
        </Link>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-4">
          {Array.from({ length: 2 }).map((_, idx) => (
            <Card key={idx} className="border-border/70 shadow-none">
              <CardContent className="flex flex-col gap-3 p-5">
                <Skeleton className="h-5 w-64" />
                <Skeleton className="h-20 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : !filteredEmails.length ? (
        <Card className="border-border/70 shadow-none">
          <CardContent className="flex flex-col items-center justify-center gap-2.5 py-14 text-center">
            <div className="flex size-10 items-center justify-center rounded bg-stitch-emerald-bg/60 text-stitch-emerald">
              <CheckCircle2 className="size-5" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              {pendingCount === 0
                ? "No uncertain emails waiting for review"
                : "No queued emails match your filter"}
            </p>
            <p className="max-w-md text-xs text-muted-foreground">
              High-confidence Gmail updates are automatically attached to your applications. Any
              ambiguous threads will appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <StaggerGrid className="flex flex-col gap-4">
          {filteredEmails.map((email) => {
            const chosenApp = selectedApps[email.id] ?? "";
            const senderName = (email.sender ?? "Unknown").split("<")[0].trim() || "Unknown";
            const initials = senderName.slice(0, 2).toUpperCase();
            return (
              <StaggerItem key={email.id}>
                <Card className="overflow-hidden border-border/70 shadow-none transition-colors hover:border-foreground/25">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-surface-subtle px-5 py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {email.detected_type && (
                        <Badge className="rounded bg-stitch-blue text-[11px] font-medium capitalize text-white">
                          {email.detected_type.replace("_", " ")}
                        </Badge>
                      )}
                      {email.confidence !== null && !Number.isNaN(Number(email.confidence)) && (
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <Info className="size-3.5 text-stitch-blue" />
                          <strong className="font-mono text-foreground">
                            {Math.round(Number(email.confidence) * 100)}%
                          </strong>{" "}
                          Match Score
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                      <Clock className="size-3" />
                      {formatDate(email.received_at)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12">
                    <div className="flex flex-col gap-3 p-5 lg:col-span-8">
                      <div className="flex items-start gap-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded bg-primary font-mono text-xs font-semibold text-primary-foreground">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            <span className="font-semibold text-foreground">{senderName}</span>
                            {email.sender && (
                              <span className="truncate font-mono text-[11px] text-muted-foreground">
                                {email.sender}
                              </span>
                            )}
                          </div>
                          <h3 className="mt-0.5 text-sm font-semibold text-foreground">
                            {email.subject ?? "(No subject)"}
                          </h3>
                        </div>
                      </div>

                      {email.extracted_data?.snippet && (
                        <div className="rounded border border-border/50 bg-surface-low/65 p-3.5 text-xs italic leading-relaxed text-muted-foreground">
                          &ldquo;{email.extracted_data.snippet}&rdquo;
                        </div>
                      )}

                      {email.detected_type && (
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                            Detected:
                          </span>
                          <span className="rounded bg-stitch-blue-bg/60 px-2 py-0.5 font-mono text-stitch-blue">
                            {email.detected_type}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col justify-between gap-3 border-t border-border/60 bg-surface-low/55 p-5 lg:col-span-4 lg:border-t-0 lg:border-l">
                      <div className="flex flex-col gap-2">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Select Target Application
                        </span>
                        <Select
                          value={chosenApp}
                          onValueChange={(val) => {
                            if (val) setSelectedApps((prev) => ({ ...prev, [email.id]: val }));
                          }}
                        >
                          <SelectTrigger className="h-9 w-full bg-card text-xs">
                            <SelectValue placeholder="Choose application..." />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              {apps?.items.map((a) => (
                                <SelectItem key={a.id} value={a.id} className="text-xs">
                                  {a.company?.name ? `${a.company.name} — ` : ""}
                                  {a.job.title}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                        <p className="text-[11px] leading-relaxed text-muted-foreground">
                          Linking records this email event on the selected application timeline.
                        </p>
                      </div>

                      <div className="flex flex-col gap-2">
                        <Button
                          size="sm"
                          className="h-9 w-full text-xs"
                          disabled={!chosenApp || matchEmail.isPending}
                          onClick={() =>
                            matchEmail.mutate({
                              emailId: email.id,
                              applicationId: chosenApp,
                              confirm: true,
                            })
                          }
                        >
                          {matchEmail.isPending && <Spinner data-icon="inline-start" />}
                          Link &amp; Confirm Status
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 w-full bg-card text-xs"
                          disabled={ignoreEmail.isPending}
                          onClick={() => ignoreEmail.mutate(email.id)}
                        >
                          Ignore &amp; Dismiss
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      )}
    </PageContainer>
  );
}
