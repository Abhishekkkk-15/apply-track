import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { useCreateApplication } from "../applications/api";
import { useDeleteJob, useJobs } from "./api";
import { JobFormModal } from "./JobFormModal";

export function SavedJobsPage() {
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const { data, isLoading } = useJobs(search);
  const createApp = useCreateApplication();
  const deleteJob = useDeleteJob();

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
      <div className="mb-4">
        <Input
          className="max-w-xs"
          placeholder="Search saved jobs..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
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
            ) : !data?.items.length ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                  No jobs saved yet.
                </TableCell>
              </TableRow>
            ) : (
              data.items.map((job) => (
                <TableRow key={job.id}>
                  <TableCell className="font-medium">
                    {job.job_url ? (
                      <a
                        href={job.job_url}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:underline"
                      >
                        {job.title}
                      </a>
                    ) : (
                      job.title
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{job.location ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {job.source_type.replace("_", " ")}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(job.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => createApp.mutate({ job_id: job.id, status: "applied" })}
                        disabled={createApp.isPending}
                      >
                        Mark Applied
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteJob.mutate(job.id)}
                        disabled={deleteJob.isPending}
                        aria-label="Delete job"
                      >
                        <Trash2 className="text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <JobFormModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </PageContainer>
  );
}
