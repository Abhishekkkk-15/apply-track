import { useState } from "react";
import { Bookmark, CheckCircle2, ExternalLink, MapPin, Plus, Trash2 } from "lucide-react";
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
import { formatDate } from "@/lib/utils";
import { useCreateApplication } from "../applications/api";
import { useDeleteJob, useJobs } from "./api";
import { JobFormModal } from "./JobFormModal";

export function SavedJobsPage() {
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data, isLoading, isError } = useJobs(search, 1, true);
  const createApp = useCreateApplication();
  const deleteJob = useDeleteJob();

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
    <PageContainer
      title="Saved Jobs"
      actions={
        <Button onClick={() => setModalOpen(true)}>
          <Plus data-icon="inline-start" />
          Add Job
        </Button>
      }
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Input
          className="max-w-xs"
          placeholder="Search saved jobs..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {data && (
          <span className="text-xs text-muted-foreground tabular-nums">
            {data.total} saved {data.total === 1 ? "job" : "jobs"}
          </span>
        )}
      </div>

      {isError && (
        <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load saved jobs.
        </div>
      )}

      {!isLoading && !data?.items.length ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <div className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <Bookmark className="size-5" />
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium text-foreground">No saved jobs yet</p>
              <p className="text-xs text-muted-foreground">
                Jobs you save for later appear here until you mark them as applied.
              </p>
            </div>
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus data-icon="inline-start" />
              Add Job
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="w-full overflow-hidden">
          <div className="w-full overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Role / Position</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Saved</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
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
                  data?.items.map((job) => (
                    <TableRow key={job.id}>
                      <TableCell className="max-w-xs truncate font-medium">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-foreground">{job.title}</span>
                          {job.job_url && (
                            <a
                              href={job.job_url}
                              target="_blank"
                              rel="noreferrer"
                              className="shrink-0 text-muted-foreground hover:text-primary"
                              aria-label="Open job listing"
                              title="Open original listing"
                            >
                              <ExternalLink className="size-3.5" />
                            </a>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {job.location ? (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="size-3" />
                            {job.location}
                          </span>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="capitalize">
                          {job.source_type.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground tabular-nums">
                        {formatDate(job.created_at)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleMarkApplied(job.id)}
                            disabled={applyingId === job.id}
                          >
                            {applyingId === job.id ? (
                              <Spinner data-icon="inline-start" />
                            ) : (
                              <CheckCircle2 data-icon="inline-start" />
                            )}
                            Mark Applied
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDelete(job.id)}
                            disabled={deletingId === job.id}
                            aria-label="Delete job"
                          >
                            {deletingId === job.id ? (
                              <Spinner />
                            ) : (
                              <Trash2 className="text-destructive" />
                            )}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}

      <JobFormModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </PageContainer>
  );
}
