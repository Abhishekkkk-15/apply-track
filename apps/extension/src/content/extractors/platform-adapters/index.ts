import { cleanText } from "../../../lib/normalizer";
import type { PartialExtractedJob } from "../../../types/job";

export function extractFromPlatformAdapter(
  doc: Document,
  sourcePlatform: string | null,
): PartialExtractedJob {
  if (sourcePlatform === "greenhouse") {
    return {
      title: cleanText(doc.querySelector(".app-title")?.textContent),
      companyName: cleanText(doc.querySelector(".company-name")?.textContent?.replace(/^at\s+/i, "")),
      location: cleanText(doc.querySelector(".location")?.textContent),
    };
  }
  if (sourcePlatform === "lever") {
    return {
      title: cleanText(doc.querySelector(".posting-headline h2")?.textContent),
      location: cleanText(doc.querySelector(".posting-categories .location")?.textContent),
    };
  }
  return {};
}
