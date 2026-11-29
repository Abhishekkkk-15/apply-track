import type { UserProfile } from "../types/ai";

export interface GenerateAIOptions {
  endpoint: string;
  apiKey: string;
  model: string;
  question: string;
  companyName?: string | null;
  jobTitle?: string | null;
  jobDescription?: string | null;
  userProfile: UserProfile;
}

export function normalizeBaseUrl(endpoint: string): string {
  let cleaned = endpoint.trim().replace(/\/+$/, "");
  if (!cleaned) {
    cleaned = "https://api.openai.com/v1";
  }
  return cleaned;
}

export function cleanAnswer(raw: string): string {
  let text = raw.trim();
  // Strip markdown fences if any
  text = text.replace(/^```(?:markdown|text)?\n?/, "").replace(/\n?```$/, "").trim();
  // Strip leading and trailing quotes if LLM wrapped the whole response in quotes
  if (
    (text.startsWith('"') && text.endsWith('"')) ||
    (text.startsWith("'") && text.endsWith("'")) ||
    (text.startsWith("“") && text.endsWith("”"))
  ) {
    text = text.slice(1, -1).trim();
  }
  return text;
}

export async function fetchAvailableModels(endpoint: string, apiKey: string): Promise<string[]> {
  const base = normalizeBaseUrl(endpoint);
  const url = base.endsWith("/models") ? base : `${base}/models`;

  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (apiKey.trim()) {
    headers.Authorization = `Bearer ${apiKey.trim()}`;
  }

  const res = await fetch(url, {
    method: "GET",
    headers,
  });

  if (!res.ok) {
    const errorText = await res.text().catch(() => "");
    throw new Error(
      `Failed to fetch models (${res.status} ${res.statusText})${errorText ? `: ${errorText.slice(0, 150)}` : ""}`
    );
  }

  const data = (await res.json()) as any;
  let modelNames: string[] = [];

  // Standard OpenAI response: { data: [{ id: "..." }] }
  if (Array.isArray(data.data)) {
    modelNames = data.data.map((m: any) => m.id).filter(Boolean);
  } else if (Array.isArray(data.models)) {
    // Ollama style: { models: [{ name: "..." }] }
    modelNames = data.models.map((m: any) => m.name || m.id).filter(Boolean);
  } else if (Array.isArray(data)) {
    modelNames = data.map((m: any) => (typeof m === "string" ? m : m.id || m.name)).filter(Boolean);
  }

  return Array.from(new Set(modelNames)).sort();
}

export async function generateAIAnswer(options: GenerateAIOptions): Promise<string> {
  const base = normalizeBaseUrl(options.endpoint);
  const url = base.endsWith("/chat/completions") ? base : `${base}/chat/completions`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (options.apiKey.trim()) {
    headers.Authorization = `Bearer ${options.apiKey.trim()}`;
  }

  const systemPrompt = [
    "You are an expert career assistant helping the candidate fill out a job application.",
    "Use the candidate's resume, experience, and custom background information to write a compelling, tailored, authentic, and concise answer to the specific application question.",
    'Always speak in the first person ("I"). Keep the response concise, punchy, professional, and directly relevant to the role and company.',
    "Do not include meta-commentary, pleasantries, greetings, or sign-offs unless explicitly requested. Return only the answer text.",
  ].join(" ");

  const userPrompt = [
    options.companyName ? `Target Company: ${options.companyName}` : "",
    options.jobTitle ? `Target Role: ${options.jobTitle}` : "",
    options.jobDescription
      ? `Job Description Context: ${options.jobDescription.slice(0, 1500)}`
      : "",
    "",
    "Candidate Profile:",
    options.userProfile.fullName ? `Name: ${options.userProfile.fullName}` : "",
    options.userProfile.currentTitle ? `Current Title: ${options.userProfile.currentTitle}` : "",
    options.userProfile.yearsOfExperience
      ? `Years of Experience: ${options.userProfile.yearsOfExperience}`
      : "",
    options.userProfile.location ? `Location: ${options.userProfile.location}` : "",
    options.userProfile.resumeText
      ? `Resume & Experience Summary:\n${options.userProfile.resumeText}`
      : "",
    options.userProfile.customNotes
      ? `Custom Candidate Background & Motivation:\n${options.userProfile.customNotes}`
      : "",
    "",
    `Application Form Question / Field Label:`,
    `"${options.question}"`,
    "",
    "Write a direct, tailored response:",
  ]
    .filter(Boolean)
    .join("\n");

  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: options.model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 600,
    }),
  });

  if (!res.ok) {
    const errorText = await res.text().catch(() => "");
    throw new Error(
      `AI generation failed (${res.status} ${res.statusText})${errorText ? `: ${errorText.slice(0, 200)}` : ""}`
    );
  }

  const json = (await res.json()) as any;
  const content = json?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("No response content generated by LLM endpoint");
  }

  return cleanAnswer(content);
}
