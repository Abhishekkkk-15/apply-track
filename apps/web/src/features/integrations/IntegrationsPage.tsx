import { useState } from "react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { formatDate } from "@/lib/utils";
import {
  useConnectGmail,
  useConnectSheets,
  useDisconnectGmail,
  useDisconnectSheets,
  useIntegrations,
  useSyncGmail,
  useSyncSheets,
} from "./api";
import { SheetsConfigModal } from "./SheetsConfigModal";

export function IntegrationsPage() {
  const { data: integrations, isLoading } = useIntegrations();
  const connectSheets = useConnectSheets();
  const syncSheets = useSyncSheets();
  const disconnectSheets = useDisconnectSheets();
  const connectGmail = useConnectGmail();
  const syncGmail = useSyncGmail();
  const disconnectGmail = useDisconnectGmail();
  const [sheetsModalOpen, setSheetsModalOpen] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const sheets = integrations?.find((i) => i.provider === "google_sheets");
  const gmail = integrations?.find((i) => i.provider === "gmail");

  return (
    <PageContainer title="Integrations">
      {syncNotice && (
        <div className="mb-4 rounded-lg border border-border bg-muted/60 px-4 py-2.5 text-sm text-foreground">
          {syncNotice}
        </div>
      )}
      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Card key={idx}>
              <CardHeader>
                <Skeleton className="h-5 w-32" />
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-8 w-28" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Google Sheets</CardTitle>
              <Badge
                className={
                  sheets?.status === "connected"
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "bg-muted text-muted-foreground"
                }
              >
                {sheets?.status ?? "disconnected"}
              </Badge>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm text-muted-foreground">
              <p>One-way sync from ApplyTrack to a Google Spreadsheet.</p>
              <p className="text-xs">Last synced: {formatDate(sheets?.last_synced_at)}</p>
              {sheets?.last_error && (
                <p className="text-xs text-destructive">{sheets.last_error}</p>
              )}
              {sheets?.status === "connected" ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button size="sm" variant="outline" onClick={() => setSheetsModalOpen(true)}>
                    Configure
                  </Button>
                  <Button
                    size="sm"
                    onClick={() =>
                      syncSheets.mutate(undefined, {
                        onSuccess: (res) => setSyncNotice(res.message),
                        onError: (err) =>
                          setSyncNotice(err instanceof Error ? err.message : "Sync failed"),
                      })
                    }
                    disabled={syncSheets.isPending}
                  >
                    {syncSheets.isPending && <Spinner data-icon="inline-start" />}
                    Sync Now
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => disconnectSheets.mutate()}
                    disabled={disconnectSheets.isPending}
                  >
                    Disconnect
                  </Button>
                </div>
              ) : (
                <Button size="sm" onClick={() => connectSheets.mutate()} disabled={connectSheets.isPending}>
                  Connect Google Sheets
                </Button>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Gmail</CardTitle>
              <Badge
                className={
                  gmail?.status === "connected"
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "bg-muted text-muted-foreground"
                }
              >
                {gmail?.status ?? "disconnected"}
              </Badge>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm text-muted-foreground">
              <p>Detect interview, assessment, offer, and rejection emails.</p>
              <p className="text-xs">Last synced: {formatDate(gmail?.last_synced_at)}</p>
              {gmail?.last_error && (
                <p className="text-xs text-destructive">{gmail.last_error}</p>
              )}
              {gmail?.status === "connected" ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    size="sm"
                    onClick={() => syncGmail.mutate()}
                    disabled={syncGmail.isPending}
                  >
                    {syncGmail.isPending && <Spinner data-icon="inline-start" />}
                    Sync Now
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => disconnectGmail.mutate()}
                    disabled={disconnectGmail.isPending}
                  >
                    Disconnect
                  </Button>
                </div>
              ) : (
                <Button
                  size="sm"
                  onClick={() => connectGmail.mutate()}
                  disabled={connectGmail.isPending}
                >
                  Connect Gmail
                </Button>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Chrome Extension</CardTitle>
              <Badge variant="secondary">Manifest V3</Badge>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 text-sm text-muted-foreground">
              <p>Capture job listings directly from any career page or ATS.</p>
              <p className="text-xs">Load `apps/extension/dist` in Chrome.</p>
            </CardContent>
          </Card>
        </div>
      )}

      <SheetsConfigModal open={sheetsModalOpen} onClose={() => setSheetsModalOpen(false)} />
    </PageContainer>
  );
}
