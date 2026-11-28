import { useMemo, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  Chrome,
  ExternalLink,
  MapPin,
  Plus,
  Search,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn, formatDate } from "@/lib/utils";
import { useCreateApplication } from "../applications/api";
import { useDeleteJob, useJobs } from "./api";
import { JobFormModal } from "./JobFormModal";

export function SavedJobsPage() {
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data, isLoading, isError } = useJobs(search, 1, true);
  const createApp = useCreateApplication();
  const deleteJob = useDeleteJob();

  const items = data?.items ?? [];
  const selectedJob = useMemo(
    () => items.find((j) => j.id === selectedId) ?? items[0] ?? null,
    [items, selectedId],
  );

  const remoteHybridCount = items.filter((j) =>
    ["remote", "hybrid"].includes((j.workplace_type ?? "").toLowerCase()),
  ).length;
  const withUrlCount = items.filter((j) => Boolean(j.job_url)).length;
  const extensionCount = items.filter((j) => j.source_type === "chrome_extension").length;

  function handleMarkApplied(jobId: string) {
    setApplyingId(jobId);
    createApp.mutate(
      { job_id: jobId, status: "applied" },
      { onSettled: () => setApplyingId(null) },
    );
  }

  function handleDelete(jobId: string) {
    setDeletingId(jobId);
    deleteJob.mutate(jobId, { onSettled: () => setDeletingId(null) });
  }

  return (
    <PageContainer>
      <div className="mb-1 flex items-center justify-between text-[11px] uppercase tracking-wider text-muted-foreground">
        <span>Workspace / Saved Jobs &amp; Discovery</span>
        <span className="hidden items-center gap-1.5 text-stitch-blue sm:inline-flex">
          <span className="size-1.5 rounded-full bg-stitch-blue" />
          Unapplied Backlog
        </span>
      </div>

      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Saved Jobs</h1>
            <span className="rounded bg-surface-high px-2 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
              {data?.total ?? 0} Backlog Items
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Roles captured from job boards and manual entries awaiting active application submission.
          </p>
        </div>

        <Button size="sm" onClick={() => setModalOpen(true)} className="h-8 gap-1.5 rounded text-xs">
          <Plus className="size-3.5" />
          Add Job
        </Button>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded border border-border/70 bg-card p-3.5">
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Total Backlog
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums">{data?.total ?? 0}</span>
            <span className="text-xs text-muted-foreground">roles queued</span>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">Ready for conversion</p>
        </div>

        <div className="rounded border border-border/70 bg-card p-3.5">
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Remote &amp; Hybrid
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums text-stitch-blue">
              {remoteHybridCount}
            </span>
            <span className="text-xs text-muted-foreground">flexible roles</span>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">In current view</p>
        </div>

        <div className="rounded border border-border/70 bg-card p-3.5">
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Direct Portal Links
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums">{withUrlCount}</span>
            <span className="text-xs text-muted-foreground">URLs attached</span>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">1-click listing access</p>
        </div>

        <div className="rounded border border-border/70 bg-card p-3.5">
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Extension Captures
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums text-stitch-emerald">
              {extensionCount}
            </span>
            <span className="text-xs text-muted-foreground">via browser</span>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">Auto-parsed metadata</p>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded border border-border/70 bg-surface-subtle p-2.5">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="h-8 bg-card pl-8 text-xs"
            placeholder="Search saved jobs by title or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {data && (
          <span className="font-mono text-[11px] text-muted-foreground">
            Showing {items.length} of {data.total} saved jobs
          </span>
        )}
      </div>

      {isError && (
        <div className="mb-4 rounded border border-destructive/30 bg-stitch-red-bg/40 p-3.5 text-xs text-stitch-red">
          Failed to load saved jobs.
        </div>
      )}

      {!isLoading && !items.length ? (
        <Card className="border-border/70 shadow-none">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
            <div className="flex size-10 items-center justify-center rounded bg-surface-low text-muted-foreground">
              <Bookmark className="size-5" />
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-sm font-semibold text-foreground">No saved jobs in backlog</p>
              <p className="text-xs text-muted-foreground">
                Jobs you save for later appear here until you mark them as applied.
              </p>
            </div>
            <Button size="sm" onClick={() => setModalOpen(true)} className="mt-1 gap-1.5 text-xs">
              <Plus className="size-3.5" />
              Add Job
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className={selectedJob ? "lg:col-span-8" : "lg:col-span-12"}>
            <Card className="overflow-hidden border-border/70 shadow-none">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-surface-subtle hover:bg-surface-subtle">
                      <TableHead className="text-[10px] uppercase tracking-wider">
                        Role &amp; Details
                      </TableHead>
                      <TableHead className="text-[10px] uppercase tracking-wider">
                        Location / Mode
                      </TableHead>
                      <TableHead className="text-[10px] uppercase tracking-wider">Source</TableHead>
                      <TableHead className="text-[10px] uppercase tracking-wider">Saved</TableHead>
                      <TableHead className="text-right text-[10px] uppercase tracking-wider">
                        Pipeline Action
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      Array.from({ length: 4 }).map((_, idx) => (
                        <TableRow key={idx}>
                          {Array.from({ length: 5 }).map((__, colIdx) => (
                            <TableCell key={colIdx}>
                              <Skeleton className="h-4 w-24" />
                            </TableCell>
                          ))}
                        </TableRow>
                      ))
                    ) : (
                      items.map((job) => {
                        const isSelected = selectedJob?.id === job.id;
                        const initials = job.title.slice(0, 2).toUpperCase();
                        return (
                          <TableRow
                            key={job.id}
                            onClick={() => setSelectedId(job.id)}
                            className={cn(
                              "cursor-pointer transition-colors",
                              isSelected ? "bg-surface-low/80" : "hover:bg-surface-subtle",
                            )}
                          >
                            <TableCell className="max-w-xs">
                              <div className="flex items-center gap-2.5">
                                <div
                                  className={cn(
                                    "flex size-8 shrink-0 items-center justify-center rounded font-mono text-xs font-semibold",
                                    isSelected
                                      ? "bg-primary text-primary-foreground"
                                      : "bg-surface-low text-foreground",
                                  )}
                                >
                                  {initials}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="truncate text-xs font-semibold text-foreground">
                                      {job.title}
                                    </span>
                                    {job.job_url && (
                                      <a
                                        href={job.job_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        onClick={(e) => e.stopPropagation()}
                                        className="shrink-0 text-muted-foreground hover:text-stitch-blue"
                                        aria-label="Open job listing"
                                      >
                                        <ExternalLink className="size-3" />
                                      </a>
                                    )}
                                  </div>
                                  {job.employment_type && (
                                    <span className="text-[11px] capitalize text-muted-foreground">
                                      {job.employment_type}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {job.location || job.workplace_type ? (
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="size-3" />
                                  {[job.location, job.workplace_type].filter(Boolean).join(" · ")}
                                </span>
                              ) : (
                                "—"
                              )}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="secondary"
                                className="rounded bg-surface-container px-2 py-0.5 text-[10px] font-medium capitalize text-foreground"
                              >
                                {job.source_type.replace("_", " ")}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-mono text-xs text-muted-foreground">
                              {formatDate(job.created_at)}
                            </TableCell>
                            <TableCell className="text-right">
                              <div
                                className="inline-flex items-center gap-1.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Button
                                  size="sm"
                                  className="h-7 gap-1 rounded px-2.5 text-[11px]"
                                  onClick={() => handleMarkApplied(job.id)}
                                  disabled={applyingId === job.id}
                                >
                                  {applyingId === job.id ? (
                                    <Spinner className="size-3" />
                                  ) : (
                                    <ArrowRight className="size-3" />
                                  )}
                                  Mark Applied
                                </Button>
                                <Button
                                  size="icon-sm"
                                  variant="ghost"
                                  className="size-7 text-muted-foreground hover:text-destructive"
                                  onClick={() => handleDelete(job.id)}
                                  disabled={deletingId === job.id}
                                  aria-label="Delete job"
                                >
                                  {deletingId === job.id ? (
                                    <Spinner className="size-3.5" />
                                  ) : (
                                    <Trash2 className="size-3.5" />
                                  )}
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </Card>
          </div>

          {selectedJob && (
            <div className="lg:col-span-4">
              <Card className="border-border/70 shadow-none">
                <CardContent className="flex flex-col gap-4 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        Job Ingestion ID: #{selectedJob.id.slice(0, 6).toUpperCase()}
                      </span>
                      <h2 className="mt-1 text-base font-semibold leading-snug text-foreground">
                        {selectedJob.title}
                      </h2>
                    </div>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      className="size-7"
                      onClick={() => setSelectedId(null)}
                      aria-label="Close job inspector"
                    >
                      <X className="size-3.5" />
                    </Button>
                  </div>

                  <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="size-3.5" />
                      {[selectedJob.location, selectedJob.workplace_type]
                        .filter(Boolean)
                        .join(" · ") || "Location not specified"}
                    </span>
                    <span className="font-mono text-[11px]">
                      Captured: {formatDate(selectedJob.created_at)}
                    </span>
                  </div>

                  <div className="rounded bg-surface-subtle p-3">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Role Abstract
                    </span>
                    <p className="mt-1.5 line-clamp-5 text-xs leading-relaxed text-muted-foreground">
                      {selectedJob.description ||
                        "No role description captured for this saved job."}
                    </p>
                  </div>

                  <div className="flex flex-col gap-1.5 border-t border-border/60 pt-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Source Provider</span>
                      <span className="font-medium capitalize text-foreground">
                        {selectedJob.source_type.replace("_", " ")}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Target Pipeline Stage</span>
                      <span className="font-medium text-stitch-blue">Applied</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 pt-1">
                    <Button
                      className="h-9 w-full gap-1.5 text-xs"
                      onClick={() => handleMarkApplied(selectedJob.id)}
                      disabled={applyingId === selectedJob.id}
                    >
                      {applyingId === selectedJob.id ? (
                        <Spinner className="size-3.5" />
                      ) : (
                        <Send className="size-3.5" />
                      )}
                      Convert to Active Application
                    </Button>
                    {selectedJob.job_url && (
                      <a href={selectedJob.job_url} target="_blank" rel="noreferrer">
                        <Button variant="outline" size="sm" className="h-8 w-full gap-1.5 text-xs">
                          <ExternalLink className="size-3.5" />
                          Open Original Listing
                        </Button>
                      </a>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}

      <div className="mt-6 flex flex-col justify-between gap-4 rounded border border-border/70 bg-surface-subtle p-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded bg-card text-foreground shadow-2xs">
            <Chrome className="size-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-foreground">
                Capture jobs with 1-click using ApplyTrack Extension
              </span>
              <span className="rounded bg-surface-high px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                Manifest V3
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Parse job specs directly from career pages without leaving the tab.
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => setModalOpen(true)} className="text-xs">
          Quick Add URL
        </Button>
      </div>

      <JobFormModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </PageContainer>
  );
}
