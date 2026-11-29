import { useEffect, useState } from "react";
import {
  BrainCircuit,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  HelpCircle,
  Lightbulb,
  MessageSquare,
  Settings2,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  fetchInterviewPrep,
  getWebLLMConfig,
  saveWebLLMConfig,
  type InterviewPrepResult,
  type WebLLMConfig,
} from "@/lib/ai-client";

interface InterviewPrepCardProps {
  roleTitle: string;
  companyName: string;
  jobDescription?: string | null;
  candidateNotes?: string | null;
  onAppendNotes?: (text: string) => void;
}

export function InterviewPrepCard({
  roleTitle,
  companyName,
  jobDescription,
  candidateNotes,
  onAppendNotes,
}: InterviewPrepCardProps) {
  const [llmConfig, setLlmConfig] = useState<WebLLMConfig>(getWebLLMConfig());
  const [prep, setPrep] = useState<InterviewPrepResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [appended, setAppended] = useState(false);

  useEffect(() => {
    setLlmConfig(getWebLLMConfig());
  }, []);

  async function handleGenerate() {
    setLoading(true);
    try {
      const res = await fetchInterviewPrep({
        config: llmConfig,
        roleTitle,
        companyName,
        jobDescription,
        candidateNotes,
      });
      setPrep(res);
    } finally {
      setLoading(false);
    }
  }

  function handleSaveConfig() {
    saveWebLLMConfig(llmConfig);
    setConfigOpen(false);
  }

  function formatFullText(data: InterviewPrepResult): string {
    const lines = [
      `=== AI INTERVIEW PREPARATION DOSSIER ===`,
      `Role: ${roleTitle} at ${companyName}`,
      ``,
      `--- TECHNICAL & ROLE QUESTIONS ---`,
      ...data.roleQuestions.map(
        (q, i) => `${i + 1}. ${q.question}\n   Context: ${q.context}\n`
      ),
      `--- BEHAVIORAL QUESTIONS ---`,
      ...data.behavioralQuestions.map(
        (q, i) => `${i + 1}. ${q.question}\n   Strategy: ${q.tip}\n`
      ),
      `--- TALKING POINTS ---`,
      ...data.talkingPoints.map((tp) => `• ${tp}`),
      ``,
      `--- QUESTIONS FOR THE INTERVIEWER ---`,
      ...data.reverseQuestions.map((rq, i) => `${i + 1}. ${rq}`),
    ];
    return lines.join("\n");
  }

  function handleCopyAll() {
    if (!prep) return;
    navigator.clipboard.writeText(formatFullText(prep));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleAppend() {
    if (!prep || !onAppendNotes) return;
    onAppendNotes(formatFullText(prep));
    setAppended(true);
    setTimeout(() => setAppended(false), 2500);
  }

  return (
    <Card className="border-border/70 shadow-none">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 pb-3">
        <div className="flex items-center gap-2">
          <BrainCircuit className="size-4 text-stitch-blue" />
          <CardTitle className="text-xs font-semibold uppercase tracking-wider">
            AI Interview Prep &amp; Role Dossier
          </CardTitle>
          <Badge className="bg-stitch-blue-bg text-[10px] text-stitch-blue">
            Smart Brief
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs text-muted-foreground"
            onClick={() => setConfigOpen(!configOpen)}
          >
            <Settings2 className="size-3" />
            LLM Config
            {configOpen ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
          </Button>

          <Button
            size="sm"
            className="h-7 gap-1.5 bg-stitch-blue text-xs text-white hover:bg-stitch-blue/90"
            disabled={loading}
            onClick={handleGenerate}
          >
            {loading ? <Spinner className="size-3" /> : <Sparkles className="size-3" />}
            {prep ? "Regenerate Prep" : "Generate Interview Prep"}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        {/* Inline LLM Config Panel */}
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

        {/* Empty State */}
        {!prep && !loading && (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <div className="flex size-10 items-center justify-center rounded-full bg-surface-low text-muted-foreground">
              <Sparkles className="size-5" />
            </div>
            <p className="mt-2 text-xs font-medium text-foreground">
              Prepare for your interview with {companyName}
            </p>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              Analyzes the role requirements and generates anticipated technical questions,
              situational strategies, and impactful reverse questions.
            </p>
            <Button
              size="sm"
              className="mt-3 h-8 gap-1.5 text-xs"
              onClick={handleGenerate}
            >
              <Sparkles className="size-3.5" />
              Generate Prep Dossier
            </Button>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-10">
            <Spinner className="size-6 text-stitch-blue" />
            <p className="mt-3 text-xs text-muted-foreground">
              Analyzing job description and synthesizing interview prep...
            </p>
          </div>
        )}

        {/* Generated Dossier */}
        {prep && !loading && (
          <div className="flex flex-col gap-5">
            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <Badge className="bg-stitch-emerald-bg text-[10px] text-stitch-emerald">
                  Tailored to {roleTitle}
                </Badge>
                <span className="text-[11px] text-muted-foreground">
                  5 Technical · 3 Behavioral · 3 Questions for Interviewer
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 gap-1 text-xs"
                  onClick={handleCopyAll}
                >
                  {copied ? <Check className="size-3 text-stitch-emerald" /> : <Copy className="size-3" />}
                  {copied ? "Copied!" : "Copy All"}
                </Button>
                {onAppendNotes && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 gap-1 text-xs"
                    onClick={handleAppend}
                  >
                    {appended ? <Check className="size-3 text-stitch-emerald" /> : <FileText className="size-3" />}
                    {appended ? "Added to Notes!" : "Save to Application Notes"}
                  </Button>
                )}
              </div>
            </div>

            {/* Technical & Role Questions */}
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <HelpCircle className="size-3.5 text-stitch-blue" />
                <span>Anticipated Technical &amp; Role-Specific Questions</span>
              </div>
              <div className="flex flex-col gap-2.5">
                {prep.roleQuestions.map((item, idx) => (
                  <div key={idx} className="rounded border border-border/60 bg-surface-subtle p-3">
                    <p className="text-xs font-semibold text-foreground">
                      {idx + 1}. {item.question}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      <span className="font-semibold text-stitch-blue">Angle to address: </span>
                      {item.context}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Behavioral Questions */}
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Lightbulb className="size-3.5 text-stitch-emerald" />
                <span>Situational &amp; Culture Alignment Questions</span>
              </div>
              <div className="flex flex-col gap-2.5">
                {prep.behavioralQuestions.map((item, idx) => (
                  <div key={idx} className="rounded border border-border/60 bg-surface-subtle p-3">
                    <p className="text-xs font-semibold text-foreground">
                      {idx + 1}. {item.question}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      <span className="font-semibold text-stitch-emerald">STAR Strategy: </span>
                      {item.tip}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Reverse Questions for Interviewer */}
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <MessageSquare className="size-3.5 text-purple-600 dark:text-purple-400" />
                <span>High-Impact Reverse Questions to Ask the Interviewer</span>
              </div>
              <ul className="flex flex-col gap-2 rounded border border-border/60 bg-surface-subtle p-3 text-xs text-foreground">
                {prep.reverseQuestions.map((rq, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                      Q{idx + 1}.
                    </span>
                    <span>{rq}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
