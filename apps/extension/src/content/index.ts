import { extractJobFromDocument } from "./extractor";
import { executePageAutofill } from "./autofill";
import type { LLMConfig, UserProfile } from "../types/ai";

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "EXTRACT_JOB") {
    const job = extractJobFromDocument(document, window.location.href);
    sendResponse({ ok: true, job });
    return false;
  }

  if (message?.type === "AUTOFILL_FORM") {
    const { profile, llmConfig, resumeFile } = (message.payload || {}) as {
      profile: UserProfile;
      llmConfig: LLMConfig;
      resumeFile?: any;
    };

    const job = extractJobFromDocument(document, window.location.href);

    executePageAutofill({
      profile,
      llmConfig,
      resumeFile,
      jobContext: {
        title: job.title,
        companyName: job.companyName,
        description: job.description,
      },
    })
      .then((summary) => sendResponse({ ok: true, summary }))
      .catch((err: unknown) =>
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : "Auto-fill failed",
        })
      );
    return true;
  }

  return false;
});
