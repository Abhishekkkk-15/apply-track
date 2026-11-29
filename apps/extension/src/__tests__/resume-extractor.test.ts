import { describe, it, expect } from "vitest";
import { extractProfileFromResumeText } from "../lib/resume-extractor";

describe("Resume Field Extractor", () => {
  const sampleResumeText = `
Alex Mercer
Staff Software Engineer | San Francisco, CA
alex.mercer@example.com | (415) 555-0192 | linkedin.com/in/alexmercer | github.com/alexmercer | alexmercer.dev

SUMMARY
Seasoned software engineer with 8 years of experience building resilient distributed backend services in Python, Go, and TypeScript. Passionate about AI agents and scalable platform infrastructure.

EXPERIENCE
Staff Engineer — CloudScale Inc. (2022 - Present)
- Designed real-time event streaming pipeline processing 50M events/day.
- Reduced p99 latency by 42% through query optimization and caching.

Senior Backend Developer — Apex Systems (2018 - 2022)
- Led team of 6 engineers building GraphQL microservices.

EDUCATION
B.S. in Computer Science — UC Berkeley (2014 - 2018)

SKILLS
Python, TypeScript, FastAPI, PostgreSQL, Redis, Docker, Kubernetes, AWS
`;

  it("extracts contact info accurately from resume text", () => {
    const profile = extractProfileFromResumeText(sampleResumeText);

    expect(profile.fullName).toBe("Alex Mercer");
    expect(profile.email).toBe("alex.mercer@example.com");
    expect(profile.phone).toBe("(415) 555-0192");
    expect(profile.linkedinUrl).toBe("https://linkedin.com/in/alexmercer");
    expect(profile.githubUrl).toBe("https://github.com/alexmercer");
    expect(profile.portfolioUrl).toBe("https://alexmercer.dev");
  });

  it("extracts current title, location, and years of experience", () => {
    const profile = extractProfileFromResumeText(sampleResumeText);

    expect(profile.currentTitle).toContain("Staff Software Engineer");
    expect(profile.location).toContain("San Francisco, CA");
    expect(profile.yearsOfExperience).toBe("8");
  });

  it("preserves resume body text cleanly", () => {
    const profile = extractProfileFromResumeText(sampleResumeText);
    expect(profile.resumeText.length).toBeGreaterThan(100);
    expect(profile.resumeText).toContain("CloudScale Inc.");
  });

  it("handles messy or minimal resumes gracefully without throwing", () => {
    const minimal = "Jane Doe\njane@test.org\n555-123-4567\nDeveloper with 3 years experience.";
    const profile = extractProfileFromResumeText(minimal);

    expect(profile.fullName).toBe("Jane Doe");
    expect(profile.email).toBe("jane@test.org");
    expect(profile.phone).toBe("555-123-4567");
    expect(profile.yearsOfExperience).toBe("3");
    expect(profile.linkedinUrl).toBe("");
  });
});
