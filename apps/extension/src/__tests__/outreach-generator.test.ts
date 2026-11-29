import { describe, it, expect } from "vitest";
import {
  generateOutreachDrafts,
  truncateLinkedInNote,
  type OutreachOptions,
} from "../lib/outreach-generator";
import type { UserProfile } from "../types/ai";

describe("Outreach Generator", () => {
  const profile: UserProfile = {
    fullName: "Alex Mercer",
    email: "alex@example.com",
    phone: "555-0199",
    location: "San Francisco, CA",
    linkedinUrl: "https://linkedin.com/in/alexmercer",
    githubUrl: "https://github.com/alexmercer",
    portfolioUrl: "https://alexmercer.dev",
    currentTitle: "Staff Software Engineer",
    yearsOfExperience: "8",
    resumeText: "Experienced with distributed systems in Python and TypeScript.",
    customNotes: "Passionate about high-throughput infrastructure.",
  };

  const sampleOptions: OutreachOptions = {
    llmConfig: { endpoint: "", apiKey: "", selectedModel: "", availableModels: [] },
    userProfile: profile,
    companyName: "Stripe",
    jobTitle: "Staff Backend Engineer",
    recruiterName: "Sarah",
  };

  it("truncates LinkedIn connection note to 300 characters or fewer", () => {
    const longText = "A".repeat(350);
    const truncated = truncateLinkedInNote(longText);
    expect(truncated.length).toBeLessThanOrEqual(300);
  });

  it("produces deterministic outreach templates when LLM is not configured", async () => {
    const drafts = await generateOutreachDrafts(sampleOptions);

    expect(drafts.linkedinNote).toContain("Stripe");
    expect(drafts.linkedinNote.length).toBeLessThanOrEqual(300);
    expect(drafts.inMailSubject).toContain("Staff Backend Engineer");
    expect(drafts.inMailBody).toContain("Sarah");
  });
});
