import { captureJobToApi, type CaptureRequestPayload } from "../lib/api";
import { fetchAvailableModels, generateAIAnswer, type GenerateAIOptions } from "../lib/openai";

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

  if (message?.type === "FETCH_MODELS") {
    const { endpoint, apiKey } = message.payload || {};
    fetchAvailableModels(endpoint, apiKey)
      .then((models) => sendResponse({ ok: true, models }))
      .catch((err: unknown) =>
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : "Failed to fetch models",
        }),
      );
    return true;
  }

  if (message?.type === "GENERATE_AI_ANSWER") {
    const payload = message.payload as GenerateAIOptions;
    generateAIAnswer(payload)
      .then((answer) => sendResponse({ ok: true, answer }))
      .catch((err: unknown) =>
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : "Failed to generate AI response",
        }),
      );
    return true;
  }

  return false;
});
