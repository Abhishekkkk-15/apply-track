import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Download,
  ExternalLink,
  Kanban,
  List,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn, formatDate } from "@/lib/utils";
import { JobFormModal } from "../jobs/JobFormModal";
import { useApplications, useOverviewAnalytics, type ApplicationListItem } from "./api";
import { ApplicationsKanban } from "./ApplicationsKanban";
import { APPLICATION_STATUSES, StatusBadge } from "./StatusBadge";

function formatLocationWorkMode(job: ApplicationListItem["job"]): string {
  const parts = [job.location, job.workplace_type].filter(Boolean);
  return parts.length ? parts.join(" · ") : "—";
}

function formatSalary(job: ApplicationListItem["job"]): string {
  if (!job.salary_min && !job.salary_max) return "—";
  const cur = job.salary_currency ? `${job.salary_currency} ` : "";
  if (job.salary_min && job.salary_max) return `${cur}${job.salary_min} – ${job.salary_max}`;
  return `${cur}${job.salary_min ?? job.salary_max}`;
}

function exportApplicationsCsv(items: ApplicationListItem[]) {
  const headers = [
    "Company",
    "Role",
    "Status",
    "Location",
    "Workplace",
    "Salary",
    "Applied At",
    "Source",
    "Recruiter",
    "Notes",
  ];
  const rows = items.map((item) => [
    item.company?.name ?? "",
    item.job.title,
    item.status,
    item.job.location ?? "",
    item.job.workplace_type ?? "",
    formatSalary(item.job),
    item.applied_at ?? "",
    item.source,
    item.recruiter_name ?? item.recruiter_email ?? "",
    (item.notes ?? "").replace(/\r?\n/g, " "),
  ]);
  const csv = [headers, ...rows]
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "applytrack-applications.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export function ApplicationsPage() {
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [view, setView] = useState<"table" | "kanban">("table");
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const q = searchParams.get("search");
    if (q !== null) {
      setSearch(q);
      setPage(1);
    }
  }, [searchParams]);

  const { data: overview } = useOverviewAnalytics();
  const { data, isLoading, isError } = useApplications({
    search: search || undefined,
    status: statusFilter === "all" ? undefined : statusFilter,
    page,
  });

  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;

  const stageTabs = [
    { label: `All (${overview?.total_applications ?? data?.total ?? 0})`, value: "all" },
    { label: `Applied`, value: "applied" },
    { label: `Assessment`, value: "assessment" },
    { label: `Interviews (${overview?.interviews ?? 0})`, value: "interview" },
    { label: `Offers (${overview?.offers ?? 0})`, value: "offer" },
    { label: `Rejected (${overview?.rejections ?? 0})`, value: "rejected" },
  ];

  const totalCount = overview?.total_applications ?? data?.total ?? 0;
  const activeCount = overview?.active_applications ?? 0;
  const interviewCount = overview?.interviews ?? 0;
  const offerCount = overview?.offers ?? 0;
  const responseRate = overview ? Math.round(overview.response_rate * 100) : 0;

  return (
    <PageContainer>
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Applications</h1>
          <span className="rounded bg-surface-high px-2 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
            {totalCount} TOTAL
          </span>
          <span className="rounded bg-stitch-blue-bg px-2 py-0.5 font-mono text-[11px] font-medium text-stitch-blue">
            {activeCount} ACTIVE
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 rounded text-xs"
            disabled={!items.length}
            onClick={() => exportApplicationsCsv(items)}
          >
            <Download className="size-3.5" />
            Export CSV
          </Button>
          <Button size="sm" onClick={() => setModalOpen(true)} className="h-8 gap-1.5 rounded text-xs">
            <Plus className="size-3.5" />
            New Application
          </Button>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded border border-border/70 bg-card p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Active Pipeline
            </span>
            <span className="font-mono text-[11px] font-medium text-stitch-blue">
              {totalCount > 0 ? `${Math.round((activeCount / totalCount) * 100)}%` : "0%"}
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold tabular-nums">{activeCount}</span>
            <span className="text-[11px] text-muted-foreground">In active stages</span>
          </div>
          <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-surface-high">
            <div
              className="h-full bg-stitch-blue"
              style={{ width: `${totalCount > 0 ? Math.round((activeCount / totalCount) * 100) : 0}%` }}
            />
          </div>
        </div>

        <div className="rounded border border-border/70 bg-card p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Active Loops
            </span>
            <span className="font-mono text-[11px] font-medium text-stitch-emerald">
              {interviewCount} ACTIVE
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold tabular-nums">{interviewCount}</span>
            <span className="text-[11px] text-muted-foreground">Interview stage</span>
          </div>
          <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-surface-high">
            <div
              className="h-full bg-stitch-emerald-dot"
              style={{
                width: `${totalCount > 0 ? Math.min(100, Math.round((interviewCount / totalCount) * 100)) : 0}%`,
              }}
            />
          </div>
        </div>

        <div className="rounded border border-border/70 bg-card p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Offers
            </span>
            <span className="font-mono text-[11px] font-medium text-foreground">
              {offerCount} RECORDED
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold tabular-nums">{offerCount}</span>
            <span className="text-[11px] text-muted-foreground">Extended offers</span>
          </div>
          <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-surface-high">
            <div
              className="h-full bg-primary"
              style={{ width: `${offerCount > 0 ? 100 : 0}%` }}
            />
          </div>
        </div>

        <div className="rounded border border-border/70 bg-card p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Response Rate
            </span>
            <span className="size-2 rounded-full bg-stitch-emerald-dot" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold tabular-nums">{responseRate}%</span>
            <span className="text-[11px] text-muted-foreground">Inbound reply ratio</span>
          </div>
          <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-surface-high">
            <div className="h-full bg-stitch-emerald-dot" style={{ width: `${responseRate}%` }} />
          </div>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded border border-border/70 bg-surface-subtle p-2.5">
        <div className="flex flex-wrap items-center gap-1">
          {stageTabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                setStatusFilter(tab.value);
                setPage(1);
              }}
              className={cn(
                "rounded px-2.5 py-1 text-xs font-medium transition-colors",
                statusFilter === tab.value
                  ? "bg-card text-foreground shadow-2xs ring-1 ring-border/70"
                  : "text-muted-foreground hover:bg-surface-low hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded border border-border/70 bg-card p-0.5">
          <Button
            size="sm"
            variant={view === "table" ? "default" : "ghost"}
            className="h-7 gap-1 px-2.5 text-xs"
            onClick={() => setView("table")}
          >
            <List className="size-3.5" />
            Table
          </Button>
          <Button
            size="sm"
            variant={view === "kanban" ? "default" : "ghost"}
            className="h-7 gap-1 px-2.5 text-xs"
            onClick={() => setView("kanban")}
          >
            <Kanban className="size-3.5" />
            Kanban
          </Button>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-64">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-8 pl-8 text-xs"
              placeholder="Filter by role or company..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <Select
            value={statusFilter}
            onValueChange={(val) => {
              setStatusFilter(val ?? "all");
              setPage(1);
            }}
          >
            <SelectTrigger className="h-8 w-44 text-xs">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All statuses</SelectItem>
                {APPLICATION_STATUSES.map((s) => (
                  <SelectItem key={s} value={s} className="capitalize">
                    {s.replace("_", " ")}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        {(search || statusFilter !== "all") && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1 text-xs text-muted-foreground"
            onClick={() => {
              setSearch("");
              setStatusFilter("all");
              setPage(1);
            }}
          >
            <RotateCcw className="size-3" />
            Reset
          </Button>
        )}
      </div>

      {isError && (
        <div className="mb-4 rounded border border-destructive/30 bg-stitch-red-bg/40 p-3.5 text-xs text-stitch-red">
          Failed to load applications.
        </div>
      )}

      {view === "kanban" ? (
        <ApplicationsKanban items={items} />
      ) : (
        <Card className="w-full overflow-hidden border-border/70 shadow-none">
          <Table className="w-full table-fixed">
            <TableHeader>
              <TableRow className="bg-surface-subtle hover:bg-surface-subtle">
                <TableHead className="w-[42%] text-[10px] uppercase tracking-wider">
                  Company &amp; Role
                </TableHead>
                <TableHead className="w-[18%] text-[10px] uppercase tracking-wider">
                  Stage / Status
                </TableHead>
                <TableHead className="hidden w-[13%] text-[10px] uppercase tracking-wider sm:table-cell">
                  Applied Date
                </TableHead>
                <TableHead className="hidden w-[14%] text-[10px] uppercase tracking-wider lg:table-cell">
                  Capture Source
                </TableHead>
                <TableHead className="hidden w-[13%] text-[10px] uppercase tracking-wider md:table-cell">
                  Follow-up
                </TableHead>
                <TableHead className="w-[88px] text-right text-[10px] uppercase tracking-wider">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, idx) => (
                    <TableRow key={idx}>
                      {Array.from({ length: 6 }).map((__, colIdx) => (
                        <TableCell key={colIdx}>
                          <Skeleton className="h-4 w-24" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : !items.length ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-xs text-muted-foreground">
                      No applications match your filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((item) => {
                    const companyName = item.company?.name ?? "Unknown";
                    const initials = companyName
                      .split(" ")
                      .map((p) => p[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase();
                    const salary = formatSalary(item.job);
                    return (
                      <TableRow key={item.id} className="transition-colors hover:bg-surface-subtle">
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="flex size-8 shrink-0 items-center justify-center rounded bg-surface-low font-mono text-xs font-semibold text-foreground">
                              {initials || "?"}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-foreground">
                                  {companyName}
                                </span>
                                {salary !== "—" && (
                                  <span className="rounded bg-surface-low px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                                    {salary}
                                  </span>
                                )}
                              </div>
                              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                <Link
                                  to={`/applications/${item.id}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="max-w-56 truncate font-medium text-foreground/85 hover:text-stitch-blue hover:underline"
                                >
                                  {item.job.title}
                                </Link>
                                <span>·</span>
                                <span className="truncate">{formatLocationWorkMode(item.job)}</span>
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={item.status} />
                        </TableCell>
                        <TableCell className="hidden text-xs text-muted-foreground sm:table-cell">
                          {formatDate(item.applied_at)}
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          <span className="rounded bg-surface-low px-2 py-0.5 font-mono text-[11px] capitalize text-muted-foreground">
                            {item.source.replace("_", " ")}
                          </span>
                        </TableCell>
                        <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                          {formatDate(item.follow_up_at)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {item.job.job_url && (
                              <a
                                href={item.job.job_url}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="rounded p-1 text-muted-foreground hover:bg-surface-low hover:text-foreground"
                                title="Open job posting"
                              >
                                <ExternalLink className="size-3.5" />
                              </a>
                            )}
                            <Link
                              to={`/applications/${item.id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="rounded bg-surface-low px-2 py-1 text-[11px] font-medium text-foreground hover:bg-primary hover:text-primary-foreground"
                            >
                              Open
                            </Link>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
        </Card>
      )}

      {data && data.total > 0 && (
        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Showing page <strong className="text-foreground">{data.page}</strong> of{" "}
            <strong className="text-foreground">{totalPages}</strong> ({data.total} applications)
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs"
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
