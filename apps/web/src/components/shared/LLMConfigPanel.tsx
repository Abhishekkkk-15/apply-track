import { useEffect, useState, type FormEvent } from "react";
import { Check, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import {
  fetchWebAvailableModels,
  getWebLLMConfig,
  saveWebLLMConfig,
  subscribeWebLLMConfig,
  type WebLLMConfig,
} from "@/lib/ai-client";

const PROVIDER_PRESETS = [
  { label: "OpenAI", url: "https://api.openai.com/v1" },
  { label: "OpenRouter", url: "https://openrouter.ai/api/v1" },
  { label: "Groq", url: "https://api.groq.com/openai/v1" },
  { label: "Together", url: "https://api.together.xyz/v1" },
  { label: "Ollama (Local)", url: "http://localhost:11434/v1" },
];

interface LLMConfigPanelProps {
  compact?: boolean;
  onSaved?: () => void;
}

export function LLMConfigPanel({ compact = false, onSaved }: LLMConfigPanelProps) {
  const [config, setConfig] = useState<WebLLMConfig>(getWebLLMConfig);
  const [fetching, setFetching] = useState(false);
  const [customModelMode, setCustomModelMode] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    return subscribeWebLLMConfig((next) => setConfig(next));
  }, []);

  async function handleFetchModels() {
    setFetching(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const models = await fetchWebAvailableModels(config.endpoint, config.apiKey);
      const nextModel = models.includes(config.selectedModel)
        ? config.selectedModel
        : models[0] || config.selectedModel;
      const updated = saveWebLLMConfig({
        ...config,
        availableModels: models,
        selectedModel: nextModel,
      });
      setConfig(updated);
      setCustomModelMode(models.length === 0);
      setStatusMsg(`Fetched ${models.length} models and saved endpoint.`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to fetch models from endpoint.");
    } finally {
      setFetching(false);
    }
  }

  function handleSave(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const updated = saveWebLLMConfig(config);
    setConfig(updated);
    setStatusMsg("AI settings saved locally.");
    onSaved?.();
  }

  const showSelect = config.availableModels.length > 0 && !customModelMode;

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-3 text-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Presets:
        </span>
        {PROVIDER_PRESETS.map((preset) => (
          <Button
            key={preset.label}
            type="button"
            variant={config.endpoint === preset.url ? "default" : "outline"}
            size="sm"
            className="h-6 px-2 text-[11px]"
            onClick={() => {
              setErrorMsg(null);
              setStatusMsg(null);
              setConfig({ ...config, endpoint: preset.url });
            }}
          >
            {preset.label}
          </Button>
        ))}
      </div>

      <div className={compact ? "grid gap-2.5 sm:grid-cols-2" : "grid gap-3 sm:grid-cols-2"}>
        <div>
          <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            OpenAI-Compatible Base URL *
          </label>
          <Input
            type="url"
            required
            className="h-8 font-mono text-xs"
            placeholder="https://api.openai.com/v1"
            value={config.endpoint}
            onChange={(e) => setConfig({ ...config, endpoint: e.target.value })}
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            API Key (Optional for Local)
          </label>
          <Input
            type="password"
            className="h-8 font-mono text-xs"
            placeholder="sk-..."
            value={config.apiKey}
            onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
          />
        </div>
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between gap-2">
          <label className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Model *
          </label>
          {config.availableModels.length > 0 && (
            <button
              type="button"
              className="text-[11px] font-medium text-stitch-blue hover:underline"
              onClick={() => setCustomModelMode((prev) => !prev)}
            >
              {customModelMode ? "Select from fetched models" : "Enter custom model ID"}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {showSelect ? (
            <Select
              value={config.selectedModel}
              onValueChange={(val) => {
                if (val) setConfig({ ...config, selectedModel: val });
              }}
            >
              <SelectTrigger className="h-8 flex-1 font-mono text-xs">
                <SelectValue placeholder="Choose a model" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {config.availableModels.map((modelId) => (
                    <SelectItem key={modelId} value={modelId} className="font-mono text-xs">
                      {modelId}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          ) : (
            <Input
              required
              className="h-8 flex-1 font-mono text-xs"
              placeholder="gpt-4o-mini, llama-3.3-70b-versatile, qwen2.5:14b..."
              value={config.selectedModel}
              onChange={(e) => setConfig({ ...config, selectedModel: e.target.value })}
            />
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 shrink-0 gap-1.5 text-xs"
            disabled={fetching || !config.endpoint.trim()}
            onClick={handleFetchModels}
          >
            {fetching ? <Spinner className="size-3.5" /> : <RefreshCw className="size-3.5" />}
            {fetching ? "Fetching..." : "Fetch Models"}
          </Button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded border border-destructive/30 bg-stitch-red-bg/40 px-3 py-2 text-xs text-stitch-red">
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div className="flex items-center gap-1.5 rounded border border-stitch-emerald/40 bg-stitch-emerald-bg/20 px-3 py-2 text-xs text-stitch-emerald">
          <Check className="size-3.5" />
          <span>{statusMsg}</span>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 pt-1">
        <span className="text-[11px] text-muted-foreground">
          Stored only in your browser&apos;s local storage; never sent to ApplyTrack servers.
        </span>
        <Button type="submit" size="sm" className="h-8 shrink-0 text-xs">
          Save AI Settings
        </Button>
      </div>
    </form>
  );
}
