import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import {
  ArrowRight,
  CheckCircle2,
  Mail,
  Plus,
  RefreshCw,
} from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { StaggerGrid, StaggerItem } from "@/components/shared/MotionPrimitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/utils";
import {
  useApplications,
  useApplicationTrends,
  useOverviewAnalytics,
  useReminders,
} from "../applications/api";
import { StatusBadge } from "../applications/StatusBadge";
import { useIgnoreEmail, useReviewEmails } from "../email-review/api";
import { useIntegrations } from "../integrations/api";
import { JobFormModal } from "../jobs/JobFormModal";

export function OverviewPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const { data: overview, isLoading, isError } = useOverviewAnalytics();
  const { data: reminders, isLoading: remindersLoading } = useReminders();
  const { data: trends, isLoading: trendsLoading } = useApplicationTrends("week");
  const { data: appsData, isLoading: appsLoading } = useApplications({ page: 1 });
  const { data: reviewEmails } = useReviewEmails();
  const { data: integrations } = useIntegrations();
  const ignoreEmail = useIgnoreEmail();

  const total = overview?.total_applications ?? 0;
  const active = overview?.active_applications ?? 0;
  const interviews = overview?.interviews ?? 0;
  const offers = overview?.offers ?? 0;
  const rejections = overview?.rejections ?? 0;
  const responseRate = overview ? Math.round(overview.response_rate * 100) : 0;

  const recentApps = appsData?.items.slice(0, 5) ?? [];
  const topReviewEmail = reviewEmails?.[0];
  const latestSync = integrations?.find((i) => i.last_synced_at)?.last_synced_at;

  const metrics = [
    {
      label: "Total Applications",
      value: total,
      badge: `${total} logged`,
      badgeClass: "bg-stitch-emerald-bg text-stitch-emerald",
      sub: "All tracked roles",
    },
    {
      label: "Active Pipeline",
      value: active,
      badge: "In progress",
      badgeClass: "bg-transparent text-stitch-blue",
      sub: total > 0 ? `${Math.round((active / total) * 100)}% progressing` : "0% progressing",
    },
    {
      label: "Interviews",
      value: interviews,
      badge: interviews > 0 ? "Active loops" : "None yet",
      badgeClass: "bg-stitch-blue-bg text-stitch-blue",
      sub: "Technical & recruiter rounds",
    },
    {
      label: "Offers",
      value: offers,
      badge: offers > 0 ? "Extended" : "Pending",
      badgeClass: "bg-stitch-emerald-bg text-stitch-emerald",
      sub: offers > 0 ? "Review offer terms" : "No offers extended yet",
    },
    {
      label: "Response Rate",
      value: `${responseRate}%`,
      badge: "Inbound",
      badgeClass: "bg-transparent text-muted-foreground",
      sub: "Employer reply ratio",
    },
    {
      label: "Rejections",
      value: rejections,
      badge: "Closure",
      badgeClass: "bg-transparent text-muted-foreground",
      sub: total > 0 ? `${Math.round((rejections / total) * 100)}% closure rate` : "0% closure rate",
    },
  ];

  const recentTrends = trends?.slice(-6) ?? [];
  const maxTrend = Math.max(1, ...recentTrends.map((t) => t.count));
  const avgTrend =
    recentTrends.length > 0
      ? (recentTrends.reduce((sum, t) => sum + t.count, 0) / recentTrends.length).toFixed(1)
      : "0.0";

  const funnelStages = [
    {
      label: "Ingested / Applied",
      count: total,
      pct: total > 0 ? 100 : 0,
      barClass: "bg-primary",
    },
    {
      label: "Active Pipeline",
      count: active,
      pct: total > 0 ? Math.round((active / total) * 100) : 0,
      barClass: "bg-stitch-blue",
    },
    {
      label: "Live Interviews",
      count: interviews,
      pct: total > 0 ? Math.round((interviews / total) * 100) : 0,
      barClass: "bg-chart-4",
    },
    {
      label: "Offer Extension",
      count: offers,
      pct: total > 0 ? Math.round((offers / total) * 100) : 0,
      barClass: "bg-stitch-emerald-dot",
    },
  ];

  return (
    <PageContainer>
      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Overview</h1>
          <p className="text-xs text-muted-foreground">
            Track your application pipeline, weekly submission trends, and upcoming follow-ups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {latestSync && (
            <Link
              to="/integrations"
              className="inline-flex h-8 items-center gap-1.5 rounded bg-surface-low px-2.5 font-mono text-[11px] text-muted-foreground transition-colors hover:bg-surface-container hover:text-foreground"
            >
              <RefreshCw className="size-3 text-stitch-emerald" />
              <span>Sync: {formatDate(latestSync)}</span>
            </Link>
          )}
          <Button size="sm" onClick={() => setModalOpen(true)} className="h-8 gap-1.5 rounded px-3 text-xs">
            <Plus className="size-3.5" />
            Log Application
          </Button>
        </div>
      </div>

      {isError && (
        <div className="mb-5 rounded border border-destructive/30 bg-stitch-red-bg/40 p-3.5 text-xs text-stitch-red">
          Failed to load overview metrics.
        </div>
      )}

      <StaggerGrid className="mb-6 grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6">
        {metrics.map((m) => (
          <StaggerItem key={m.label}>
            <div className="flex h-full flex-col justify-between rounded border border-border/60 bg-surface-low/65 p-3.5 transition-colors hover:bg-surface-low">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  {m.label}
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-medium ${m.badgeClass}`}
                >
                  {m.badge}
                </span>
              </div>
              <div className="mt-3">
                {isLoading ? (
                  <Skeleton className="h-7 w-14" />
                ) : (
                  <div className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                    {m.value}
                  </div>
                )}
                <div className="mt-0.5 truncate text-[11px] text-muted-foreground">{m.sub}</div>
              </div>
            </div>
          </StaggerItem>
        ))}
      </StaggerGrid>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-8">
          <Card className="border-border/70 shadow-none">
            <CardHeader className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-[15px] font-semibold">
                  Application Velocity &amp; Funnel Flow
                </CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Weekly submissions correlated against active pipeline conversion stages.
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-xs bg-stitch-blue" />
                  Weekly Submissions
                </span>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-12">
              <div className="rounded bg-surface-subtle p-4 md:col-span-6">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Weekly Submission Volume
                  </span>
                  <span className="font-mono text-[11px] text-foreground">Avg {avgTrend}/wk</span>
                </div>
                {trendsLoading ? (
                  <div className="flex h-36 items-end gap-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-24 flex-1" />
                    ))}
                  </div>
                ) : !recentTrends.length ? (
                  <div className="flex h-36 items-center justify-center text-xs text-muted-foreground">
                    No weekly trend data yet.
                  </div>
                ) : (
                  <div className="flex h-36 items-end justify-between gap-2.5 pt-4">
                    {recentTrends.map((pt, idx) => {
                      const heightPct = Math.max(12, Math.round((pt.count / maxTrend) * 100));
                      const isLatest = idx === recentTrends.length - 1;
                      return (
                        <div key={pt.period} className="flex flex-1 flex-col items-center gap-1.5">
                          <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                            {pt.count}
                          </span>
                          <div className="flex h-24 w-full max-w-10 items-end overflow-hidden rounded-t bg-surface-high/60">
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: `${heightPct}%` }}
                              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                              className={`w-full rounded-t ${isLatest ? "bg-primary" : "bg-stitch-blue"}`}
                            />
                          </div>
                          <span className="max-w-full truncate font-mono text-[10px] text-muted-foreground">
                            {pt.period.slice(-5)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex flex-col justify-between rounded bg-surface-subtle p-4 md:col-span-6">
                <div className="mb-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Pipeline Conversion Rate
                </div>
                <div className="flex flex-col gap-3">
                  {funnelStages.map((stage) => (
                    <div key={stage.label} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-foreground">{stage.label}</span>
                        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                          <strong className="text-foreground">{stage.count}</strong> ({stage.pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-high">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${stage.pct}%` }}
                          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                          className={`h-full rounded-full ${stage.barClass}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
                  <span>Overall offer conversion</span>
                  <span className="font-mono font-medium text-foreground">
                    {offers > 0 ? `1 : ${Math.max(1, Math.round(total / offers))}` : `0 / ${total}`}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-none">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div className="flex items-center gap-2">
                <CardTitle className="text-[15px] font-semibold">
                  Recent Active Applications
                </CardTitle>
                <span className="rounded bg-surface-container px-2 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                  {recentApps.length} Shown
                </span>
              </div>
              <Link
                to="/applications"
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                View all {total}
                <ArrowRight className="size-3.5" />
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-surface-subtle hover:bg-surface-subtle">
                      <TableHead className="text-[10px] uppercase tracking-wider">
                        Company &amp; Role
                      </TableHead>
                      <TableHead className="text-[10px] uppercase tracking-wider">Stage</TableHead>
                      <TableHead className="text-[10px] uppercase tracking-wider">
                        Compensation
                      </TableHead>
                      <TableHead className="text-[10px] uppercase tracking-wider">Updated</TableHead>
                      <TableHead className="text-right text-[10px] uppercase tracking-wider">
                        Quick Action
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {appsLoading ? (
                      Array.from({ length: 4 }).map((_, i) => (
                        <TableRow key={i}>
                          {Array.from({ length: 5 }).map((__, j) => (
                            <TableCell key={j}>
                              <Skeleton className="h-4 w-24" />
                            </TableCell>
                          ))}
                        </TableRow>
                      ))
                    ) : !recentApps.length ? (
                      <TableRow>
                        <TableCell colSpan={5} className="py-8 text-center text-xs text-muted-foreground">
                          No applications logged yet. Click &ldquo;Log Application&rdquo; to start.
                        </TableCell>
                      </TableRow>
                    ) : (
                      recentApps.map((app) => {
                        const companyName = app.company?.name ?? "Unknown";
                        const initials = companyName
                          .split(" ")
                          .map((p) => p[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase();
                        const salary =
                          app.job.salary_min || app.job.salary_max
                            ? `${app.job.salary_currency ?? ""} ${app.job.salary_min ?? ""}${app.job.salary_min && app.job.salary_max ? " – " : ""}${app.job.salary_max ?? ""}`.trim()
                            : "—";
                        return (
                          <TableRow key={app.id}>
                            <TableCell>
                              <div className="flex items-center gap-2.5">
                                <div className="flex size-8 shrink-0 items-center justify-center rounded bg-surface-low font-mono text-xs font-semibold text-foreground">
                                  {initials || "?"}
                                </div>
                                <div className="min-w-0">
                                  <div className="truncate text-xs font-semibold text-foreground">
                                    {companyName}
                                  </div>
                                  <div className="max-w-52 truncate text-[11px] text-muted-foreground">
                                    {app.job.title}
                                  </div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <StatusBadge status={app.status} />
                            </TableCell>
                            <TableCell className="font-mono text-xs text-foreground">
                              {salary}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {formatDate(app.last_activity_at)}
                            </TableCell>
                            <TableCell className="text-right">
                              <Link
                                to={`/applications/${app.id}`}
                                className="inline-flex items-center rounded bg-surface-low px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                              >
                                View Details
                              </Link>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-5 lg:col-span-4">
          <Card className="border-border/70 shadow-none">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div className="flex items-center gap-2">
                <Mail className="size-4 text-stitch-blue" />
                <CardTitle className="text-xs font-semibold uppercase tracking-wider">
                  Inbound Email Review
                </CardTitle>
              </div>
              {reviewEmails && reviewEmails.length > 0 && (
                <Badge className="rounded bg-stitch-red-bg text-[10px] font-medium text-stitch-red">
                  {reviewEmails.length} Action Required
                </Badge>
              )}
            </CardHeader>
            <CardContent>
              {!topReviewEmail ? (
                <div className="flex flex-col items-start gap-2 rounded bg-surface-subtle p-3.5 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1.5 font-medium text-foreground">
                    <CheckCircle2 className="size-3.5 text-stitch-emerald" />
                    <span>Inbox queue clear</span>
                  </div>
                  <span>No ambiguous recruiter emails waiting for manual review.</span>
                </div>
              ) : (
                <div className="flex flex-col gap-3 rounded bg-surface-subtle p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-foreground">
                      {topReviewEmail.sender ?? "Unknown sender"}
                    </span>
                    {topReviewEmail.detected_type && (
                      <span className="rounded bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                        {topReviewEmail.detected_type.replace("_", " ")}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-medium text-foreground">
                    {topReviewEmail.subject ?? "(No subject)"}
                  </p>
                  {topReviewEmail.extracted_data?.snippet && (
                    <p className="line-clamp-3 text-[11px] italic leading-relaxed text-muted-foreground">
                      &ldquo;{topReviewEmail.extracted_data.snippet}&rdquo;
                    </p>
                  )}
                  <div className="flex items-center gap-2 pt-1">
                    <Link to="/email-review" className="flex-1">
                      <Button size="sm" className="h-7 w-full text-xs">
                        Review &amp; Link
                      </Button>
                    </Link>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs"
                      disabled={ignoreEmail.isPending}
                      onClick={() => ignoreEmail.mutate(topReviewEmail.id)}
                    >
                      Dismiss
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-none">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider">
                Upcoming Follow-ups
              </CardTitle>
              <span className="font-mono text-[11px] text-muted-foreground">
                {reminders?.length ?? 0} Due
              </span>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {remindersLoading ? (
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-14 w-full" />
                  <Skeleton className="h-14 w-full" />
                </div>
              ) : !reminders?.length ? (
                <p className="rounded bg-surface-subtle p-3 text-xs text-muted-foreground">
                  No upcoming follow-up reminders scheduled.
                </p>
              ) : (
                reminders.slice(0, 4).map((r) => (
                  <Link
                    key={r.id}
                    to={`/applications/${r.application_id}`}
                    className="flex flex-col gap-1 rounded bg-surface-subtle p-3 transition-colors hover:bg-surface-low"
                  >
                    <span className="text-xs font-medium text-foreground">{r.title}</span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      Due {formatDate(r.remind_at)}
                    </span>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-none">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider">
                Recent System Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {isLoading ? (
                <Skeleton className="h-20 w-full" />
              ) : !overview?.recent_activity.length ? (
                <p className="text-xs text-muted-foreground">No recent activity recorded yet.</p>
              ) : (
                overview.recent_activity.slice(0, 4).map((event) => (
                  <Link
                    key={event.id}
                    to={`/applications/${event.application_id}`}
                    className="flex items-start gap-2.5 text-xs transition-colors hover:text-stitch-blue"
                  >
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-stitch-blue" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-foreground">{event.title}</p>
                      <p className="font-mono text-[10px] text-muted-foreground">
                        {formatDate(event.occurred_at)}
                      </p>
                    </div>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <JobFormModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </PageContainer>
  );
}
