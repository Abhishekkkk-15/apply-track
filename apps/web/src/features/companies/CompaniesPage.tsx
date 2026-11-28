import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  Download,
  ExternalLink,
  Globe,
  MapPin,
  Plus,
  Search,
} from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { StatusBadge } from "../applications/StatusBadge";
import { useCompanies, useCompanyApplications, useCreateCompany, type CompanyItem } from "./api";

function exportCompaniesCsv(items: CompanyItem[]) {
  const headers = ["Name", "Domain", "Website", "Industry", "Location", "Created At"];
  const rows = items.map((c) => [
    c.name,
    c.domain ?? "",
    c.website ?? "",
    c.industry ?? "",
    c.location ?? "",
    c.created_at,
  ]);
  const csv = [headers, ...rows]
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "applytrack-companies.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export function CompaniesPage() {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [location, setLocation] = useState("");

  const { data, isLoading } = useCompanies(search);
  const createCompany = useCreateCompany();

  const items = data?.items ?? [];
  const selectedCompany = useMemo(
    () => items.find((c) => c.id === selectedId) ?? items[0] ?? null,
    [items, selectedId],
  );

  const { data: companyApps } = useCompanyApplications(selectedCompany?.id ?? "");

  const withWebsite = items.filter((c) => Boolean(c.website || c.domain)).length;
  const withIndustry = items.filter((c) => Boolean(c.industry)).length;
  const withLocation = items.filter((c) => Boolean(c.location)).length;

  async function handleCreateCompany(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await createCompany.mutateAsync({
      name: name.trim(),
      website: website.trim() || null,
      location: location.trim() || null,
    });
    setName("");
    setWebsite("");
    setLocation("");
    setAddOpen(false);
  }

  return (
    <PageContainer>
      <div className="mb-1 text-[11px] uppercase tracking-wider text-muted-foreground">
        Workspace / Companies &amp; Employers
      </div>

      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Companies Directory
            </h1>
            <span className="rounded bg-surface-high px-2 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
              {data?.total ?? 0} Tracked Organizations
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Unified registry of employers across your active pipeline, saved jobs, and history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 rounded text-xs"
            disabled={!items.length}
            onClick={() => exportCompaniesCsv(items)}
          >
            <Download className="size-3.5" />
            Export Directory (CSV)
          </Button>
          <Button size="sm" onClick={() => setAddOpen(true)} className="h-8 gap-1.5 rounded text-xs">
            <Plus className="size-3.5" />
            Add Company
          </Button>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded border border-border/70 bg-card p-3.5">
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Total Tracked
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums">{data?.total ?? 0}</span>
            <span className="text-xs text-muted-foreground">organizations</span>
          </div>
        </div>
        <div className="rounded border border-border/70 bg-card p-3.5">
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            With Website / Domain
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums text-stitch-blue">
              {withWebsite}
            </span>
            <span className="text-xs text-muted-foreground">linked domains</span>
          </div>
        </div>
        <div className="rounded border border-border/70 bg-card p-3.5">
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Industry Tagged
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums">{withIndustry}</span>
            <span className="text-xs text-muted-foreground">classified</span>
          </div>
        </div>
        <div className="rounded border border-border/70 bg-card p-3.5">
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Location Mapped
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums text-stitch-emerald">
              {withLocation}
            </span>
            <span className="text-xs text-muted-foreground">headquarters</span>
          </div>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded border border-border/70 bg-surface-subtle p-2.5">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="h-8 bg-card pl-8 text-xs"
            placeholder="Filter companies by name or domain..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <span className="font-mono text-[11px] text-muted-foreground">
          Showing {items.length} of {data?.total ?? 0} companies
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className={selectedCompany ? "lg:col-span-8" : "lg:col-span-12"}>
          <Card className="overflow-hidden border-border/70 shadow-none">
            <Table>
              <TableHeader>
                <TableRow className="bg-surface-subtle hover:bg-surface-subtle">
                  <TableHead className="text-[10px] uppercase tracking-wider">
                    Company &amp; Domain
                  </TableHead>
                  <TableHead className="text-[10px] uppercase tracking-wider">Industry</TableHead>
                  <TableHead className="text-[10px] uppercase tracking-wider">Location</TableHead>
                  <TableHead className="text-[10px] uppercase tracking-wider">Added</TableHead>
                  <TableHead className="text-right text-[10px] uppercase tracking-wider">
                    Dossier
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
                ) : !items.length ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-10 text-center text-xs text-muted-foreground">
                      No companies tracked yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((c) => {
                    const isSelected = selectedCompany?.id === c.id;
                    const initials = c.name
                      .split(" ")
                      .map((p) => p[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase();
                    return (
                      <TableRow
                        key={c.id}
                        onClick={() => setSelectedId(c.id)}
                        className={cn(
                          "cursor-pointer transition-colors",
                          isSelected ? "bg-surface-low/80" : "hover:bg-surface-subtle",
                        )}
                      >
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <div
                              className={cn(
                                "flex size-8 shrink-0 items-center justify-center rounded font-mono text-xs font-semibold",
                                isSelected
                                  ? "bg-primary text-primary-foreground"
                                  : "bg-surface-low text-foreground",
                              )}
                            >
                              {initials || "?"}
                            </div>
                            <div className="min-w-0">
                              <Link
                                to={`/companies/${c.id}`}
                                onClick={(e) => e.stopPropagation()}
                                className="block truncate text-xs font-semibold text-foreground hover:text-stitch-blue hover:underline"
                              >
                                {c.name}
                              </Link>
                              <span className="text-[11px] text-muted-foreground">
                                {c.domain ?? c.website ?? "—"}
                              </span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {c.industry ? (
                            <span className="rounded bg-surface-low px-2 py-0.5 text-[11px] text-foreground">
                              {c.industry}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {c.location ?? "—"}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {formatDate(c.created_at)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Link
                            to={`/companies/${c.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center justify-center rounded p-1.5 text-muted-foreground hover:bg-surface-low hover:text-foreground"
                            aria-label={`Open ${c.name} dossier`}
                          >
                            <ArrowRight className="size-3.5" />
                          </Link>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </Card>
        </div>

        {selectedCompany && (
          <div className="lg:col-span-4">
            <Card className="border-border/70 shadow-none">
              <CardContent className="flex flex-col gap-4 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded bg-primary font-mono text-sm font-semibold text-primary-foreground">
                      {selectedCompany.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h2 className="text-base font-semibold text-foreground">
                        {selectedCompany.name}
                      </h2>
                      <span className="text-xs text-muted-foreground">
                        {selectedCompany.domain ?? selectedCompany.website ?? "No domain recorded"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded bg-surface-subtle p-3 text-xs">
                  <div>
                    <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      Headquarters
                    </span>
                    <p className="mt-0.5 flex items-center gap-1 font-medium text-foreground">
                      <MapPin className="size-3 text-muted-foreground" />
                      {selectedCompany.location ?? "—"}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      Industry
                    </span>
                    <p className="mt-0.5 flex items-center gap-1 font-medium text-foreground">
                      <Building2 className="size-3 text-muted-foreground" />
                      {selectedCompany.industry ?? "—"}
                    </p>
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Linked Applications ({companyApps?.length ?? 0})
                    </span>
                  </div>
                  {!companyApps?.length ? (
                    <p className="rounded bg-surface-subtle p-3 text-xs text-muted-foreground">
                      No linked applications yet.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {companyApps.slice(0, 4).map((a) => (
                        <Link
                          key={a.id}
                          to={`/applications/${a.id}`}
                          className="flex items-center justify-between rounded bg-surface-subtle p-2.5 text-xs transition-colors hover:bg-surface-low"
                        >
                          <span className="font-mono text-foreground">
                            APP-{a.id.slice(0, 6).toUpperCase()}
                          </span>
                          <StatusBadge status={a.status} />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2 pt-1">
                  <Link to={`/companies/${selectedCompany.id}`}>
                    <Button className="h-9 w-full gap-1.5 text-xs">
                      Open Full Company Dossier
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </Link>
                  {selectedCompany.website && (
                    <a href={selectedCompany.website} target="_blank" rel="noreferrer">
                      <Button variant="outline" size="sm" className="h-8 w-full gap-1.5 text-xs">
                        <Globe className="size-3.5" />
                        Visit Company Website
                        <ExternalLink className="size-3" />
                      </Button>
                    </a>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Company</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateCompany} className="flex flex-col gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Company Name *</label>
              <Input
                placeholder="Stripe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Website</label>
              <Input
                placeholder="https://stripe.com"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Location</label>
              <Input
                placeholder="San Francisco, CA"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createCompany.isPending}>
                {createCompany.isPending && <Spinner data-icon="inline-start" />}
                Save Company
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
