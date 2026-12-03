import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Chrome,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  KeyRound,
  Mail,
  RefreshCw,
  Settings2,
} from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { formatDate } from "@/lib/utils";
import { useReviewEmails } from "../email-review/api";
import {
  useConnectDocs,
  useConnectGmail,
  useConnectSheets,
  useDisconnectDocs,
  useDisconnectGmail,
  useDisconnectSheets,
  useIntegrations,
  useIssueExtensionToken,
  useSyncGmail,
  useSyncSheets,
} from "./api";
import { DocsConfigModal } from "./DocsConfigModal";
import { SheetsConfigModal } from "./SheetsConfigModal";

export function IntegrationsPage() {
  const { data: integrations, isLoading } = useIntegrations();
  const { data: reviewEmails } = useReviewEmails();
  const connectSheets = useConnectSheets();
  const syncSheets = useSyncSheets();
  const disconnectSheets = useDisconnectSheets();
  const connectGmail = useConnectGmail();
  const syncGmail = useSyncGmail();
  const disconnectGmail = useDisconnectGmail();
  const connectDocs = useConnectDocs();
  const disconnectDocs = useDisconnectDocs();
  const issueExtensionToken = useIssueExtensionToken();
  const [sheetsModalOpen, setSheetsModalOpen] = useState(false);
  const [docsModalOpen, setDocsModalOpen] = useState(false);
  const [extensionToken, setExtensionToken] = useState<string | null>(null);
  const [tokenCopied, setTokenCopied] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const sheets = integrations?.find((i) => i.provider === "google_sheets");
  const gmail = integrations?.find((i) => i.provider === "gmail");
  const docs = integrations?.find((i) => i.provider === "google_docs");
  const connectedCount = [sheets, gmail, docs].filter((i) => i?.status === "connected").length;
  const pendingReviewCount = reviewEmails?.length ?? 0;

  return (
    <PageContainer>
      <div className="mb-1 text-[11px] uppercase tracking-wider text-muted-foreground">
        System / Integrations &amp; Sync Hub
      </div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Integrations &amp; Sync Hub
          </h1>
          <p className="mt-1 max-w-2xl text-xs text-muted-foreground">
            Configure external data streams, outbound spreadsheet mirror tables, and browser capture
            workflows. Every connector executes within user-scoped OAuth permissions.
          </p>
        </div>
        <div className="rounded border border-border/70 bg-card px-3 py-1.5 font-mono text-xs text-foreground">
          {connectedCount} / 3 cloud connectors connected
        </div>
      </div>

      {syncNotice && (
        <div className="mb-4 rounded border border-stitch-blue/30 bg-surface-low px-4 py-2.5 text-xs text-foreground">
          {syncNotice}
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col gap-5">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Card key={idx} className="border-border/70 shadow-none">
              <CardContent className="p-6">
                <Skeleton className="h-24 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <Card className="overflow-hidden border-t-2 border-border/70 border-t-stitch-blue shadow-none">
            <CardContent className="flex flex-col gap-4 p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                <div className="flex items-start gap-3.5">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded border border-border/70 bg-surface-low text-stitch-blue">
                    <FileSpreadsheet className="size-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-foreground">Google Sheets Sync</h2>
                      <Badge
                        className={
                          sheets?.status === "connected"
                            ? "rounded bg-stitch-emerald-bg text-[11px] text-stitch-emerald"
                            : "rounded bg-surface-low text-[11px] text-muted-foreground"
                        }
                      >
                        {sheets?.status ?? "disconnected"}
                      </Badge>
                      <span className="rounded bg-surface-subtle px-2 py-0.5 text-[11px] text-muted-foreground">
                        One-way Outbound (ApplyTrack → Sheets)
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Replicate application stages, notes, and timestamps into your private Google
                      Spreadsheet via transactional outbox.
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 gap-6 rounded bg-surface-subtle px-4 py-2.5 text-xs">
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
                      Last Synced
                    </span>
                    <span className="font-mono font-medium text-foreground">
                      {formatDate(sheets?.last_synced_at)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
                      Status
                    </span>
                    <span
                      className={`font-mono font-medium ${
                        sheets?.last_error ? "text-stitch-red" : "text-stitch-emerald"
                      }`}
                    >
                      {sheets?.last_error ? "Error" : "Healthy"}
                    </span>
                  </div>
                </div>
              </div>

              {sheets?.last_error && (
                <div className="rounded border border-destructive/30 bg-stitch-red-bg/40 px-3 py-2 text-xs text-stitch-red">
                  {sheets.last_error}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
                {sheets?.status === "connected" ? (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        className="h-8 gap-1.5 text-xs"
                        onClick={() =>
                          syncSheets.mutate(undefined, {
                            onSuccess: (res) => setSyncNotice(res.message),
                            onError: (err) =>
                              setSyncNotice(err instanceof Error ? err.message : "Sync failed"),
                          })
                        }
                        disabled={syncSheets.isPending}
                      >
                        {syncSheets.isPending ? (
                          <Spinner className="size-3.5" />
                        ) : (
                          <RefreshCw className="size-3.5" />
                        )}
                        Sync Now
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 gap-1.5 text-xs"
                        onClick={() => setSheetsModalOpen(true)}
                      >
                        <Settings2 className="size-3.5" />
                        Configure Sheet
                      </Button>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 text-xs text-destructive hover:bg-stitch-red-bg/40 hover:text-destructive"
                      onClick={() => disconnectSheets.mutate()}
                      disabled={disconnectSheets.isPending}
                    >
                      Disconnect Integration
                    </Button>
                  </>
                ) : (
                  <Button
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() => connectSheets.mutate()}
                    disabled={connectSheets.isPending}
                  >
                    Connect Google Sheets
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-border/70 shadow-none">
            <CardContent className="flex flex-col gap-4 p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                <div className="flex items-start gap-3.5">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded border border-border/70 bg-surface-low text-foreground">
                    <Mail className="size-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-foreground">Gmail Parser API</h2>
                      <Badge
                        className={
                          gmail?.status === "connected"
                            ? "rounded bg-stitch-emerald-bg text-[11px] text-stitch-emerald"
                            : "rounded bg-surface-low text-[11px] text-muted-foreground"
                        }
                      >
                        {gmail?.status ?? "disconnected"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Polls inbound Gmail updates to detect recruiter replies, assessments,
                      interviews, offers, and rejections automatically.
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 gap-6 rounded bg-surface-subtle px-4 py-2.5 text-xs">
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
                      Last Polled
                    </span>
                    <span className="font-mono font-medium text-foreground">
                      {formatDate(gmail?.last_synced_at)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
                      Pending Review
                    </span>
                    <Link
                      to="/email-review"
                      className="font-mono font-medium text-stitch-red hover:underline"
                    >
                      {pendingReviewCount} items
                    </Link>
                  </div>
                </div>
              </div>

              <div className="rounded bg-surface-subtle p-3.5 text-xs text-muted-foreground">
                <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Automated Detection Rules &amp; Safeguard
                </span>
                <ul className="flex flex-col gap-1">
                  <li>• Auto-detects confirmation emails, assessments, interviews, and offers</li>
                  <li>
                    • Routes ambiguous matches to{" "}
                    <Link to="/email-review" className="font-mono text-stitch-blue hover:underline">
                      /email-review
                    </Link>{" "}
                    instead of guessing
                  </li>
                </ul>
              </div>

              {gmail?.last_error && (
                <div className="rounded border border-destructive/30 bg-stitch-red-bg/40 px-3 py-2 text-xs text-stitch-red">
                  {gmail.last_error}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
                {gmail?.status === "connected" ? (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        className="h-8 gap-1.5 text-xs"
                        onClick={() => syncGmail.mutate()}
                        disabled={syncGmail.isPending}
                      >
                        {syncGmail.isPending ? (
                          <Spinner className="size-3.5" />
                        ) : (
                          <RefreshCw className="size-3.5" />
                        )}
                        Sync Now (Force Poll)
                      </Button>
                      <Link to="/email-review">
                        <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs">
                          {pendingReviewCount} Review Items
                          <ArrowRight className="size-3.5" />
                        </Button>
                      </Link>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 text-xs text-destructive hover:bg-stitch-red-bg/40 hover:text-destructive"
                      onClick={() => disconnectGmail.mutate()}
                      disabled={disconnectGmail.isPending}
                    >
                      Disconnect Gmail
                    </Button>
                  </>
                ) : (
                  <Button
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() => connectGmail.mutate()}
                    disabled={connectGmail.isPending}
                  >
                    Connect Gmail
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-border/70 shadow-none">
            <CardContent className="flex flex-col gap-4 p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                <div className="flex items-start gap-3.5">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded border border-border/70 bg-surface-low text-stitch-blue">
                    <FileText className="size-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-foreground">
                        Google Docs AI Tailor
                      </h2>
                      <Badge
                        className={
                          docs?.status === "connected"
                            ? "rounded bg-stitch-emerald-bg text-[11px] text-stitch-emerald"
                            : "rounded bg-surface-low text-[11px] text-muted-foreground"
                        }
                      >
                        {docs?.status ?? "disconnected"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Clones your base resume Google Doc per job application, applies AI-tailored
                      edits while preserving formatting, and returns a direct Docs link.
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 gap-6 rounded bg-surface-subtle px-4 py-2.5 text-xs">
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
                      Base Template
                    </span>
                    <span className="font-mono font-medium text-foreground">
                      {String(docs?.settings?.template_title ?? "Not configured")}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
                      Last Tailored
                    </span>
                    <span className="font-mono font-medium text-foreground">
                      {formatDate(docs?.last_synced_at)}
                    </span>
                  </div>
                </div>
              </div>

              {docs?.last_error && (
                <div className="rounded border border-destructive/30 bg-stitch-red-bg/40 px-3 py-2 text-xs text-stitch-red">
                  {docs.last_error}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
                {docs?.status === "connected" ? (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 gap-1.5 text-xs"
                        onClick={() => setDocsModalOpen(true)}
                      >
                        <Settings2 className="size-3.5" />
                        Configure Base Doc
                      </Button>
                      {Boolean(docs?.settings?.template_document_id) && (
                        <a
                          href={`https://docs.google.com/document/d/${String(
                            docs?.settings?.template_document_id,
                          )}/edit`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <Button size="sm" variant="ghost" className="h-8 gap-1 text-xs">
                            Open Base Doc
                            <ArrowRight className="size-3.5" />
                          </Button>
                        </a>
                      )}
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 text-xs text-destructive hover:bg-stitch-red-bg/40 hover:text-destructive"
                      onClick={() => disconnectDocs.mutate()}
                      disabled={disconnectDocs.isPending}
                    >
                      Disconnect Google Docs
                    </Button>
                  </>
                ) : (
                  <Button
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() => connectDocs.mutate()}
                    disabled={connectDocs.isPending}
                  >
                    Connect Google Docs
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-t-2 border-border/70 border-t-stitch-emerald-dot shadow-none">
            <CardContent className="flex flex-col gap-4 p-5 sm:p-6">
              <div className="flex items-start gap-3.5">
                <div className="flex size-10 shrink-0 items-center justify-center rounded border border-border/70 bg-surface-low text-foreground">
                  <Chrome className="size-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-foreground">Browser Extension</h2>
                    <Badge className="rounded bg-stitch-emerald-bg text-[11px] text-stitch-emerald">
                      Manifest V3
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Capture job postings directly from LinkedIn, Greenhouse, Lever, Workday, and
                    custom career pages into your ApplyTrack workspace.
                  </p>
                </div>
              </div>

              <div className="rounded bg-surface-subtle p-4 text-xs text-muted-foreground">
                <span className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Unpacked Extension Install Sequence
                </span>
                <ol className="flex flex-col gap-1.5">
                  <li>
                    <span className="mr-2 font-mono font-semibold text-foreground">01</span>
                    Download and unzip <code className="rounded bg-surface-high px-1 py-0.5 font-mono text-[11px]">applytrack-extension.zip</code>.
                  </li>
                  <li>
                    <span className="mr-2 font-mono font-semibold text-foreground">02</span>
                    Open <code className="rounded bg-surface-high px-1 py-0.5 font-mono text-[11px]">chrome://extensions</code>, enable Developer Mode, and click <strong>Load unpacked</strong>.
                  </li>
                  <li>
                    <span className="mr-2 font-mono font-semibold text-foreground">03</span>
                    In the extension popup, click <strong>API</strong> to set your ApplyTrack URL and paste your Extension Token.
                  </li>
                </ol>
              </div>

              {extensionToken && (
                <div className="rounded border border-border/70 bg-surface-subtle p-3 text-xs">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="font-semibold text-foreground">
                      Extension Token (valid 30 days)
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Paste in Extension → API settings
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      readOnly
                      type="password"
                      value={extensionToken}
                      className="h-8 font-mono text-xs"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 shrink-0 gap-1.5 text-xs"
                      onClick={() => {
                        navigator.clipboard.writeText(extensionToken);
                        setTokenCopied(true);
                        setTimeout(() => setTokenCopied(false), 2000);
                      }}
                    >
                      {tokenCopied ? <Check className="size-3.5 text-stitch-emerald" /> : <Copy className="size-3.5" />}
                      {tokenCopied ? "Copied" : "Copy"}
                    </Button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-4">
                <a href="/downloads/applytrack-extension.zip" download="applytrack-extension.zip">
                  <Button size="sm" className="h-8 gap-1.5 text-xs">
                    <Download className="size-3.5" />
                    Download Extension (.zip)
                  </Button>
                </a>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 text-xs"
                  disabled={issueExtensionToken.isPending}
                  onClick={() =>
                    issueExtensionToken.mutate(undefined, {
                      onSuccess: (data) => setExtensionToken(data.access_token),
                    })
                  }
                >
                  {issueExtensionToken.isPending ? (
                    <Spinner className="size-3.5" />
                  ) : (
                    <KeyRound className="size-3.5" />
                  )}
                  Generate Extension Token
                </Button>
              </div>
            </CardContent>
          </Card>

        </div>
      )}

      <SheetsConfigModal open={sheetsModalOpen} onClose={() => setSheetsModalOpen(false)} />
      <DocsConfigModal open={docsModalOpen} onClose={() => setDocsModalOpen(false)} />
    </PageContainer>
  );
}
