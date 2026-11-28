import { captureJobToApi, type CaptureRequestPayload } from "../lib/api";

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "CAPTURE_JOB") {
    captureJobToApi(message.payload as CaptureRequestPayload)
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err: unknown) =>
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : "Unknown error",
        }),
      );
    return true;
  }
  return false;
});
