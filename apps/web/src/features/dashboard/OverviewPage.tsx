import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  Award,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Plus,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/utils";
import {
  useApplicationTrends,
  useOverviewAnalytics,
  useReminders,
  useSourcePerformance,
} from "../applications/api";
import { JobFormModal } from "../jobs/JobFormModal";

export function OverviewPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const { data: overview, isLoading, isError } = useOverviewAnalytics();
  const { data: reminders, isLoading: remindersLoading } = useReminders();
  const { data: trends, isLoading: trendsLoading } = useApplicationTrends("week");
  const { data: sources, isLoading: sourcesLoading } = useSourcePerformance();

  const metrics = [
    { label: "Total Applications", value: overview?.total_applications ?? 0, icon: Briefcase },
    { label: "Active", value: overview?.active_applications ?? 0, icon: Activity },
    { label: "Interviews", value: overview?.interviews ?? 0, icon: CheckCircle2 },
    { label: "Offers", value: overview?.offers ?? 0, icon: Award },
    { label: "Rejections", value: overview?.rejections ?? 0, icon: XCircle },
    {
      label: "Response Rate",
      value: overview ? `${Math.round(overview.response_rate * 100)}%` : "0%",
      icon: TrendingUp,
    },
  ];

  const maxTrend = Math.max(1, ...(trends?.map((t) => t.count) ?? [1]));

  return (
    <PageContainer
      title="Overview"
      actions={
        <Button onClick={() => setModalOpen(true)}>
          <Plus data-icon="inline-start" />
          Quick Add Job
        </Button>
      }
    >
      {isError && (
        <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load overview metrics.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {metrics.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="transition-colors hover:border-primary/40">
            <CardContent className="flex flex-col gap-2 py-4">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-xs font-medium">{label}</span>
                <Icon className="size-3.5" />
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
        ))}
      </div>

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
                    <Link
                      to={`/applications/${event.application_id}`}
                      className="truncate font-medium text-foreground hover:text-primary hover:underline"
                    >
                      {event.title}
                    </Link>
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
            <CalendarClock className="size-4 text-muted-foreground" />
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
                    <Link
                      to={`/applications/${r.application_id}`}
                      className="truncate font-medium text-foreground hover:text-primary hover:underline"
                    >
                      {r.title}
                    </Link>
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
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${Math.round((pt.count / maxTrend) * 100)}%` }}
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
                  <div key={s.source} className="flex items-center justify-between">
                    <span className="font-medium capitalize text-foreground">
                      {s.source.replace("_", " ")}
                    </span>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {s.total} apps · {s.interviews} interviews · {Math.round(s.response_rate * 100)}% resp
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
