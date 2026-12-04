export interface WebLLMConfig {
  endpoint: string;
  apiKey: string;
  selectedModel: string;
  availableModels: string[];
  customSystemPrompt: string;
}

export interface InterviewPrepResult {
  roleQuestions: Array<{ question: string; context: string }>;
  behavioralQuestions: Array<{ question: string; tip: string }>;
  talkingPoints: string[];
  reverseQuestions: string[];
}

const STORAGE_KEY = "applytrack_web_llm";
const LLM_CONFIG_EVENT = "applytrack:llm-config-changed";

export const DEFAULT_WEB_LLM_CONFIG: WebLLMConfig = {
  endpoint: "https://api.openai.com/v1",
  apiKey: "",
  selectedModel: "gpt-4o-mini",
  availableModels: [],
  customSystemPrompt: "",
};

export function normalizeWebBaseUrl(endpoint: string): string {
  const cleaned = endpoint.trim().replace(/\/+$/, "");
  return cleaned || DEFAULT_WEB_LLM_CONFIG.endpoint;
}

export function getWebLLMConfig(): WebLLMConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_WEB_LLM_CONFIG };
    const parsed = JSON.parse(raw);
    return {
      endpoint: parsed.endpoint || DEFAULT_WEB_LLM_CONFIG.endpoint,
      apiKey: parsed.apiKey || "",
      selectedModel: parsed.selectedModel || DEFAULT_WEB_LLM_CONFIG.selectedModel,
      availableModels: Array.isArray(parsed.availableModels) ? parsed.availableModels : [],
      customSystemPrompt:
        typeof parsed.customSystemPrompt === "string" ? parsed.customSystemPrompt : "",
    };
  } catch {
    return { ...DEFAULT_WEB_LLM_CONFIG };
  }
}

export function saveWebLLMConfig(config: Partial<WebLLMConfig>): WebLLMConfig {
  const current = getWebLLMConfig();
  const updated = { ...current, ...config };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(LLM_CONFIG_EVENT));
    }
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function subscribeWebLLMConfig(listener: (config: WebLLMConfig) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => listener(getWebLLMConfig());
  window.addEventListener(LLM_CONFIG_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(LLM_CONFIG_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

export async function fetchWebAvailableModels(
  endpoint: string,
  apiKey: string,
): Promise<string[]> {
  const base = normalizeWebBaseUrl(endpoint);
  const url = base.endsWith("/models") ? base : `${base}/models`;

  const headers: Record<string, string> = { Accept: "application/json" };
  if (apiKey.trim()) {
    headers.Authorization = `Bearer ${apiKey.trim()}`;
  }

  const res = await fetch(url, { method: "GET", headers });
  if (!res.ok) {
    const errorText = await res.text().catch(() => "");
    throw new Error(
      `Failed to fetch models (${res.status} ${res.statusText})${errorText ? `: ${errorText.slice(0, 120)}` : ""}`,
    );
  }

  const data = (await res.json()) as any;
  let models: string[] = [];
  if (Array.isArray(data?.data)) {
    models = data.data.map((m: any) => m?.id).filter(Boolean);
  } else if (Array.isArray(data?.models)) {
    models = data.models.map((m: any) => m?.name || m?.id).filter(Boolean);
  } else if (Array.isArray(data)) {
    models = data.map((m: any) => (typeof m === "string" ? m : m?.id || m?.name)).filter(Boolean);
  }

  return Array.from(new Set(models)).sort();
}

export function generateFallbackInterviewPrep(
  roleTitle: string,
  companyName: string
): InterviewPrepResult {
  return {
    roleQuestions: [
      {
        question: `How would you architect a scalable service to support ${companyName}'s core product requirements?`,
        context: "Focus on database choices, API boundaries, and failure isolation.",
      },
      {
        question: `What are the most common latency or scaling bottlenecks in ${roleTitle} work, and how do you monitor them?`,
        context: "Cite metrics like p95/p99 latency, database connection pooling, and caching.",
      },
      {
        question: `Describe a recent technical decision you made where you had to balance engineering perfection with shipping speed.`,
        context: "Demonstrate pragmatism, trade-off analysis, and iterative delivery.",
      },
      {
        question: `How do you approach testing, CI/CD, and zero-downtime deployments?`,
        context: "Highlight automated test pyramids, blue/green or canary rollouts, and rollback strategies.",
      },
      {
        question: `Tell me about a complex bug in production that was difficult to diagnose. How did you resolve it?`,
        context: "Explain systematic debugging, root cause analysis, and post-incident prevention.",
      },
    ],
    behavioralQuestions: [
      {
        question: `Why ${companyName}, and what excites you about this stage of the company?`,
        tip: "Reference recent company milestones, technical challenges, or mission alignment.",
      },
      {
        question: `Tell me about a time you disagreed with an architectural decision or timeline. How did you handle it?`,
        tip: "Show collaborative disagreement, data-backed reasoning, and commitment once decided.",
      },
      {
        question: `Describe a scenario where requirements changed midway through a sprint. How did you adapt?`,
        tip: "Emphasize communication with stakeholders and prioritization.",
      },
    ],
    talkingPoints: [
      `Deep experience aligning technical implementations with business outcomes.`,
      `Track record of diagnosing root causes rather than patching symptoms.`,
      `Comfort working autonomously with modern asynchronous and modular systems.`,
    ],
    reverseQuestions: [
      `What does success look like for this ${roleTitle} role in the first 90 days?`,
      `How does the engineering team balance roadmap feature velocity with paying down technical debt?`,
      `What is the most challenging technical hurdle ${companyName} is aiming to solve this upcoming quarter?`,
    ],
  };
}

export async function fetchInterviewPrep(options: {
  config: WebLLMConfig;
  roleTitle: string;
  companyName: string;
  jobDescription?: string | null;
  candidateNotes?: string | null;
}): Promise<InterviewPrepResult> {
  const fallback = generateFallbackInterviewPrep(options.roleTitle, options.companyName);

  if (!options.config.endpoint || !options.config.selectedModel) {
    return fallback;
  }

  const endpoint = options.config.endpoint.trim().replace(/\/+$/, "");
  const url = endpoint.endsWith("/chat/completions") ? endpoint : `${endpoint}/chat/completions`;

  const systemPrompt = `You are a Principal Engineering Interviewer and Hiring Committee Member. Generate a high-yield interview preparation dossier for a candidate.
Return a valid JSON object strictly matching this schema:
{
  "roleQuestions": [
    { "question": "<Specific technical or architectural question tailored to the job requirements>", "context": "<Key angle to address and what interviewers look for>" }
  ],
  "behavioralQuestions": [
    { "question": "<Culture/behavioral question matching the company and role>", "tip": "<Specific strategy or STAR angle to highlight>" }
  ],
  "talkingPoints": [
    "<High-impact architectural or leadership experience point>"
  ],
  "reverseQuestions": [
    "<Insightful question the candidate should ask the interviewer at the end of the call>"
  ]
}
Include exactly 5 roleQuestions, 3 behavioralQuestions, 3 talkingPoints, and 3 reverseQuestions.
No markdown code fences or conversational text outside the JSON.`;

  const userPrompt = `Target Role: ${options.roleTitle}
Company: ${options.companyName}
Job Description:
${options.jobDescription ? options.jobDescription.slice(0, 3000) : "Not available"}

Candidate Background Notes:
${options.candidateNotes || "Experienced engineer focusing on robust systems"}

Generate tailored, challenging, and insightful interview prep:`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (options.config.apiKey.trim()) {
    headers.Authorization = `Bearer ${options.config.apiKey.trim()}`;
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: options.config.selectedModel,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.4,
      }),
    });

    if (!res.ok) return fallback;

    const data = (await res.json()) as any;
    const content = data?.choices?.[0]?.message?.content;
    if (!content) return fallback;

    const cleaned = content.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "").trim();
    const parsed = JSON.parse(cleaned);

    return {
      roleQuestions: Array.isArray(parsed.roleQuestions) && parsed.roleQuestions.length > 0 ? parsed.roleQuestions : fallback.roleQuestions,
      behavioralQuestions: Array.isArray(parsed.behavioralQuestions) && parsed.behavioralQuestions.length > 0 ? parsed.behavioralQuestions : fallback.behavioralQuestions,
      talkingPoints: Array.isArray(parsed.talkingPoints) && parsed.talkingPoints.length > 0 ? parsed.talkingPoints : fallback.talkingPoints,
      reverseQuestions: Array.isArray(parsed.reverseQuestions) && parsed.reverseQuestions.length > 0 ? parsed.reverseQuestions : fallback.reverseQuestions,
    };
  } catch {
    return fallback;
  }
}

export interface DocTailorSuggestion {
  find: string;
  replace: string;
  reason: string;
}

export interface DocStyledRunHint {
  text: string;
  bold: boolean;
  italic: boolean;
}

function sanitizeTailorReplacement(find: string, replace: string): string {
  let out = replace.replace(/\r\n/g, "\n").trim();
  // Strip accidental Markdown bold/italic/code wrappers (Google Docs uses native styles)
  out = out.replace(/\*\*(.+?)\*\*/g, "$1").replace(/__(.+?)__/g, "$1").replace(/`(.+?)`/g, "$1");
  // Strip accidental leading bullet markers unless `find` started with one
  if (!/^\s*[-•*]\s+/.test(find)) {
    out = out.replace(/^\s*[-•*]\s+/, "");
  }
  // Keep single-line replacements single-line so paragraph breaks are preserved
  if (!find.includes("\n")) {
    out = out.replace(/\n+/g, " ").trim();
  }
  return out;
}

export async function generateDocTailorEdits(options: {
  config: WebLLMConfig;
  docText: string;
  roleTitle: string;
  companyName: string;
  jobDescription?: string | null;
  runs?: DocStyledRunHint[];
  customSystemPrompt?: string;
}): Promise<DocTailorSuggestion[]> {
  if (!options.config.endpoint.trim() || !options.config.selectedModel.trim()) {
    throw new Error("Configure your LLM endpoint and model in AI Settings first.");
  }

  const endpoint = normalizeWebBaseUrl(options.config.endpoint);
  const url = endpoint.endsWith("/chat/completions") ? endpoint : `${endpoint}/chat/completions`;

  const baseSystemPrompt = `You are an expert technical resume editor. Given a candidate's Google Doc text and a target job description, suggest 3 to 6 targeted text replacements to tailor the resume to the role.
CRITICAL RULES FOR ACCURACY & GOOGLE DOCS FORMATTING:
1. Never fabricate fake jobs, degrees, metrics, or skills the candidate does not have. Only reframe, emphasize, and mirror relevant terminology from their existing content.
2. Each "find" value MUST be an exact verbatim substring from the provided document text so Google Docs replaceAllText can match it cleanly.
3. Preserve inline formatting: if a line has a bold label prefix (e.g. "Languages: Python, Go"), set "find" to ONLY the unbolded/non-prefix portion (e.g. "Python, Go") or stay inside a single styled text run so bold headings, prefixes, and italics are never overwritten.
4. Never emit Markdown (**bold**, __italic__, \`code\`, # headings), HTML tags, extra leading bullet symbols (•, -, *), or extra newlines—Google Docs already applies native styling and bullets.
5. Match the original capitalization, verb tense, punctuation style (trailing period or not), and approximate character length (±15%) of "find" so the page layout and line wrapping stay intact.
6. Never modify candidate name, contact details, company names, employment dates, job titles, or degrees unless explicitly instructed below.
Return strictly valid JSON:
{
  "edits": [
    { "find": "<exact verbatim substring>", "replace": "<tailored replacement>", "reason": "<short reason>" }
  ]
}`;

  const extraPrompt = (options.customSystemPrompt ?? options.config.customSystemPrompt ?? "").trim();
  const systemPrompt = extraPrompt
    ? `${baseSystemPrompt}\n\nUSER ADDITIONAL INSTRUCTIONS (ALWAYS FOLLOW UNLESS THEY BREAK JSON OUTPUT):\n${extraPrompt}`
    : baseSystemPrompt;

  const singleStyleHints = (options.runs ?? [])
    .filter((r) => !r.bold && r.text.length >= 12)
    .slice(0, 30)
    .map((r) => `- ${r.text}`)
    .join("\n");

  const boldHints = (options.runs ?? [])
    .filter((r) => r.bold && r.text.length >= 3)
    .slice(0, 20)
    .map((r) => r.text)
    .join(" | ");

  const userPrompt = [
    `Target Role: ${options.roleTitle} at ${options.companyName}`,
    `Job Description:\n${(options.jobDescription || "Not provided").slice(0, 2500)}`,
    boldHints ? `Bold Runs to Preserve Untouched (do not include these prefixes in "find"):\n${boldHints}` : "",
    singleStyleHints ? `Safe Unbolded Text Runs to Target:\n${singleStyleHints.slice(0, 2000)}` : "",
    `Full Candidate Google Doc Text:\n${options.docText.slice(0, 4500)}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (options.config.apiKey.trim()) {
    headers.Authorization = `Bearer ${options.config.apiKey.trim()}`;
  }

  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: options.config.selectedModel,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.3,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`LLM request failed (${res.status}): ${errText.slice(0, 150)}`);
  }

  const data = (await res.json()) as any;
  const content = data?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("LLM returned an empty response.");
  }

  const cleaned = content.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "").trim();
  const parsed = JSON.parse(cleaned);
  if (!Array.isArray(parsed.edits)) {
    throw new Error("LLM response did not contain an edits array.");
  }

  return parsed.edits
    .filter(
      (e: any) =>
        typeof e?.find === "string" &&
        typeof e?.replace === "string" &&
        e.find.trim().length > 0 &&
        options.docText.includes(e.find),
    )
    .map((e: any) => ({
      find: e.find,
      replace: sanitizeTailorReplacement(e.find, e.replace),
      reason: typeof e.reason === "string" ? e.reason : "Tailored to role keywords",
    }));
}
