import { cleanText } from "../../../lib/normalizer";
import type { PartialExtractedJob } from "../../../types/job";

function firstText(doc: Document, selectors: string[]): string | null {
  for (const selector of selectors) {
    const val = cleanText(doc.querySelector(selector)?.textContent);
    if (val) return val;
  }
  return null;
}

function parseGreenhouseDocTitle(docTitle: string | null): { title: string | null; companyName: string | null } {
  if (!docTitle) return { title: null, companyName: null };
  // Strip trailing " | Greenhouse" or " - My Greenhouse"
  const stripped = docTitle.replace(/\s*[|\-–—]\s*(?:my\s+)?greenhouse\s*$/i, "").trim();
  const atMatch = stripped.match(/^(.+?)\s+at\s+(.+)$/i);
  if (atMatch) {
    return { title: cleanText(atMatch[1]), companyName: cleanText(atMatch[2]) };
  }
  const dashMatch = stripped.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if (dashMatch) {
    return { title: cleanText(dashMatch[1]), companyName: cleanText(dashMatch[2]) };
  }
  return { title: cleanText(stripped), companyName: null };
}

function extractGreenhouseCompany(doc: Document, titleFallback: string | null): string | null {
  const raw = firstText(doc, [
    ".company-name",
    '[data-testid*="company-name"]',
    '[data-testid*="company"]',
    '[class*="company-name"]',
  ])?.replace(/^at\s+/i, "");

  if (raw && !/^(?:my\s+)?greenhouse$/i.test(raw)) {
    return cleanText(raw);
  }

  const logoAlt = cleanText(
    doc.querySelector('img[alt*="logo" i], header img[alt], [class*="logo"] img[alt]')?.getAttribute("alt"),
  );
  if (logoAlt) {
    const cleaned = cleanText(logoAlt.replace(/\s*logo\s*$/i, ""));
    if (cleaned && !/^(?:my\s+)?greenhouse$/i.test(cleaned)) {
      return cleaned;
    }
  }

  return titleFallback;
}

export function extractFromPlatformAdapter(
  doc: Document,
  sourcePlatform: string | null,
): PartialExtractedJob {
  if (sourcePlatform === "greenhouse") {
    const fromDocTitle = parseGreenhouseDocTitle(cleanText(doc.title));
    const title =
      firstText(doc, [
        ".app-title",
        ".job__title h1",
        ".job__title",
        '[data-testid*="job-title"]',
        '[class*="job-title"]',
        "main h1",
        "h1",
      ]) ?? fromDocTitle.title;

    const companyName = extractGreenhouseCompany(doc, fromDocTitle.companyName);
    const location = firstText(doc, [
      ".location",
      ".job__location",
      '[data-testid*="location"]',
      '[class*="job-location"]',
      '[class*="location"]',
    ]);
    const description = firstText(doc, [
      "#content",
      ".job__description",
      '[data-testid*="description"]',
      '[class*="job-description"]',
      "main",
    ])?.slice(0, 4000) ?? null;

    return { title, companyName, location, description };
  }

  if (sourcePlatform === "lever") {
    return {
      title: cleanText(doc.querySelector(".posting-headline h2")?.textContent),
      location: cleanText(doc.querySelector(".posting-categories .location")?.textContent),
    };
  }
  return {};
}
