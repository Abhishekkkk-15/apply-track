import { useState } from "react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
        <p className="text-sm text-muted-foreground">Loading review queue...</p>
      ) : !emails?.length ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No uncertain emails waiting for review.
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          {emails.map((email) => {
            const chosenApp = selectedApps[email.id] ?? "";
            return (
              <Card key={email.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-4">
                  <div>
                    <CardTitle>{email.subject ?? "(No subject)"}</CardTitle>
                    <p className="text-xs text-muted-foreground">
                      From: {email.sender ?? "Unknown"} · {formatDate(email.received_at)}
                    </p>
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
                      Link & Confirm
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
            );
          })}
        </div>
      )}
    </PageContainer>
  );
}
