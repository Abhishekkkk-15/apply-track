import { useState, type FormEvent } from "react";
import { useParams } from "react-router-dom";
import { PageContainer } from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/utils";
import {
  useApplicationDetail,
  useApplicationEvents,
  useCreateReminder,
  useUpdateApplication,
} from "./api";
import { APPLICATION_STATUSES, StatusBadge } from "./StatusBadge";

export function ApplicationDetailPage() {
  const { applicationId = "" } = useParams();
  const { data: app, isLoading, isError } = useApplicationDetail(applicationId);
  const { data: events } = useApplicationEvents(applicationId);
  const updateApp = useUpdateApplication(applicationId);
  const createReminder = useCreateReminder(applicationId);

  const [notesDraft, setNotesDraft] = useState<string | null>(null);
  const [recruiterNameDraft, setRecruiterNameDraft] = useState<string | null>(null);
  const [recruiterEmailDraft, setRecruiterEmailDraft] = useState<string | null>(null);
  const [remTitle, setRemTitle] = useState("");
  const [remDate, setRemDate] = useState("");

  if (isLoading) {
    return (
      <PageContainer title="Application Details">
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="flex flex-col gap-6 lg:col-span-2">
            <Card>
              <CardHeader>
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-3 w-36" />
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <Skeleton className="h-9 w-56" />
                <Skeleton className="h-24 w-full" />
              </CardContent>
            </Card>
          </div>
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-32" />
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </CardContent>
          </Card>
        </div>
      </PageContainer>
    );
  }

  if (isError || !app) {
    return (
      <PageContainer title="Application Details">
        <p className="text-sm text-destructive">Application not found.</p>
      </PageContainer>
    );
  }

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
    <PageContainer title={app.job.title}>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">{app.job.title}</CardTitle>
                <p className="text-xs text-muted-foreground">
                  {app.company?.name ?? "Unknown company"} · Applied {formatDate(app.applied_at)}
                </p>
              </div>
              <StatusBadge status={app.status} />
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div>
                <label className="mb-1 block text-xs font-medium">Status</label>
                <Select
                  value={app.status}
                  onValueChange={(val) => {
                    if (val) updateApp.mutate({ status: val });
                  }}
                >
                  <SelectTrigger className="w-56">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {APPLICATION_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s.replace("_", " ")}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              {app.job.job_url && (
                <div>
                  <a
                    href={app.job.job_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Open original job listing
                  </a>
                </div>
              )}

              {app.job_description && (
                <div>
                  <h4 className="mb-1 text-xs font-medium">Job Description</h4>
                  <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                    {app.job_description}
                  </p>
                </div>
              )}

              <form onSubmit={handleSaveDetails} className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium">Recruiter / Contact Name</label>
                    <Input
                      placeholder="Jane Doe"
                      value={recruiterNameDraft ?? app.recruiter_name ?? ""}
                      onChange={(e) => setRecruiterNameDraft(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Recruiter Email</label>
                    <Input
                      type="email"
                      placeholder="jane@company.com"
                      value={recruiterEmailDraft ?? app.recruiter_email ?? ""}
                      onChange={(e) => setRecruiterEmailDraft(e.target.value)}
                    />
                  </div>
                </div>
                <label className="block text-xs font-medium">Notes / Next Steps</label>
                <Textarea
                  rows={3}
                  value={notesDraft ?? app.notes ?? ""}
                  onChange={(e) => setNotesDraft(e.target.value)}
                />
                {(notesDraft !== null ||
                  recruiterNameDraft !== null ||
                  recruiterEmailDraft !== null) && (
                  <Button type="submit" size="sm" className="self-start" disabled={updateApp.isPending}>
                    {updateApp.isPending && <Spinner data-icon="inline-start" />}
                    Save Details
                  </Button>
                )}
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Application Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              {!events?.length ? (
                <p className="text-sm text-muted-foreground">No events recorded yet.</p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {events.map((ev) => (
                    <li key={ev.id} className="border-l-2 border-border pl-3 text-sm">
                      <p className="font-medium">{ev.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(ev.occurred_at)} · {ev.source.replace("_", " ")}
                      </p>
                      {ev.description && (
                        <p className="mt-1 text-xs text-muted-foreground">{ev.description}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Schedule Follow-up</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddReminder} className="flex flex-col gap-3">
                <Input
                  placeholder="Follow up with recruiter"
                  value={remTitle}
                  onChange={(e) => setRemTitle(e.target.value)}
                  required
                />
                <Input
                  type="datetime-local"
                  value={remDate}
                  onChange={(e) => setRemDate(e.target.value)}
                  required
                />
                <Button type="submit" size="sm" className="w-full" disabled={createReminder.isPending}>
                  {createReminder.isPending && <Spinner data-icon="inline-start" />}
                  Add Reminder
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Related Emails</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                Matched Gmail updates appear in the timeline and Email Review queue.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
