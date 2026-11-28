import { cleanText } from "../../lib/normalizer";
import type { PartialExtractedJob } from "../../types/job";

export function extractFromGenericDom(doc: Document): PartialExtractedJob {
  const h1 = cleanText(doc.querySelector("h1")?.textContent);
  const companyEl = doc.querySelector(
    '[data-testid*="company"], [class*="company-name"], [class*="employer"]',
  );
  const locationEl = doc.querySelector(
    '[data-testid*="location"], [class*="job-location"], [class*="location"]',
  );
  const descEl = doc.querySelector(
    '[data-testid*="description"], [class*="job-description"], article, main',
  );

  return {
    title: h1,
    companyName: cleanText(companyEl?.textContent),
    location: cleanText(locationEl?.textContent),
    description: cleanText(descEl?.textContent)?.slice(0, 4000) ?? null,
  };
}
