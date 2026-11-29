import type { LLMConfig, UserProfile, AutofillSummary, AutofillFieldResult } from "../types/ai";

export type FieldClassification =
  | { type: "deterministic"; label: string; valueKey: keyof UserProfile | "firstName" | "lastName" }
  | { type: "subjective"; label: string }
  | { type: "skip"; label: string };

function safeEscapeCss(val: string): string {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    return CSS.escape(val);
  }
  return val.replace(/([!"#$%&'()*+,.\/:;<=>?@[\\\]^`{|}~])/g, "\\$1");
}

export function getAssociatedLabelText(element: HTMLElement): string {
  const id = element.id;
  if (id) {
    const label = document.querySelector(`label[for="${safeEscapeCss(id)}"]`);
    if (label?.textContent?.trim()) {
      return label.textContent.trim();
    }
  }

  const parentLabel = element.closest("label");
  if (parentLabel?.textContent?.trim()) {
    // Clone and remove the input itself to avoid including its value
    const clone = parentLabel.cloneNode(true) as HTMLElement;
    const inputs = clone.querySelectorAll("input, textarea, select");
    inputs.forEach((i) => i.remove());
    if (clone.textContent?.trim()) {
      return clone.textContent.trim();
    }
  }

  const ariaLabel = element.getAttribute("aria-label");
  if (ariaLabel?.trim()) return ariaLabel.trim();

  const ariaLabelledBy = element.getAttribute("aria-labelledby");
  if (ariaLabelledBy) {
    const labelledByElem = document.getElementById(ariaLabelledBy);
    if (labelledByElem?.textContent?.trim()) {
      return labelledByElem.textContent.trim();
    }
  }

  const placeholder = element.getAttribute("placeholder");
  if (placeholder?.trim()) return placeholder.trim();

  const name = element.getAttribute("name");
  if (name?.trim()) return name.trim().replace(/[-_]/g, " ");

  return "";
}

export function isSubjectivePrompt(text: string): boolean {
  const lower = text.toLowerCase();
  const subjectivePatterns = [
    /why/i,
    /interest/i,
    /about (you|yourself)/i,
    /cover letter/i,
    /additional (info|information|notes?)/i,
    /motivation/i,
    /project/i,
    /challenge/i,
    /proud of/i,
    /experience with/i,
    /what excites/i,
    /tell us/i,
    /describe/i,
    /anything else/i,
  ];

  return subjectivePatterns.some((pattern) => pattern.test(lower));
}

export function matchDeterministicValue(
  label: string,
  profile: UserProfile
): string | null {
  const lower = label.toLowerCase();

  // First name only
  if (/\bfirst\s*name\b/i.test(lower)) {
    const first = profile.fullName.trim().split(/\s+/)[0] || "";
    return first || profile.fullName;
  }

  // Last name only
  if (/\blast\s*name\b|\bsurname\b/i.test(lower)) {
    const parts = profile.fullName.trim().split(/\s+/);
    return parts.length > 1 ? parts.slice(1).join(" ") : "";
  }

  // Full name
  if (/\b(full\s*name|legal\s*name|your\s*name|name)\b/i.test(lower)) {
    return profile.fullName;
  }

  // Email
  if (/\b(e-?mail)\b/i.test(lower)) {
    return profile.email;
  }

  // Phone
  if (/\b(phone|mobile|cell|telephone)\b/i.test(lower)) {
    return profile.phone;
  }

  // Location / City / Address
  if (/\b(location|city|address|current\s*location)\b/i.test(lower)) {
    return profile.location;
  }

  // LinkedIn
  if (/linkedin/i.test(lower)) {
    return profile.linkedinUrl;
  }

  // GitHub
  if (/github/i.test(lower)) {
    return profile.githubUrl;
  }

  // Portfolio / Website
  if (/portfolio|website|personal\s*site/i.test(lower)) {
    return profile.portfolioUrl;
  }

  // Current Title
  if (/current\s*(job\s*)?title|current\s*role/i.test(lower)) {
    return profile.currentTitle;
  }

  // Years of Experience
  if (/years\s*(of\s*)?experience/i.test(lower)) {
    return profile.yearsOfExperience;
  }

  return null;
}

export function classifyField(element: HTMLInputElement | HTMLTextAreaElement): FieldClassification {
  const type = (element.getAttribute("type") || "text").toLowerCase();

  // Explicit skips: passwords, files, hidden, buttons, security tokens
  if (
    ["password", "file", "hidden", "submit", "reset", "button", "checkbox", "radio"].includes(type)
  ) {
    return { type: "skip", label: "" };
  }

  const name = (element.getAttribute("name") || "").toLowerCase();
  const id = (element.getAttribute("id") || "").toLowerCase();

  // Skip captchas, tokens, verification challenges
  if (/captcha|recaptcha|hcaptcha|turnstile|token|csrf/i.test(name) || /captcha|recaptcha|hcaptcha|turnstile|token|csrf/i.test(id)) {
    return { type: "skip", label: "" };
  }

  const label = getAssociatedLabelText(element);
  const combined = `${label} ${name} ${id}`.toLowerCase();

  if (isSubjectivePrompt(label) || isSubjectivePrompt(combined)) {
    return { type: "subjective", label };
  }

  // Check deterministic matching
  if (/\bfirst\s*name\b/i.test(combined)) {
    return { type: "deterministic", label, valueKey: "firstName" };
  }
  if (/\blast\s*name\b|\bsurname\b/i.test(combined)) {
    return { type: "deterministic", label, valueKey: "lastName" };
  }
  if (/\b(full\s*name|legal\s*name|your\s*name|name)\b/i.test(combined)) {
    return { type: "deterministic", label, valueKey: "fullName" };
  }
  if (type === "email" || /\b(e-?mail)\b/i.test(combined)) {
    return { type: "deterministic", label, valueKey: "email" };
  }
  if (type === "tel" || /\b(phone|mobile|cell|telephone)\b/i.test(combined)) {
    return { type: "deterministic", label, valueKey: "phone" };
  }
  if (/\b(location|city|address|current\s*location)\b/i.test(combined)) {
    return { type: "deterministic", label, valueKey: "location" };
  }
  if (/linkedin/i.test(combined)) {
    return { type: "deterministic", label, valueKey: "linkedinUrl" };
  }
  if (/github/i.test(combined)) {
    return { type: "deterministic", label, valueKey: "githubUrl" };
  }
  if (/portfolio|website|personal\s*site/i.test(combined)) {
    return { type: "deterministic", label, valueKey: "portfolioUrl" };
  }
  if (/current\s*(job\s*)?title|current\s*role/i.test(combined)) {
    return { type: "deterministic", label, valueKey: "currentTitle" };
  }
  if (/years\s*(of\s*)?experience/i.test(combined)) {
    return { type: "deterministic", label, valueKey: "yearsOfExperience" };
  }

  // If it's a multiline textarea without a standard label, treat as subjective if it asks something
  if (element instanceof HTMLTextAreaElement && label.length > 5) {
    return { type: "subjective", label };
  }

  return { type: "skip", label };
}

export function setElementValue(element: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  // Use prototype descriptor setter so frameworks like React track the state mutation
  const proto = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, "value");

  if (descriptor?.set) {
    descriptor.set.call(element, value);
  } else {
    element.value = value;
  }

  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
  element.dispatchEvent(new Event("blur", { bubbles: true }));
}

export function isResumeFileInput(element: HTMLInputElement): boolean {
  if (element.type !== "file") return false;
  const name = (element.getAttribute("name") || "").toLowerCase();
  const id = (element.getAttribute("id") || "").toLowerCase();
  const aria = (element.getAttribute("aria-label") || "").toLowerCase();
  const label = getAssociatedLabelText(element).toLowerCase();
  const combined = `${name} ${id} ${aria} ${label}`;
  return /resume|cv|curriculum|vitae/i.test(combined);
}

export function base64ToFile(base64: string, filename: string, mimeType: string): File {
  const binaryStr = atob(base64);
  const len = binaryStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  return new File([bytes], filename, { type: mimeType });
}

export function attachFileToInput(input: HTMLInputElement, file: File): boolean {
  try {
    if (typeof DataTransfer !== "undefined") {
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
    } else {
      Object.defineProperty(input, "files", {
        value: [file],
        configurable: true,
        writable: true,
      });
    }
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  } catch {
    try {
      Object.defineProperty(input, "files", {
        value: [file],
        configurable: true,
        writable: true,
      });
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    } catch {
      return false;
    }
  }
}

export function highlightElement(element: HTMLElement): void {
  element.style.setProperty("outline", "2px solid #10b981", "important");
  element.style.setProperty("outline-offset", "1px", "important");
  element.style.setProperty("background-color", "rgba(16, 185, 129, 0.06)", "important");
  element.style.setProperty("transition", "all 0.25s ease", "important");
  element.classList.add("applytrack-autofilled");
}

export interface AutofillResumeFile {
  fileName: string;
  fileType: string;
  base64Data: string;
}

export interface AutofillJobContext {
  title?: string | null;
  companyName?: string | null;
  description?: string | null;
}

export async function executePageAutofill(options: {
  profile: UserProfile;
  llmConfig: LLMConfig;
  resumeFile?: AutofillResumeFile | null;
  jobContext?: AutofillJobContext;
  onFieldFilled?: (result: AutofillFieldResult) => void;
}): Promise<AutofillSummary> {
  const fileInputs = Array.from(document.querySelectorAll<HTMLInputElement>('input[type="file"]'));
  const elements = Array.from(
    document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea")
  );

  const summary: AutofillSummary = {
    totalScanned: elements.length,
    deterministicFilled: 0,
    aiFilled: 0,
    skipped: 0,
    details: [],
  };

  // 1. Attach resume file if application has a resume/CV upload field
  if (options.resumeFile?.base64Data) {
    for (const fileInput of fileInputs) {
      if (isResumeFileInput(fileInput)) {
        try {
          const fileObj = base64ToFile(
            options.resumeFile.base64Data,
            options.resumeFile.fileName,
            options.resumeFile.fileType || "application/pdf"
          );
          const attached = attachFileToInput(fileInput, fileObj);
          if (attached) {
            highlightElement(fileInput);
            summary.deterministicFilled++;
            const res: AutofillFieldResult = {
              selector: fileInput.id ? `#${fileInput.id}` : fileInput.name || "input[type='file']",
              fieldName: fileInput.name || fileInput.id || "resume_upload",
              fieldLabel: getAssociatedLabelText(fileInput) || "Resume Upload",
              value: options.resumeFile.fileName,
              isAI: false,
              success: true,
            };
            summary.details.push(res);
            options.onFieldFilled?.(res);
          }
        } catch {
          // Ignore if browser restricts DataTransfer injection
        }
      }
    }
  }

  for (const element of elements) {
    // Skip if disabled or readonly
    if (element.disabled || element.readOnly) {
      summary.skipped++;
      continue;
    }

    const classification = classifyField(element);
    if (classification.type === "skip") {
      summary.skipped++;
      continue;
    }

    if (classification.type === "deterministic") {
      let val = "";
      if (classification.valueKey === "firstName") {
        val = options.profile.fullName.trim().split(/\s+/)[0] || options.profile.fullName;
      } else if (classification.valueKey === "lastName") {
        const parts = options.profile.fullName.trim().split(/\s+/);
        val = parts.length > 1 ? parts.slice(1).join(" ") : "";
      } else {
        val = (options.profile[classification.valueKey] as string) || "";
      }

      if (val) {
        setElementValue(element, val);
        highlightElement(element);
        summary.deterministicFilled++;
        const res: AutofillFieldResult = {
          selector: element.id ? `#${element.id}` : element.name || "input",
          fieldName: element.name || element.id || "field",
          fieldLabel: classification.label,
          value: val,
          isAI: false,
          success: true,
        };
        summary.details.push(res);
        options.onFieldFilled?.(res);
      } else {
        summary.skipped++;
      }
    } else if (classification.type === "subjective") {
      // Check if user has LLM configured
      if (!options.llmConfig.selectedModel || !options.llmConfig.endpoint) {
        summary.skipped++;
        continue;
      }

      try {
        // Request background service worker to generate response
        const resp = await new Promise<{ ok: boolean; answer?: string; error?: string }>((resolve) => {
          chrome.runtime.sendMessage(
            {
              type: "GENERATE_AI_ANSWER",
              payload: {
                endpoint: options.llmConfig.endpoint,
                apiKey: options.llmConfig.apiKey,
                model: options.llmConfig.selectedModel,
                question: classification.label || "Application question",
                companyName: options.jobContext?.companyName,
                jobTitle: options.jobContext?.title,
                jobDescription: options.jobContext?.description,
                userProfile: options.profile,
              },
            },
            (response) => {
              if (chrome.runtime.lastError || !response) {
                resolve({ ok: false, error: chrome.runtime.lastError?.message || "No response" });
              } else {
                resolve(response);
              }
            }
          );
        });

        if (resp.ok && resp.answer) {
          setElementValue(element, resp.answer);
          highlightElement(element);
          summary.aiFilled++;
          const res: AutofillFieldResult = {
            selector: element.id ? `#${element.id}` : element.name || "textarea",
            fieldName: element.name || element.id || "prompt",
            fieldLabel: classification.label,
            value: resp.answer,
            isAI: true,
            success: true,
          };
          summary.details.push(res);
          options.onFieldFilled?.(res);
        } else {
          summary.skipped++;
        }
      } catch {
        summary.skipped++;
      }
    }
  }

  return summary;
}
