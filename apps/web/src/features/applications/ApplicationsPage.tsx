import { useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Plus } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/utils";
import { JobFormModal } from "../jobs/JobFormModal";
import { useApplications, type ApplicationListItem } from "./api";
import { ApplicationsKanban } from "./ApplicationsKanban";
import { APPLICATION_STATUSES, StatusBadge } from "./StatusBadge";

function formatLocationWorkMode(job: ApplicationListItem["job"]): string {
  const parts = [job.location, job.workplace_type].filter(Boolean);
  return parts.length ? parts.join(" / ") : "—";
}

function formatSalary(job: ApplicationListItem["job"]): string {
  if (!job.salary_min && !job.salary_max) return "—";
  const cur = job.salary_currency ? `${job.salary_currency} ` : "";
  if (job.salary_min && job.salary_max) return `${cur}${job.salary_min} - ${job.salary_max}`;
  return `${cur}${job.salary_min ?? job.salary_max}`;
}

function formatRecruiter(item: ApplicationListItem): string {
  if (item.recruiter_name && item.recruiter_email) {
    return `${item.recruiter_name} (${item.recruiter_email})`;
  }
  return item.recruiter_name || item.recruiter_email || "—";
}

export function ApplicationsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [view, setView] = useState<"table" | "kanban">("table");
  const [modalOpen, setModalOpen] = useState(false);

  const { data, isLoading, isError } = useApplications({
    search: search || undefined,
    status: statusFilter === "all" ? undefined : statusFilter,
    page,
  });

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;

  return (
    <PageContainer
      title="Applications"
      actions={
        <>
          <div className="inline-flex rounded-md border border-input bg-background p-0.5">
            <Button
              size="sm"
              variant={view === "table" ? "default" : "ghost"}
              onClick={() => setView("table")}
            >
              Table
            </Button>
            <Button
              size="sm"
              variant={view === "kanban" ? "default" : "ghost"}
              onClick={() => setView("kanban")}
            >
              Kanban
            </Button>
          </div>
          <Button onClick={() => setModalOpen(true)}>
            <Plus data-icon="inline-start" />
            Add Job
          </Button>
        </>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Input
          className="max-w-xs"
          placeholder="Search company or role..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <Select
          value={statusFilter}
          onValueChange={(val) => {
            setStatusFilter(val ?? "all");
            setPage(1);
          }}
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="all">All statuses</SelectItem>
              {APPLICATION_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s.replace("_", " ")}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      {isError && (
        <div className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load applications.
        </div>
      )}

      {view === "kanban" ? (
        <ApplicationsKanban items={data?.items ?? []} />
      ) : (
        <Card className="w-full overflow-hidden">
          <div className="w-full overflow-x-auto">
            <Table className="min-w-max">
              <TableHeader>
                <TableRow>
                  <TableHead className="whitespace-nowrap">Company Name</TableHead>
                  <TableHead className="whitespace-nowrap">Role / Position</TableHead>
                  <TableHead className="whitespace-nowrap">Location / Work Mode</TableHead>
                  <TableHead className="whitespace-nowrap">Application Date</TableHead>
                  <TableHead className="whitespace-nowrap">Status</TableHead>
                  <TableHead className="whitespace-nowrap">Job Posting URL</TableHead>
                  <TableHead className="whitespace-nowrap">Salary Range</TableHead>
                  <TableHead className="whitespace-nowrap">Recruiter / Contact</TableHead>
                  <TableHead className="whitespace-nowrap">Referral / Source</TableHead>
                  <TableHead className="whitespace-nowrap">Follow-up Date</TableHead>
                  <TableHead className="whitespace-nowrap">Notes / Next Steps</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, idx) => (
                    <TableRow key={idx}>
                      {Array.from({ length: 11 }).map((__, colIdx) => (
                        <TableCell key={colIdx}>
                          <Skeleton className="h-4 w-24" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : !data?.items.length ? (
                  <TableRow>
                    <TableCell colSpan={11} className="py-8 text-center text-muted-foreground">
                      No applications found.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="whitespace-nowrap font-medium">
                        {item.company?.name ?? "—"}
                      </TableCell>
                      <TableCell className="max-w-52 truncate">
                        <Link to={`/applications/${item.id}`} className="font-medium hover:underline">
                          {item.job.title}
                        </Link>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatLocationWorkMode(item.job)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDate(item.applied_at)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <StatusBadge status={item.status} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {item.job.job_url ? (
                          <a
                            href={item.job.job_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-primary hover:underline"
                          >
                            Link <ExternalLink className="size-3" />
                          </a>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatSalary(item.job)}
                      </TableCell>
                      <TableCell className="max-w-48 truncate text-muted-foreground">
                        {formatRecruiter(item)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {item.source.replace("_", " ")}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDate(item.follow_up_at)}
                      </TableCell>
                      <TableCell className="max-w-56 truncate text-muted-foreground">
                        {item.notes || "—"}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}

      {data && data.total > 0 && (
        <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Page {data.page} of {totalPages} ({data.total} total)
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      <JobFormModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </PageContainer>
  );
}
