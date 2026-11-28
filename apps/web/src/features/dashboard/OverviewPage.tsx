import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  const { data: reminders } = useReminders();
  const { data: trends } = useApplicationTrends("week");
  const { data: sources } = useSourcePerformance();

  const metrics = [
    { label: "Total Applications", value: overview?.total_applications ?? 0 },
    { label: "Active", value: overview?.active_applications ?? 0 },
    { label: "Interviews", value: overview?.interviews ?? 0 },
    { label: "Offers", value: overview?.offers ?? 0 },
    { label: "Rejections", value: overview?.rejections ?? 0 },
    {
      label: "Response Rate",
      value: overview ? `${Math.round(overview.response_rate * 100)}%` : "0%",
    },
  ];

  return (
    <PageContainer
      title="Overview"
      actions={
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Quick Add Job
        </Button>
      }
    >
      {isError && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Failed to load overview metrics.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {metrics.map((m) => (
          <Card key={m.label}>
            <CardContent className="py-4">
              <p className="text-xs font-medium text-slate-500">{m.label}</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">
                {isLoading ? "…" : m.value}
              </p>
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
            {!overview?.recent_activity.length ? (
              <p className="text-sm text-slate-500">No recent application events yet.</p>
            ) : (
              <ul className="space-y-3">
                {overview.recent_activity.map((event) => (
                  <li key={event.id} className="flex items-center justify-between text-sm">
                    <Link
                      to={`/applications/${event.application_id}`}
                      className="font-medium text-slate-800 hover:underline"
                    >
                      {event.title}
                    </Link>
                    <span className="text-xs text-slate-500">{formatDate(event.occurred_at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming Follow-ups</CardTitle>
          </CardHeader>
          <CardContent>
            {!reminders?.length ? (
              <p className="text-sm text-slate-500">No upcoming follow-up reminders.</p>
            ) : (
              <ul className="space-y-3">
                {reminders.map((r) => (
                  <li key={r.id} className="flex items-center justify-between text-sm">
                    <Link
                      to={`/applications/${r.application_id}`}
                      className="font-medium text-slate-800 hover:underline"
                    >
                      {r.title}
                    </Link>
                    <span className="text-xs text-slate-500">{formatDate(r.remind_at)}</span>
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
            {!trends?.length ? (
              <p className="text-sm text-slate-500">No trend data yet.</p>
            ) : (
              <div className="space-y-2">
                {trends.slice(-8).map((pt) => (
                  <div key={pt.period} className="flex items-center gap-3 text-xs">
                    <span className="w-20 text-slate-600">{pt.period}</span>
                    <div className="h-2.5 flex-1 rounded bg-slate-100">
                      <div
                        className="h-2.5 rounded bg-slate-900"
                        style={{ width: `${Math.min(100, pt.count * 15)}%` }}
                      />
                    </div>
                    <span className="w-6 text-right font-medium text-slate-900">{pt.count}</span>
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
            {!sources?.length ? (
              <p className="text-sm text-slate-500">No source metrics yet.</p>
            ) : (
              <div className="space-y-2 text-sm">
                {sources.map((s) => (
                  <div key={s.source} className="flex items-center justify-between">
                    <span className="font-medium text-slate-800">
                      {s.source.replace("_", " ")}
                    </span>
                    <span className="text-xs text-slate-600">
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
