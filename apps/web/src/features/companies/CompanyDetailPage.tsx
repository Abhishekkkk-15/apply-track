import { Link, useParams } from "react-router-dom";
import { PageContainer } from "@/components/layout/PageContainer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "../applications/StatusBadge";
import { useCompanyApplications, useCompanyDetail } from "./api";

export function CompanyDetailPage() {
  const { companyId = "" } = useParams();
  const { data: company, isLoading } = useCompanyDetail(companyId);
  const { data: apps } = useCompanyApplications(companyId);

  if (isLoading || !company) {
    return (
      <PageContainer title="Company Details">
        <p className="text-sm text-muted-foreground">{isLoading ? "Loading..." : "Company not found."}</p>
      </PageContainer>
    );
  }

  return (
    <PageContainer title={company.name}>
      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{company.name}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm text-muted-foreground">
            <p>Website: {company.website ?? "—"}</p>
            <p>Location: {company.location ?? "—"}</p>
            <p>Industry: {company.industry ?? "—"}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Applications ({apps?.length ?? 0})</CardTitle>
          </CardHeader>
          <CardContent>
            {!apps?.length ? (
              <p className="text-sm text-muted-foreground">No applications for this company yet.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {apps.map((a) => (
                  <li key={a.id} className="flex items-center justify-between text-sm">
                    <Link to={`/applications/${a.id}`} className="font-medium hover:underline">
                      Application {a.id.slice(0, 8)}
                    </Link>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={a.status} />
                      <span className="text-xs text-muted-foreground">{formatDate(a.last_activity_at)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
