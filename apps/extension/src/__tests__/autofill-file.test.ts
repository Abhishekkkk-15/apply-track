// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import { isResumeFileInput, attachFileToInput, base64ToFile } from "../content/autofill";

describe("Resume File Attacher", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("identifies resume file inputs by name, label, or id", () => {
    document.body.innerHTML = `
      <label for="resume-upload">Attach Resume (PDF, DOCX)</label>
      <input id="resume-upload" type="file" accept=".pdf,.doc,.docx" />

      <input id="avatar-upload" type="file" name="avatar" />

      <label for="cv-upload">Upload your CV</label>
      <input id="cv-upload" type="file" />
    `;

    const resumeInput = document.getElementById("resume-upload") as HTMLInputElement;
    const avatarInput = document.getElementById("avatar-upload") as HTMLInputElement;
    const cvInput = document.getElementById("cv-upload") as HTMLInputElement;

    expect(isResumeFileInput(resumeInput)).toBe(true);
    expect(isResumeFileInput(cvInput)).toBe(true);
    expect(isResumeFileInput(avatarInput)).toBe(false);
  });

  it("converts base64 data into a real File object", () => {
    // "Hello World" in base64: SGVsbG8gV29ybGQ=
    const file = base64ToFile("SGVsbG8gV29ybGQ=", "resume.pdf", "application/pdf");
    expect(file.name).toBe("resume.pdf");
    expect(file.type).toBe("application/pdf");
    expect(file.size).toBe(11);
  });

  it("attaches File to file input and triggers change events", () => {
    document.body.innerHTML = `
      <input id="resume-file" type="file" name="resume" />
    `;
    const input = document.getElementById("resume-file") as HTMLInputElement;
    const file = base64ToFile("SGVsbG8gV29ybGQ=", "resume.pdf", "application/pdf");

    let eventDispatched = false;
    input.addEventListener("change", () => {
      eventDispatched = true;
    });

    const success = attachFileToInput(input, file);
    expect(success).toBe(true);
    expect(input.files?.length).toBe(1);
    expect(input.files?.[0]?.name).toBe("resume.pdf");
    expect(eventDispatched).toBe(true);
  });
});
