import { extractJobFromDocument } from "./extractor";

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "EXTRACT_JOB") {
    const job = extractJobFromDocument(document, window.location.href);
    sendResponse({ ok: true, job });
    return false;
  }
  return false;
});
