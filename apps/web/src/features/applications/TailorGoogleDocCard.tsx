import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  ExternalLink,
  FileText,
  Plus,
  Settings2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import {
  generateDocTailorEdits,
  getWebLLMConfig,
  saveWebLLMConfig,
  type DocTailorSuggestion,
  type WebLLMConfig,
} from "@/lib/ai-client";
import {
  useFetchDocsTemplate,
  useIntegrations,
  useTailorGoogleDoc,
  type DocsTailorResponse,
} from "../integrations/api";

interface EditableEdit extends DocTailorSuggestion {
  enabled: boolean;
}

interface TailorGoogleDocCardProps {
  applicationId: string;
  roleTitle: string;
  companyName: string;
  jobDescription?: string | null;
}

export function TailorGoogleDocCard({
  applicationId,
  roleTitle,
  companyName,
  jobDescription,
}: TailorGoogleDocCardProps) {
  const { data: integrations } = useIntegrations();
  const fetchTemplate = useFetchDocsTemplate();
  const tailorDoc = useTailorGoogleDoc(applicationId);

  const [llmConfig, setLlmConfig] = useState<WebLLMConfig>(getWebLLMConfig());
  const [configOpen, setConfigOpen] = useState(false);
  const [docTitle, setDocTitle] = useState(`Resume - ${companyName} - ${roleTitle}`);
  const [edits, setEdits] = useState<EditableEdit[] | null>(null);
  const [tailoringAI, setTailoringAI] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdDoc, setCreatedDoc] = useState<DocsTailorResponse | null>(null);

  const docsIntegration = integrations?.find((i) => i.provider === "google_docs");
  const isConnected = docsIntegration?.status === "connected";
  const templateId = docsIntegration?.settings?.template_document_id as string | undefined;
  const templateTitle = docsIntegration?.settings?.template_title as string | undefined;

  async function handleGenerateEdits() {
    setErrorMsg(null);
    setCreatedDoc(null);
    setTailoringAI(true);
    try {
      const tpl = await fetchTemplate.mutateAsync(undefined);
      const suggestions = await generateDocTailorEdits({
        config: llmConfig,
        docText: tpl.full_text,
        roleTitle,
        companyName,
        jobDescription,
      });
      setEdits(suggestions.map((s) => ({ ...s, enabled: true })));
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to tailor Google Doc.");
    } finally {
      setTailoringAI(false);
    }
  }

  async function handleCreateDoc() {
    if (!edits) return;
    setErrorMsg(null);
    const activeReplacements = edits
      .filter((e) => e.enabled && e.find.trim() && e.find !== e.replace)
      .map((e) => ({ find: e.find, replace: e.replace }));

    try {
      const res = await tailorDoc.mutateAsync({
        title: docTitle.trim() || `Resume - ${companyName} - ${roleTitle}`,
        application_id: applicationId,
        replacements: activeReplacements,
      });
      setCreatedDoc(res);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to create tailored Google Doc.");
    }
  }

  function handleSaveConfig() {
    saveWebLLMConfig(llmConfig);
    setConfigOpen(false);
  }

  const busy = fetchTemplate.isPending || tailoringAI;

  return (
    <Card className="border-border/70 shadow-none">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 pb-3">
        <div className="flex items-center gap-2">
          <FileText className="size-4 text-stitch-blue" />
          <CardTitle className="text-xs font-semibold uppercase tracking-wider">
            Google Docs AI Resume Tailor
          </CardTitle>
          {templateTitle && (
            <Badge className="bg-surface-low text-[10px] text-muted-foreground">
              Base: {templateTitle}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs text-muted-foreground"
            onClick={() => setConfigOpen((prev) => !prev)}
          >
            <Settings2 className="size-3" />
            LLM Config
          </Button>
          {isConnected && templateId && (
            <Button
              size="sm"
              className="h-7 gap-1.5 bg-stitch-blue text-xs text-white hover:bg-stitch-blue/90"
              disabled={busy}
              onClick={handleGenerateEdits}
            >
              {busy ? <Spinner className="size-3" /> : <Sparkles className="size-3" />}
              {edits ? "Re-Analyze Doc" : "Tailor Google Doc"}
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        {configOpen && (
          <div className="mb-4 rounded border border-border/70 bg-surface-subtle p-3 text-xs">
            <span className="mb-2 block font-semibold text-foreground">
              Client AI Endpoint Configuration (Saved Locally in Browser)
            </span>
            <div className="grid gap-2.5 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[10px] text-muted-foreground">Endpoint</label>
                <Input
                  className="h-8 text-xs"
                  placeholder="https://api.openai.com/v1"
                  value={llmConfig.endpoint}
                  onChange={(e) => setLlmConfig({ ...llmConfig, endpoint: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] text-muted-foreground">API Key</label>
                <Input
                  type="password"
                  className="h-8 text-xs"
                  placeholder="sk-..."
                  value={llmConfig.apiKey}
                  onChange={(e) => setLlmConfig({ ...llmConfig, apiKey: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] text-muted-foreground">Model</label>
                <Input
                  className="h-8 text-xs"
                  placeholder="gpt-4o-mini"
                  value={llmConfig.selectedModel}
                  onChange={(e) => setLlmConfig({ ...llmConfig, selectedModel: e.target.value })}
                />
              </div>
            </div>
            <div className="mt-2.5 flex justify-end">
              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={handleSaveConfig}>
                Save AI Settings
              </Button>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 rounded border border-destructive/30 bg-stitch-red-bg/40 px-3 py-2 text-xs text-stitch-red">
            {errorMsg}
          </div>
        )}

        {!isConnected || !templateId ? (
          <div className="flex flex-col items-center justify-center py-5 text-center">
            <p className="text-xs font-medium text-foreground">
              {!isConnected
                ? "Connect Google Docs to clone & tailor your resume automatically"
                : "Configure your Base Google Doc template to get started"}
            </p>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              ApplyTrack clones your existing Google Doc, applies AI-tailored text replacements
              while keeping your formatting intact, and gives you a direct Google Docs link.
            </p>
            <Link to="/integrations" className="mt-3">
              <Button size="sm" variant="outline" className="h-8 text-xs">
                Open Integrations Hub
              </Button>
            </Link>
          </div>
        ) : createdDoc ? (
          <div className="flex flex-col gap-3 rounded border border-stitch-emerald/40 bg-stitch-emerald-bg/20 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-stitch-emerald">
              <Check className="size-4" />
              Tailored Google Doc Created ({createdDoc.replacements_applied} edits applied)
            </div>
            <p className="text-xs text-muted-foreground">
              Saved as <span className="font-medium text-foreground">{createdDoc.title}</span> and
              logged to this application&apos;s timeline.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <a href={createdDoc.document_url} target="_blank" rel="noreferrer">
                <Button size="sm" className="h-8 gap-1.5 bg-stitch-blue text-xs text-white">
                  Open in Google Docs
                  <ExternalLink className="size-3.5" />
                </Button>
              </a>
              <Button
                size="sm"
                variant="outline"
                className="h-8 text-xs"
                onClick={() => setCreatedDoc(null)}
              >
                Create Another Version
              </Button>
            </div>
          </div>
        ) : edits === null ? (
          <div className="flex flex-col items-center justify-center py-5 text-center">
            <p className="text-xs text-muted-foreground">
              Reads <span className="font-medium text-foreground">{templateTitle}</span>, suggests
              role-aligned edits using AI, and exports a fresh Google Doc copy.
            </p>
            <Button
              size="sm"
              className="mt-3 h-8 gap-1.5 text-xs"
              disabled={busy}
              onClick={handleGenerateEdits}
            >
              {busy ? <Spinner className="size-3.5" /> : <Sparkles className="size-3.5" />}
              {busy ? "Reading Doc & Generating Edits..." : "Load & Suggest AI Edits"}
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                New Google Doc Title
              </label>
              <Input
                className="h-8 text-xs"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
              />
            </div>

            {edits.length === 0 ? (
              <p className="rounded bg-surface-subtle p-3 text-xs text-muted-foreground">
                No verbatim replacement suggestions matched automatically. You can add a custom
                find-and-replace edit below or clone as-is.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {edits.map((edit, idx) => (
                  <div
                    key={idx}
                    className={`rounded border p-3 text-xs ${
                      edit.enabled ? "border-border/70 bg-surface-subtle" : "border-border/40 opacity-60"
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 font-medium text-foreground">
                        <input
                          type="checkbox"
                          checked={edit.enabled}
                          onChange={(e) => {
                            const next = [...edits];
                            next[idx] = { ...edit, enabled: e.target.checked };
                            setEdits(next);
                          }}
                        />
                        <span>{edit.reason || "Suggested edit"}</span>
                      </label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 px-1.5 text-muted-foreground hover:text-destructive"
                        onClick={() => setEdits(edits.filter((_, i) => i !== idx))}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div>
                        <span className="mb-1 block text-[10px] uppercase text-muted-foreground">
                          Original Text (Exact Match)
                        </span>
                        <Textarea
                          rows={2}
                          className="text-xs"
                          value={edit.find}
                          onChange={(e) => {
                            const next = [...edits];
                            next[idx] = { ...edit, find: e.target.value };
                            setEdits(next);
                          }}
                        />
                      </div>
                      <div>
                        <span className="mb-1 block text-[10px] uppercase text-stitch-emerald">
                          Tailored Replacement
                        </span>
                        <Textarea
                          rows={2}
                          className="text-xs"
                          value={edit.replace}
                          onChange={(e) => {
                            const next = [...edits];
                            next[idx] = { ...edit, replace: e.target.value };
                            setEdits(next);
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1 text-xs"
                onClick={() =>
                  setEdits([
                    ...edits,
                    { find: "", replace: "", reason: "Custom replacement", enabled: true },
                  ])
                }
              >
                <Plus className="size-3.5" />
                Add Edit
              </Button>

              <Button
                type="button"
                size="sm"
                className="h-8 gap-1.5 bg-stitch-blue text-xs text-white hover:bg-stitch-blue/90"
                disabled={tailorDoc.isPending}
                onClick={handleCreateDoc}
              >
                {tailorDoc.isPending ? (
                  <Spinner className="size-3.5" />
                ) : (
                  <FileText className="size-3.5" />
                )}
                {tailorDoc.isPending ? "Cloning & Applying Edits..." : "Create Tailored Google Doc"}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
