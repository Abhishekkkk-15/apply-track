import { Link, useParams } from "react-router-dom";
import { ArrowRight, Building2, ChevronRight, ExternalLink, Globe, MapPin } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "../applications/StatusBadge";
import { useCompanyApplications, useCompanyDetail } from "./api";

export function CompanyDetailPage() {
  const { companyId = "" } = useParams();
  const { data: company, isLoading } = useCompanyDetail(companyId);
  const { data: apps } = useCompanyApplications(companyId);

  if (isLoading) {
    return (
      <PageContainer>
        <div className="flex flex-col gap-5">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </PageContainer>
    );
  }

  if (!company) {
    return (
      <PageContainer>
        <div className="rounded border border-destructive/30 bg-stitch-red-bg/40 p-4 text-sm text-stitch-red">
          Company not found.
        </div>
      </PageContainer>
    );
  }

  const initials = company.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <PageContainer>
      <div className="mb-4 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Link to="/companies" className="hover:text-foreground hover:underline">
          Companies
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="font-medium text-foreground">{company.name}</span>
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex size-12 items-center justify-center rounded bg-primary font-mono text-base font-semibold text-primary-foreground">
            {initials || "?"}
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {company.name}
            </h1>
            <p className="text-xs text-muted-foreground">
              {company.domain ?? company.website ?? "Employer dossier"}
            </p>
          </div>
        </div>
        {company.website && (
          <a
            href={company.website}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface-low"
          >
            <Globe className="size-3.5" />
            Visit Website
            <ExternalLink className="size-3" />
          </a>
        )}
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 rounded border border-border/70 bg-card p-4 md:grid-cols-4">
        <div>
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Website
          </span>
          <p className="mt-1 truncate text-xs font-medium text-foreground">
            {company.website ?? "—"}
          </p>
        </div>
        <div>
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Domain
          </span>
          <p className="mt-1 font-mono text-xs font-medium text-foreground">
            {company.domain ?? "—"}
          </p>
        </div>
        <div>
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Location
          </span>
          <p className="mt-1 flex items-center gap-1 text-xs font-medium text-foreground">
            <MapPin className="size-3 text-muted-foreground" />
            {company.location ?? "—"}
          </p>
        </div>
        <div>
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Industry
          </span>
          <p className="mt-1 flex items-center gap-1 text-xs font-medium text-foreground">
            <Building2 className="size-3 text-muted-foreground" />
            {company.industry ?? "—"}
          </p>
        </div>
      </div>

      <Card className="border-border/70 shadow-none">
        <CardHeader className="border-b border-border/60 pb-3">
          <CardTitle className="text-[15px] font-semibold">
            Linked Applications ({apps?.length ?? 0})
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {!apps?.length ? (
            <p className="text-xs text-muted-foreground">No applications for this company yet.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {apps.map((a) => (
                <Link
                  key={a.id}
                  to={`/applications/${a.id}`}
                  className="flex items-center justify-between rounded border border-border/50 bg-surface-subtle px-3.5 py-2.5 text-xs transition-colors hover:bg-surface-low"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-medium text-foreground">
                      APP-{a.id.slice(0, 8).toUpperCase()}
                    </span>
                    <StatusBadge status={a.status} />
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <span className="font-mono text-[11px]">{formatDate(a.last_activity_at)}</span>
                    <ArrowRight className="size-3.5" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </PageContainer>
  );
}
