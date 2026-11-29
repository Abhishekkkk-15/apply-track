import { describe, it, expect } from "vitest";
import { computeHeuristicMatch, extractKeywords } from "../lib/ats-analyzer";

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
  });
});
