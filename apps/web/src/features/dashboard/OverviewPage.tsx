import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import {
  Activity,
  Award,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Plus,
  Sparkles,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { StaggerGrid, StaggerItem } from "@/components/shared/MotionPrimitives";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser } from "@/lib/auth";
import { cn, formatDate } from "@/lib/utils";
import {
  useApplicationTrends,
  useOverviewAnalytics,
  useReminders,
  useSourcePerformance,
} from "../applications/api";
import { JobFormModal } from "../jobs/JobFormModal";

export function OverviewPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const { data: user } = useCurrentUser();
  const { data: overview, isLoading, isError } = useOverviewAnalytics();
  const { data: reminders, isLoading: remindersLoading } = useReminders();
  const { data: trends, isLoading: trendsLoading } = useApplicationTrends("week");
  const { data: sources, isLoading: sourcesLoading } = useSourcePerformance();

  const metrics = [
    {
      label: "Total Applications",
      value: overview?.total_applications ?? 0,
      icon: Briefcase,
      accent: "bg-indigo-500/12 text-indigo-600 dark:text-indigo-400",
      border: "hover:border-indigo-500/40",
    },
    {
      label: "Active",
      value: overview?.active_applications ?? 0,
      icon: Activity,
      accent: "bg-cyan-500/12 text-cyan-600 dark:text-cyan-400",
      border: "hover:border-cyan-500/40",
    },
    {
      label: "Interviews",
      value: overview?.interviews ?? 0,
      icon: CheckCircle2,
      accent: "bg-violet-500/12 text-violet-600 dark:text-violet-400",
      border: "hover:border-violet-500/40",
    },
    {
      label: "Offers",
      value: overview?.offers ?? 0,
      icon: Award,
      accent: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
      border: "hover:border-emerald-500/40",
    },
    {
      label: "Rejections",
      value: overview?.rejections ?? 0,
      icon: XCircle,
      accent: "bg-rose-500/12 text-rose-600 dark:text-rose-400",
      border: "hover:border-rose-500/40",
    },
    {
      label: "Response Rate",
      value: overview ? `${Math.round(overview.response_rate * 100)}%` : "0%",
      icon: TrendingUp,
      accent: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
      border: "hover:border-amber-500/40",
    },
  ];

  const maxTrend = Math.max(1, ...(trends?.map((t) => t.count) ?? [1]));
  const total = overview?.total_applications ?? 0;
  const pipelineSegments = [
    { label: "Active", count: overview?.active_applications ?? 0, color: "bg-cyan-500" },
    { label: "Interviews", count: overview?.interviews ?? 0, color: "bg-violet-500" },
    { label: "Offers", count: overview?.offers ?? 0, color: "bg-emerald-500" },
    { label: "Rejections", count: overview?.rejections ?? 0, color: "bg-rose-500" },
  ];
  const firstName = user?.name?.split(" ")[0] ?? "there";

  return (
    <PageContainer title="Overview">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-primary/20 bg-gradient-to-r from-primary/8 via-chart-2/6 to-transparent p-5">
        <div className="flex flex-col gap-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
            <Sparkles className="size-3.5" />
            <span>Job Search Command Center</span>
          </div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
            Welcome back, {firstName}
          </h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Track your pipeline momentum, upcoming follow-ups, and automated email updates.
          </p>
        </div>
        <Button
          onClick={() => setModalOpen(true)}
          className="bg-gradient-to-r from-primary to-chart-1 shadow-sm shadow-primary/20"
        >
          <Plus data-icon="inline-start" />
          Quick Add Job
        </Button>
      </div>

      {isError && (
        <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load overview metrics.
        </div>
      )}

      <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {metrics.map(({ label, value, icon: Icon, accent, border }) => (
          <StaggerItem key={label}>
            <Card className={cn("h-full transition-all duration-200 hover:shadow-md", border)}>
              <CardContent className="flex flex-col gap-3 py-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">{label}</span>
                  <div className={cn("flex size-7 items-center justify-center rounded-lg", accent)}>
                    <Icon className="size-3.5" />
                  </div>
                </div>
                {isLoading ? (
                  <Skeleton className="h-8 w-14" />
                ) : (
                  <p className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                    {value}
                  </p>
                )}
              </CardContent>
            </Card>
          </StaggerItem>
        ))}
      </StaggerGrid>

      {total > 0 && (
        <Card className="mt-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Pipeline Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
              {pipelineSegments.map((seg) =>
                seg.count > 0 ? (
                  <motion.div
                    key={seg.label}
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(4, Math.round((seg.count / total) * 100))}%` }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className={cn("h-full", seg.color)}
                    title={`${seg.label}: ${seg.count}`}
                  />
                ) : null,
              )}
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
              {pipelineSegments.map((seg) => (
                <span key={seg.label} className="inline-flex items-center gap-1.5">
                  <span className={cn("size-2 rounded-full", seg.color)} />
                  <span>{seg.label}:</span>
                  <span className="font-medium tabular-nums text-foreground">{seg.count}</span>
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-4/6" />
              </div>
            ) : !overview?.recent_activity.length ? (
              <p className="text-sm text-muted-foreground">No recent application events yet.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {overview.recent_activity.map((event) => (
                  <li key={event.id} className="flex items-center justify-between gap-3 text-sm">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="size-2 shrink-0 rounded-full bg-primary" />
                      <Link
                        to={`/applications/${event.application_id}`}
                        className="truncate font-medium text-foreground hover:text-primary hover:underline"
                      >
                        {event.title}
                      </Link>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatDate(event.occurred_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Upcoming Follow-ups</CardTitle>
            <CalendarClock className="size-4 text-primary" />
          </CardHeader>
          <CardContent>
            {remindersLoading ? (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            ) : !reminders?.length ? (
              <p className="text-sm text-muted-foreground">No upcoming follow-up reminders.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {reminders.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 text-sm">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="size-2 shrink-0 rounded-full bg-amber-500" />
                      <Link
                        to={`/applications/${r.application_id}`}
                        className="truncate font-medium text-foreground hover:text-primary hover:underline"
                      >
                        {r.title}
                      </Link>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatDate(r.remind_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Weekly Application Trends</CardTitle>
          </CardHeader>
          <CardContent>
            {trendsLoading ? (
              <div className="flex flex-col gap-2.5">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-4/5" />
                <Skeleton className="h-3 w-3/5" />
              </div>
            ) : !trends?.length ? (
              <p className="text-sm text-muted-foreground">No trend data yet.</p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {trends.slice(-8).map((pt) => (
                  <div key={pt.period} className="flex items-center gap-3 text-xs">
                    <span className="w-20 text-muted-foreground tabular-nums">{pt.period}</span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.round((pt.count / maxTrend) * 100)}%` }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        className="h-full rounded-full bg-gradient-to-r from-primary to-chart-2"
                      />
                    </div>
                    <span className="w-6 text-right font-medium tabular-nums text-foreground">
                      {pt.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Source Performance</CardTitle>
          </CardHeader>
          <CardContent>
            {sourcesLoading ? (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ) : !sources?.length ? (
              <p className="text-sm text-muted-foreground">No source metrics yet.</p>
            ) : (
              <div className="flex flex-col gap-3 text-sm">
                {sources.map((s) => (
                  <div
                    key={s.source}
                    className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/30 px-3 py-2"
                  >
                    <span className="font-medium capitalize text-foreground">
                      {s.source.replace("_", " ")}
                    </span>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {s.total} apps · {s.interviews} interviews ·{" "}
                      <span className="font-medium text-primary">
                        {Math.round(s.response_rate * 100)}% resp
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <JobFormModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </PageContainer>
  );
}
