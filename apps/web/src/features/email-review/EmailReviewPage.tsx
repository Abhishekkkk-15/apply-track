import { useState } from "react";
import { Mail } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { StaggerGrid, StaggerItem } from "@/components/shared/MotionPrimitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { formatDate } from "@/lib/utils";
import { useApplications } from "../applications/api";
import { useIgnoreEmail, useMatchEmail, useReviewEmails } from "./api";

export function EmailReviewPage() {
  const { data: emails, isLoading } = useReviewEmails();
  const { data: apps } = useApplications({ page: 1 });
  const matchEmail = useMatchEmail();
  const ignoreEmail = useIgnoreEmail();
  const [selectedApps, setSelectedApps] = useState<Record<string, string>>({});

  return (
    <PageContainer title="Email Review">
      {isLoading ? (
        <div className="flex flex-col gap-4">
          {Array.from({ length: 2 }).map((_, idx) => (
            <Card key={idx}>
              <CardHeader>
                <Skeleton className="h-5 w-64" />
                <Skeleton className="h-3 w-40" />
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-9 w-72" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : !emails?.length ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No uncertain emails waiting for review.
          </CardContent>
        </Card>
      ) : (
        <StaggerGrid className="flex flex-col gap-4">
          {emails.map((email) => {
            const chosenApp = selectedApps[email.id] ?? "";
            return (
              <StaggerItem key={email.id}>
                <Card className="transition-all hover:border-primary/40 hover:shadow-sm">
                  <CardHeader className="flex flex-row items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                        <Mail className="size-4" />
                      </div>
                      <div>
                        <CardTitle>{email.subject ?? "(No subject)"}</CardTitle>
                        <p className="text-xs text-muted-foreground">
                          From: {email.sender ?? "Unknown"} · {formatDate(email.received_at)}
                        </p>
                      </div>
                    </div>
                    {email.detected_type && (
                      <Badge variant="secondary">{email.detected_type.replace("_", " ")}</Badge>
                    )}
                  </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  {email.extracted_data?.snippet && (
                    <p className="text-sm text-muted-foreground">{email.extracted_data.snippet}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <Select
                      value={chosenApp}
                      onValueChange={(val) => {
                        if (val) setSelectedApps((prev) => ({ ...prev, [email.id]: val }));
                      }}
                    >
                      <SelectTrigger className="w-72">
                        <SelectValue placeholder="Select application to link..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {apps?.items.map((a) => (
                            <SelectItem key={a.id} value={a.id}>
                              {a.company?.name ? `${a.company.name} — ` : ""}
                              {a.job.title}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    <Button
                      size="sm"
                      disabled={!chosenApp || matchEmail.isPending}
                      onClick={() =>
                        matchEmail.mutate({
                          emailId: email.id,
                          applicationId: chosenApp,
                          confirm: true,
                        })
                      }
                    >
                      {matchEmail.isPending && <Spinner data-icon="inline-start" />}
                      Link &amp; Confirm
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={ignoreEmail.isPending}
                      onClick={() => ignoreEmail.mutate(email.id)}
                    >
                      Ignore
                    </Button>
                  </div>
                </CardContent>
                </Card>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      )}
    </PageContainer>
  );
}
