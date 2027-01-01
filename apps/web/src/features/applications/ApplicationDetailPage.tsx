import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import {
  CalendarClock,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Mail,
  MapPin,
  Plus,
  User,
} from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/utils";
import { InterviewPrepCard } from "./InterviewPrepCard";
import { TailorGoogleDocCard } from "./TailorGoogleDocCard";
import {
  useApplicationDetail,
  useApplicationEvents,
  useApplicationStatusHistory,
  useCreateReminder,
  useReminders,
  useUpdateApplication,
} from "./api";
import { APPLICATION_STATUSES, StatusBadge } from "./StatusBadge";

export function ApplicationDetailPage() {
  const { applicationId = "" } = useParams();
  const { data: app, isLoading, isError } = useApplicationDetail(applicationId);
  const { data: events } = useApplicationEvents(applicationId);
  const {
    data: statusHistory,
    isLoading: isStatusHistoryLoading,
    isError: isStatusHistoryError,
  } = useApplicationStatusHistory(applicationId);
  const { data: allReminders } = useReminders();
  const updateApp = useUpdateApplication(applicationId);
  const createReminder = useCreateReminder(applicationId);

  const [notesDraft, setNotesDraft] = useState<string | null>(null);
  const [recruiterNameDraft, setRecruiterNameDraft] = useState<string | null>(null);
  const [recruiterEmailDraft, setRecruiterEmailDraft] = useState<string | null>(null);
  const [remTitle, setRemTitle] = useState("");
  const [remDate, setRemDate] = useState("");
  const [specExpanded, setSpecExpanded] = useState(false);

  if (isLoading) {
    return (
      <PageContainer>
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-6 lg:col-span-8">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
          <div className="flex flex-col gap-6 lg:col-span-4">
            <Skeleton className="h-52 w-full" />
            <Skeleton className="h-44 w-full" />
          </div>
        </div>
      </PageContainer>
    );
  }

  if (isError || !app) {
    return (
      <PageContainer>
        <div className="rounded border border-destructive/30 bg-stitch-red-bg/40 p-4 text-sm text-stitch-red">
          Application not found.
        </div>
      </PageContainer>
    );
  }

  const companyName = app.company?.name ?? "Unknown Company";
  const initials = companyName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const salaryText =
    app.job.salary_min || app.job.salary_max
      ? `${app.job.salary_currency ?? ""} ${app.job.salary_min ?? ""}${app.job.salary_min && app.job.salary_max ? " – " : ""}${app.job.salary_max ?? ""}`.trim()
      : "Not specified";

  const appReminders = (allReminders ?? []).filter((r) => r.application_id === app.id);

  async function handleSaveDetails(e: FormEvent) {
    e.preventDefault();
    await updateApp.mutateAsync({
      notes: notesDraft ?? app?.notes ?? undefined,
      recruiter_name: recruiterNameDraft ?? app?.recruiter_name ?? null,
      recruiter_email: recruiterEmailDraft ?? app?.recruiter_email ?? null,
    });
    setNotesDraft(null);
    setRecruiterNameDraft(null);
    setRecruiterEmailDraft(null);
  }

  function handleAppendNotes(prepText: string) {
    const existing = notesDraft ?? app?.notes ?? "";
    const updated = existing ? `${existing}\n\n${prepText}` : prepText;
    setNotesDraft(updated);
    updateApp.mutate({ notes: updated });
  }

  async function handleAddReminder(e: FormEvent) {
    e.preventDefault();
    if (!remTitle.trim() || !remDate) return;
    await createReminder.mutateAsync({
      title: remTitle.trim(),
      remind_at: new Date(remDate).toISOString(),
    });
    setRemTitle("");
    setRemDate("");
  }

  return (
    <PageContainer>
      <div className="mb-4 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Link to="/applications" className="hover:text-foreground hover:underline">
          Applications
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="font-mono">{app.id.slice(0, 8)}</span>
        <ChevronRight className="size-3.5" />
        <span className="truncate font-medium text-foreground">
          {companyName} — {app.job.title}
        </span>
      </div>

      <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex size-12 shrink-0 items-center justify-center rounded border border-border/70 bg-surface-low font-mono text-base font-semibold text-foreground">
            {initials || "?"}
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                {app.job.title}
              </h1>
              <span className="rounded bg-stitch-blue-bg px-2 py-0.5 text-xs font-medium text-stitch-blue">
                {companyName}
              </span>
              {app.job.job_url && (
                <a
                  href={app.job.job_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground hover:underline"
                >
                  Original listing
                  <ExternalLink className="size-3" />
                </a>
              )}
            </div>
            <p className="font-mono text-[11px] text-muted-foreground">
              Applied {formatDate(app.applied_at)} · ID: {app.id.slice(0, 12)}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-start gap-1.5 md:items-end">
          <Select
            value={app.status}
            onValueChange={(val) => {
              if (val) updateApp.mutate({ status: val });
            }}
          >
            <SelectTrigger className="h-9 w-52 border-transparent bg-stitch-blue font-medium text-white capitalize hover:opacity-95">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {APPLICATION_STATUSES.map((s) => (
                  <SelectItem key={s} value={s} className="capitalize">
                    {s.replace("_", " ")}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <span className="text-[11px] text-muted-foreground">
            Status change records an immutable event &amp; queues Sheets sync
          </span>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 rounded border border-border/70 bg-card p-4 lg:grid-cols-4">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Target Compensation
          </span>
          <span className="font-mono text-xs font-medium text-foreground">{salaryText}</span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Workplace Arrangement
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground">
            <MapPin className="size-3.5 text-muted-foreground" />
            {[app.job.location, app.job.workplace_type].filter(Boolean).join(" · ") || "Not specified"}
          </span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Origination / Source
          </span>
          <span className="text-xs font-medium capitalize text-foreground">
            {app.source.replace("_", " ")}
          </span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Current Stage
          </span>
          <div>
            <StatusBadge status={app.status} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          <Card className="border-border/70 shadow-none">
            <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 pb-3">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider">
                Editable Field Controls &amp; Focus Context
              </CardTitle>
              <span className="font-mono text-[11px] text-muted-foreground">
                Updated {formatDate(app.last_activity_at)}
              </span>
            </CardHeader>
            <CardContent className="pt-4">
              <form onSubmit={handleSaveDetails} className="flex flex-col gap-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-[11px] font-medium text-muted-foreground">
                      Recruiter / Primary Point of Contact
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        className="pl-8 text-xs"
                        placeholder="Jane Doe"
                        value={recruiterNameDraft ?? app.recruiter_name ?? ""}
                        onChange={(e) => setRecruiterNameDraft(e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[11px] font-medium text-muted-foreground">
                      Point of Contact Email
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        type="email"
                        className="pl-8 text-xs"
                        placeholder="jane@company.com"
                        value={recruiterEmailDraft ?? app.recruiter_email ?? ""}
                        onChange={(e) => setRecruiterEmailDraft(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      Active Notes, Preparation &amp; Next Steps
                    </label>
                    <span className="text-[10px] text-muted-foreground">Synced to workspace</span>
                  </div>
                  <Textarea
                    rows={4}
                    className="text-xs leading-relaxed"
                    placeholder="Add interview prep notes, recruiter feedback, or next steps..."
                    value={notesDraft ?? app.notes ?? ""}
                    onChange={(e) => setNotesDraft(e.target.value)}
                  />
                </div>

                <div className="flex items-center justify-end border-t border-border/60 pt-3">
                  <Button
                    type="submit"
                    size="sm"
                    disabled={
                      updateApp.isPending ||
                      (notesDraft === null &&
                        recruiterNameDraft === null &&
                        recruiterEmailDraft === null)
                    }
                  >
                    {updateApp.isPending && <Spinner data-icon="inline-start" />}
                    Save Changes
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {app.job_description && (
            <Card className="border-border/70 shadow-none">
              <button
                type="button"
                onClick={() => setSpecExpanded((prev) => !prev)}
                className="flex w-full items-center justify-between px-5 py-3.5 text-left transition-colors hover:bg-surface-subtle"
              >
                <span className="text-xs font-semibold uppercase tracking-wider text-foreground">
                  Job Posting Specification
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  {specExpanded ? "Collapse" : "Expand"}
                  <ChevronDown
                    className={`size-4 transition-transform ${specExpanded ? "rotate-180" : ""}`}
                  />
                </span>
              </button>
              {specExpanded && (
                <CardContent className="border-t border-border/60 pt-4">
                  <p className="whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground">
                    {app.job_description}
                  </p>
                </CardContent>
              )}
            </Card>
          )}

          <InterviewPrepCard
            roleTitle={app.job.title}
            companyName={companyName}
            jobDescription={app.job_description}
            candidateNotes={notesDraft ?? app.notes}
            onAppendNotes={handleAppendNotes}
          />

          <TailorGoogleDocCard
            applicationId={app.id}
            roleTitle={app.job.title}
            companyName={companyName}
            jobDescription={app.job_description}
          />

          <Card className="border-border/70 shadow-none">
            <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 pb-3">
              <CardTitle className="text-[15px] font-semibold">
                Status History
              </CardTitle>
              <span className="font-mono text-[11px] text-muted-foreground">
                {statusHistory?.length ?? 0} Transitions
              </span>
            </CardHeader>
            <CardContent className="pt-5">
              {isStatusHistoryLoading ? (
                <p className="text-xs text-muted-foreground">Loading status history...</p>
              ) : isStatusHistoryError ? (
                <p className="text-xs text-destructive">Failed to load status history.</p>
              ) : !statusHistory?.length ? (
                <p className="text-xs text-muted-foreground">No status changes recorded yet.</p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {statusHistory.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 px-3 py-2"
                    >
                      <div className="flex items-center gap-2">
                        <StatusBadge status={item.from_status} />
                        <span className="text-xs text-muted-foreground">→</span>
                        <StatusBadge status={item.to_status} />
                      </div>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {formatDate(item.changed_at)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-none">
            <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 pb-3">
              <CardTitle className="text-[15px] font-semibold">
                Application Event Horizon
              </CardTitle>
              <span className="font-mono text-[11px] text-muted-foreground">
                {events?.length ?? 0} Recorded Milestones
              </span>
            </CardHeader>
            <CardContent className="pt-5">
              {!events?.length ? (
                <p className="text-xs text-muted-foreground">No events recorded yet.</p>
              ) : (
                <ul className="relative flex flex-col gap-5 border-l border-border pl-5">
                  {events.map((ev, idx) => (
                    <li key={ev.id} className="relative">
                      <span
                        className={`absolute -left-[25px] top-1 size-2.5 rounded-full ring-4 ring-background ${
                          idx === 0 ? "bg-stitch-blue" : "bg-stitch-emerald-dot"
                        }`}
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-foreground">{ev.title}</span>
                          <span className="rounded bg-stitch-blue-bg/60 px-1.5 py-0.5 text-[10px] font-medium capitalize text-stitch-blue">
                            {ev.event_type.replace("_", " ")}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {formatDate(ev.occurred_at)}
                        </span>
                      </div>
                      {ev.description && (
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {ev.description}
                        </p>
                      )}
                      <span className="mt-2 inline-block rounded bg-surface-subtle px-2 py-0.5 font-mono text-[10px] capitalize text-muted-foreground">
                        Source: {ev.source.replace("_", " ")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6 lg:col-span-4">
          <Card className="border-border/70 shadow-none">
            <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <CalendarClock className="size-4 text-foreground" />
                <CardTitle className="text-xs font-semibold uppercase tracking-wider">
                  Action Reminder
                </CardTitle>
              </div>
              <span className="text-[11px] text-muted-foreground">Follow-up</span>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <form onSubmit={handleAddReminder} className="flex flex-col gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                    Reminder Title
                  </label>
                  <Input
                    className="text-xs"
                    placeholder="Follow up with recruiter"
                    value={remTitle}
                    onChange={(e) => setRemTitle(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                    Scheduled Trigger Date &amp; Time
                  </label>
                  <Input
                    type="datetime-local"
                    className="text-xs"
                    value={remDate}
                    onChange={(e) => setRemDate(e.target.value)}
                    required
                  />
                </div>
                <Button
                  type="submit"
                  size="sm"
                  variant="secondary"
                  className="w-full gap-1.5 text-xs"
                  disabled={createReminder.isPending}
                >
                  {createReminder.isPending ? (
                    <Spinner data-icon="inline-start" />
                  ) : (
                    <Plus className="size-3.5" />
                  )}
                  Schedule Follow-up
                </Button>
              </form>

              {appReminders.length > 0 && (
                <div className="border-t border-border/60 pt-3">
                  <span className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Active Queue
                  </span>
                  <div className="flex flex-col gap-2">
                    {appReminders.map((r) => (
                      <div key={r.id} className="rounded bg-surface-subtle p-2.5 text-xs">
                        <div className="font-medium text-foreground">{r.title}</div>
                        <div className="mt-1 font-mono text-[10px] text-muted-foreground">
                          {formatDate(r.remind_at)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-none">
            <CardHeader className="border-b border-border/60 pb-3">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider">
                Record Metadata
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5 pt-4 text-xs">
              <div className="flex items-center justify-between rounded bg-surface-subtle px-3 py-2">
                <span className="text-muted-foreground">Origin</span>
                <span className="font-mono capitalize text-foreground">
                  {app.source.replace("_", " ")}
                </span>
              </div>
              <div className="flex items-center justify-between rounded bg-surface-subtle px-3 py-2">
                <span className="text-muted-foreground">External Ref</span>
                <span className="font-mono text-foreground">{app.external_reference ?? "—"}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
