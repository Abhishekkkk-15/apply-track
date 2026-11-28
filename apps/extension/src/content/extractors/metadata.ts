import { cleanText } from "../../lib/normalizer";
import type { PartialExtractedJob } from "../../types/job";

function getMeta(doc: Document, selectors: string[]): string | null {
  for (const selector of selectors) {
    const el = doc.querySelector(selector);
    const val = cleanText(el?.getAttribute("content"));
    if (val) return val;
  }
  return null;
}

export function extractFromMetadata(doc: Document): PartialExtractedJob {
  return {
    title: getMeta(doc, ['meta[property="og:title"]', 'meta[name="twitter:title"]']),
    companyName: getMeta(doc, ['meta[property="og:site_name"]']),
    description: getMeta(doc, [
      'meta[property="og:description"]',
      'meta[name="description"]',
    ]),
  };
}
