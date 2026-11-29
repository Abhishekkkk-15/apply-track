// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import {
  classifyField,
  getAssociatedLabelText,
  matchDeterministicValue,
  isSubjectivePrompt,
} from "../content/autofill";
import type { UserProfile } from "../types/ai";

describe("Content Script Autofill Classifier", () => {
  const profile: UserProfile = {
    fullName: "Jordan Lee",
    email: "jordan@example.com",
    phone: "555-0199",
    location: "Austin, TX",
    linkedinUrl: "https://linkedin.com/in/jordanlee",
    githubUrl: "https://github.com/jordanlee",
    portfolioUrl: "https://jordan.dev",
    currentTitle: "Software Engineer",
    yearsOfExperience: "5",
    resumeText: "Experienced engineer in distributed systems.",
    customNotes: "Values mission-driven engineering culture.",
  };

  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("finds label from associated <label for='...'> element", () => {
    document.body.innerHTML = `
      <label for="email-field">Email Address *</label>
      <input id="email-field" type="email" />
    `;
    const input = document.getElementById("email-field") as HTMLInputElement;
    expect(getAssociatedLabelText(input)).toBe("Email Address *");
  });

  it("finds label from wrapping parent <label>", () => {
    document.body.innerHTML = `
      <label>
        Full Legal Name
        <input id="name-field" type="text" />
      </label>
    `;
    const input = document.getElementById("name-field") as HTMLInputElement;
    expect(getAssociatedLabelText(input)).toBe("Full Legal Name");
  });

  it("falls back to placeholder or aria-label when no label element exists", () => {
    document.body.innerHTML = `
      <input id="phone-field" placeholder="Enter phone number" />
      <input id="linkedin-field" aria-label="LinkedIn Profile URL" />
    `;
    const phoneInput = document.getElementById("phone-field") as HTMLInputElement;
    const linkedinInput = document.getElementById("linkedin-field") as HTMLInputElement;

    expect(getAssociatedLabelText(phoneInput)).toBe("Enter phone number");
    expect(getAssociatedLabelText(linkedinInput)).toBe("LinkedIn Profile URL");
  });

  it("correctly matches deterministic profile fields", () => {
    expect(matchDeterministicValue("Full Name", profile)).toBe("Jordan Lee");
    expect(matchDeterministicValue("Email Address", profile)).toBe("jordan@example.com");
    expect(matchDeterministicValue("Phone Number", profile)).toBe("555-0199");
    expect(matchDeterministicValue("City / Location", profile)).toBe("Austin, TX");
    expect(matchDeterministicValue("LinkedIn URL", profile)).toBe("https://linkedin.com/in/jordanlee");
    expect(matchDeterministicValue("GitHub Profile", profile)).toBe("https://github.com/jordanlee");
    expect(matchDeterministicValue("Years of Experience", profile)).toBe("5");
  });

  it("identifies subjective / open-ended questions", () => {
    expect(isSubjectivePrompt("Why do you want to work at Acme Corp?")).toBe(true);
    expect(isSubjectivePrompt("What interests you about this role?")).toBe(true);
    expect(isSubjectivePrompt("Tell us about a challenging project you solved.")).toBe(true);
    expect(isSubjectivePrompt("Cover Letter / Additional Note")).toBe(true);

    expect(isSubjectivePrompt("First Name")).toBe(false);
    expect(isSubjectivePrompt("Email")).toBe(false);
    expect(isSubjectivePrompt("Phone")).toBe(false);
  });

  it("classifies input field correctly", () => {
    document.body.innerHTML = `
      <label for="f1">Email</label>
      <input id="f1" name="email" type="email" />

      <label for="f2">Why do you want to join our team?</label>
      <textarea id="f2" name="why_join"></textarea>

      <input id="f3" type="password" />
    `;

    const f1 = document.getElementById("f1") as HTMLInputElement;
    const f2 = document.getElementById("f2") as HTMLTextAreaElement;
    const f3 = document.getElementById("f3") as HTMLInputElement;

    expect(classifyField(f1)).toEqual({
      type: "deterministic",
      label: "Email",
      valueKey: "email",
    });

    expect(classifyField(f2)).toEqual({
      type: "subjective",
      label: "Why do you want to join our team?",
    });

    expect(classifyField(f3)).toEqual({
      type: "skip",
      label: "",
    });
  });
});
