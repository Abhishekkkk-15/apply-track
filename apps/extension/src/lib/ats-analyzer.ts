import type { LLMConfig, UserProfile } from "../types/ai";
import { normalizeBaseUrl } from "./openai";

export interface AtsMatchResult {
  score: number; // 0 - 100
  matchedSkills: string[];
  missingSkills: string[];
  strengths: string[];
  recommendations: string[];
  source: "ai" | "heuristic";
}

export const SKILL_SYNONYMS: Record<string, string> = {
  k8s: "kubernetes",
  postgres: "postgresql",
  golang: "go",
  js: "javascript",
  ts: "typescript",
  "react.js": "react",
  reactjs: "react",
  "node.js": "nodejs",
  "next.js": "nextjs",
  "vue.js": "vue",
  vuejs: "vue",
  csharp: "c#",
  "amazon web services": "aws",
  "google cloud": "gcp",
  cicd: "ci/cd",
};

export const COMMON_SKILLS: string[] = [
  "python", "typescript", "ts", "javascript", "js", "golang", "go", "java", "rust", "c++", "c#", "csharp", "ruby", "php", "swift", "kotlin",
  "fastapi", "django", "flask", "express", "nestjs", "nodejs", "node.js", "react", "react.js", "reactjs", "vue", "vue.js", "angular", "nextjs", "next.js", "svelte",
  "postgresql", "postgres", "mysql", "mongodb", "redis", "elasticsearch", "sqlite", "cassandra", "dynamodb", "supabase", "prisma", "drizzle",
  "docker", "kubernetes", "k8s", "terraform", "ansible", "helm", "ci/cd", "cicd", "github actions", "gitlab", "jenkins",
  "aws", "amazon web services", "gcp", "google cloud", "azure", "graphql", "rest", "grpc", "microservices", "kafka", "rabbitmq", "celery", "airflow",
  "llm", "rag", "pytorch", "tensorflow", "langchain", "openai", "prometheus", "grafana", "datadog", "snowflake", "spark", "dbt",
  "tailwind", "css", "html", "vite", "webpack", "linux", "git", "sql", "nosql", "agile", "scrum", "tdd"
];

export function extractKeywords(text: string): string[] {
  const lower = text.toLowerCase();
  const found: string[] = [];

  for (const skill of COMMON_SKILLS) {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(?:^|[^a-z0-9_#+])${escaped}(?:$|[^a-z0-9_#+])`, "i");
    if (regex.test(lower)) {
      found.push(SKILL_SYNONYMS[skill] ?? skill);
    }
  }

  return Array.from(new Set(found)).sort();
}

export function computeHeuristicMatch(resumeText: string, jobDescription: string): AtsMatchResult {
  if (!resumeText.trim() || !jobDescription.trim()) {
    return {
      score: 0,
      matchedSkills: [],
      missingSkills: [],
      strengths: [],
      recommendations: ["Ensure your resume and the job description are both provided to run an analysis."],
      source: "heuristic",
    };
  }

  const jdKeywords = extractKeywords(jobDescription);
  const resumeKeywords = extractKeywords(resumeText);

  if (jdKeywords.length === 0) {
    return {
      score: 75,
      matchedSkills: resumeKeywords.slice(0, 5),
      missingSkills: [],
      strengths: ["Resume contains relevant engineering skills."],
      recommendations: ["Job posting has limited specific keywords; highlight your core architectural strengths."],
      source: "heuristic",
    };
  }

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const kw of jdKeywords) {
    if (resumeKeywords.includes(kw)) {
      matchedSkills.push(kw);
    } else {
      missingSkills.push(kw);
    }
  }

  const matchRatio = matchedSkills.length / jdKeywords.length;
  const score = Math.round(Math.min(98, Math.max(20, matchRatio * 100)));

  const strengths: string[] = [];
  if (matchedSkills.length > 0) {
    strengths.push(`Matches ${matchedSkills.length} core technical requirements (${matchedSkills.slice(0, 4).join(", ")})`);
  }
  if (score >= 70) {
    strengths.push("High alignment with primary technologies specified in the role.");
  }

  const recommendations: string[] = [];
  if (missingSkills.length > 0) {
    recommendations.push(
      `Consider incorporating experience with: ${missingSkills.slice(0, 5).join(", ")} if applicable.`
    );
  }
  if (score < 70) {
    recommendations.push("Tailor your summary or recent projects to mirror the terminology used in the job description.");
  }

  return {
    score,
    matchedSkills,
    missingSkills,
    strengths,
    recommendations,
    source: "heuristic",
  };
}

export async function analyzeAtsMatchWithAI(options: {
  llmConfig: LLMConfig;
  userProfile: UserProfile;
  jobTitle?: string | null;
  companyName?: string | null;
  jobDescription: string;
}): Promise<AtsMatchResult> {
  const heuristic = computeHeuristicMatch(
    options.userProfile.resumeText,
    options.jobDescription
  );

  // If no LLM endpoint or model configured, return heuristic match
  if (!options.llmConfig.endpoint || !options.llmConfig.selectedModel) {
    return heuristic;
  }

  const base = normalizeBaseUrl(options.llmConfig.endpoint);
  const url = base.endsWith("/chat/completions") ? base : `${base}/chat/completions`;

  const systemPrompt = `You are an expert technical recruiter and ATS specialist. Compare the candidate's resume with the job description.
Return a valid JSON object strictly matching this schema:
{
  "score": <number between 0 and 100>,
  "matchedSkills": ["skill1", "skill2"],
  "missingSkills": ["missingSkill1", "missingSkill2"],
  "strengths": ["strength1", "strength2"],
  "recommendations": ["recommendation1", "recommendation2"]
}
Do not include any text, greetings, or markdown outside the JSON.`;

  const userPrompt = `Target Role: ${options.jobTitle || "Software Engineer"} at ${options.companyName || "Target Company"}
Job Description:
${options.jobDescription.slice(0, 2500)}

Candidate Resume & Experience:
${options.userProfile.resumeText.slice(0, 2500)}

Analyze ATS keyword match, skills alignment, missing keywords, and provide actionable tailoring suggestions:`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (options.llmConfig.apiKey.trim()) {
    headers.Authorization = `Bearer ${options.llmConfig.apiKey.trim()}`;
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: options.llmConfig.selectedModel,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.2,
      }),
    });

    if (!res.ok) {
      return heuristic;
    }

    const data = (await res.json()) as any;
    const content = data?.choices?.[0]?.message?.content;
    if (!content) return heuristic;

    const cleaned = content.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "").trim();
    const parsed = JSON.parse(cleaned);

    return {
      score: typeof parsed.score === "number" ? Math.min(100, Math.max(0, parsed.score)) : heuristic.score,
      matchedSkills: Array.isArray(parsed.matchedSkills) && parsed.matchedSkills.length > 0 ? parsed.matchedSkills : heuristic.matchedSkills,
      missingSkills: Array.isArray(parsed.missingSkills) && parsed.missingSkills.length > 0 ? parsed.missingSkills : heuristic.missingSkills,
      strengths: Array.isArray(parsed.strengths) && parsed.strengths.length > 0 ? parsed.strengths : heuristic.strengths,
      recommendations: Array.isArray(parsed.recommendations) && parsed.recommendations.length > 0 ? parsed.recommendations : heuristic.recommendations,
      source: "ai",
    };
  } catch {
    return heuristic;
  }
}
