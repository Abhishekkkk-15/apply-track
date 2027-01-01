import { describe, it, expect, vi } from "vitest";
import {
  analyzeAtsMatchWithAI,
  computeHeuristicMatch,
  extractKeywords,
} from "../lib/ats-analyzer";

describe("ATS Match Analyzer", () => {
  const sampleResume = `
Alex Mercer - Staff Software Engineer
Skills: Python, TypeScript, FastAPI, PostgreSQL, Redis, Docker, Kubernetes, AWS, GraphQL, REST APIs.
Experienced with building high-throughput microservices, database performance tuning, and CI/CD pipelines.
`;

  const sampleJobDescription = `
We are looking for a Senior Backend Engineer to join our platform team.
Requirements:
- 5+ years with Python and FastAPI
- Strong experience with PostgreSQL and Redis
- Familiarity with Kubernetes, Docker, and AWS
- Experience with Terraform, Go, and Kafka is a strong plus.
- Excellent communication and system design skills.
`;

  it("extracts recognized technical keywords from text", () => {
    const keywords = extractKeywords(sampleJobDescription);
    expect(keywords).toContain("python");
    expect(keywords).toContain("fastapi");
    expect(keywords).toContain("postgresql");
    expect(keywords).toContain("redis");
    expect(keywords).toContain("kubernetes");
    expect(keywords).toContain("terraform");
    expect(keywords).toContain("kafka");
  });

  it("accurately detects matched and missing skills", () => {
    const result = computeHeuristicMatch(sampleResume, sampleJobDescription);

    expect(result.score).toBeGreaterThanOrEqual(60);
    expect(result.matchedSkills).toContain("python");
    expect(result.matchedSkills).toContain("fastapi");
    expect(result.matchedSkills).toContain("postgresql");
    expect(result.matchedSkills).toContain("redis");
    expect(result.matchedSkills).toContain("kubernetes");

    // Missing skills
    expect(result.missingSkills).toContain("terraform");
    expect(result.missingSkills).toContain("kafka");
  });

  it("handles empty or short descriptions gracefully without crashing", () => {
    const result = computeHeuristicMatch("", "");
    expect(result.score).toBe(0);
    expect(result.matchedSkills).toEqual([]);
    expect(result.missingSkills).toEqual([]);
    expect(result.source).toBe("heuristic");
  });

  it("normalizes skill synonyms (k8s, postgres, golang) without duplicates", () => {
    const resume = "Built microservices in Golang with Postgres and K8s.";
    const jd = "Looking for Go, PostgreSQL, and Kubernetes experience.";
    const result = computeHeuristicMatch(resume, jd);

    expect(result.matchedSkills).toEqual(["go", "kubernetes", "postgresql"]);
    expect(result.missingSkills).toEqual([]);
    expect(result.score).toBe(98);
    expect(result.source).toBe("heuristic");
  });

  it("reports source='ai' on valid LLM response and falls back to 'heuristic' on invalid JSON", async () => {
    vi.restoreAllMocks();
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                score: 91,
                matchedSkills: ["python", "fastapi"],
                missingSkills: ["terraform"],
                strengths: ["Strong backend fit"],
                recommendations: ["Mention Terraform"],
              }),
            },
          },
        ],
      }),
    } as any);

    const aiRes = await analyzeAtsMatchWithAI({
      llmConfig: {
        endpoint: "https://api.openai.com/v1",
        apiKey: "sk-test",
        selectedModel: "gpt-4o-mini",
        availableModels: [],
      },
      userProfile: {
        fullName: "Alex",
        email: "a@b.com",
        phone: "",
        location: "",
        linkedinUrl: "",
        githubUrl: "",
        portfolioUrl: "",
        currentTitle: "",
        yearsOfExperience: "",
        resumeText: sampleResume,
        customNotes: "",
      },
      jobDescription: sampleJobDescription,
    });
    expect(aiRes.source).toBe("ai");
    expect(aiRes.score).toBe(91);

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ choices: [{ message: { content: "not-json" } }] }),
    } as any);

    const fallbackRes = await analyzeAtsMatchWithAI({
      llmConfig: {
        endpoint: "https://api.openai.com/v1",
        apiKey: "sk-test",
        selectedModel: "gpt-4o-mini",
        availableModels: [],
      },
      userProfile: {
        fullName: "Alex",
        email: "a@b.com",
        phone: "",
        location: "",
        linkedinUrl: "",
        githubUrl: "",
        portfolioUrl: "",
        currentTitle: "",
        yearsOfExperience: "",
        resumeText: sampleResume,
        customNotes: "",
      },
      jobDescription: sampleJobDescription,
    });
    expect(fallbackRes.source).toBe("heuristic");
  });
});
