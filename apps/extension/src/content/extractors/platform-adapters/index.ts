import { cleanText } from "../../../lib/normalizer";
import type { PartialExtractedJob } from "../../../types/job";

function firstText(doc: Document, selectors: string[]): string | null {
  for (const selector of selectors) {
    const val = cleanText(doc.querySelector(selector)?.textContent);
    if (val) return val;
  }
  return null;
}

function parseTitleAndCompany(
  docTitle: string | null,
  suffixRegex: RegExp,
): { title: string | null; companyName: string | null } {
  if (!docTitle) return { title: null, companyName: null };
  const stripped = docTitle.replace(suffixRegex, "").trim();
  const atMatch = stripped.match(/^(.+?)\s+at\s+(.+)$/i);
  if (atMatch) {
    return { title: cleanText(atMatch[1]), companyName: cleanText(atMatch[2]) };
  }
  const dashMatch = stripped.match(/^(.+?)\s+[-–—|]\s+(.+)$/);
  if (dashMatch) {
    return { title: cleanText(dashMatch[1]), companyName: cleanText(dashMatch[2]) };
  }
  return { title: cleanText(stripped), companyName: null };
}

function extractLogoAltCompany(doc: Document, excludeRegex?: RegExp): string | null {
  const logoAlt = cleanText(
    doc
      .querySelector('img[alt*="logo" i], header img[alt], [class*="logo"] img[alt]')
      ?.getAttribute("alt"),
  );
  if (!logoAlt) return null;
  const cleaned = cleanText(logoAlt.replace(/\s*logo\s*$/i, ""));
  if (cleaned && (!excludeRegex || !excludeRegex.test(cleaned))) {
    return cleaned;
  }
  return null;
}

function extractGreenhouse(doc: Document): PartialExtractedJob {
  const fromDocTitle = parseTitleAndCompany(
    cleanText(doc.title),
    /\s*[|\-–—]\s*(?:my\s+)?greenhouse\s*$/i,
  );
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

  const rawCompany = firstText(doc, [
    ".company-name",
    '[data-testid*="company-name"]',
    '[data-testid*="company"]',
    '[class*="company-name"]',
  ])?.replace(/^at\s+/i, "");

  const excludeGh = /^(?:my\s+)?greenhouse$/i;
  const companyName =
    (rawCompany && !excludeGh.test(rawCompany) ? cleanText(rawCompany) : null) ??
    extractLogoAltCompany(doc, excludeGh) ??
    fromDocTitle.companyName;

  const location = firstText(doc, [
    ".location",
    ".job__location",
    '[data-testid*="location"]',
    '[class*="job-location"]',
    '[class*="location"]',
  ]);
  const description =
    firstText(doc, [
      "#content",
      ".job__description",
      '[data-testid*="description"]',
      '[class*="job-description"]',
      "main",
    ])?.slice(0, 4000) ?? null;

  return { title, companyName, location, description };
}

function extractLever(doc: Document): PartialExtractedJob {
  const fromDocTitle = parseTitleAndCompany(cleanText(doc.title), /\s*[-–—|]\s*lever\s*$/i);
  const title = firstText(doc, [".posting-headline h2", "h2", "h1"]) ?? fromDocTitle.title;
  const companyName =
    extractLogoAltCompany(doc, /^lever$/i) ?? fromDocTitle.companyName;
  const location = firstText(doc, [
    ".posting-categories .location",
    ".posting-categories .workplaceTypes",
  ]);
  const description =
    firstText(doc, ['[data-qa="job-description"]', ".section-wrapper .content", ".content"])?.slice(
      0,
      4000,
    ) ?? null;

  return { title, companyName, location, description };
}

function extractYCombinator(doc: Document): PartialExtractedJob {
  const fromDocTitle = parseTitleAndCompany(
    cleanText(doc.title),
    /\s*[|\-–—]\s*(?:y\s*combinator(?:'s)?\s*)?(?:work\s*at\s*a\s*startup|yc\s*jobs)\s*$/i,
  );
  const title =
    firstText(doc, [".company-name + h1", ".job-title", "main h1", "h1"]) ?? fromDocTitle.title;
  const companyName =
    firstText(doc, [".company-name", '[class*="companyName"]', '[data-testid*="company"]']) ??
    fromDocTitle.companyName;
  const location = firstText(doc, [
    '[class*="location"]',
    '[data-testid*="location"]',
    ".job-details .location",
  ]);
  const description =
    firstText(doc, [".job-description", '[class*="description"]', "main article", "main"])?.slice(
      0,
      4000,
    ) ?? null;

  return { title, companyName, location, description };
}

function extractAshby(doc: Document): PartialExtractedJob {
  const fromDocTitle = parseTitleAndCompany(cleanText(doc.title), /\s*[|\-–—]\s*ashby\s*$/i);
  const title =
    firstText(doc, ['[class*="ashby-job-posting-heading"]', "main h1", "h1"]) ??
    fromDocTitle.title;
  const companyName =
    extractLogoAltCompany(doc, /^ashby$/i) ?? fromDocTitle.companyName;
  const location = firstText(doc, [
    '[class*="ashby-job-posting-location"]',
    '[data-testid*="location"]',
    '[class*="location"]',
  ]);
  const description =
    firstText(doc, [
      '[class*="ashby-job-posting-description"]',
      '[class*="description"]',
      "main",
    ])?.slice(0, 4000) ?? null;

  return { title, companyName, location, description };
}

function extractWorkday(doc: Document): PartialExtractedJob {
  const title = firstText(doc, [
    '[data-automation-id="jobPostingHeader"]',
    'h2[data-automation-id="jobPostingTitle"]',
    "h1",
  ]);
  const companyName = extractLogoAltCompany(doc, /^workday$/i);
  const location = firstText(doc, [
    '[data-automation-id="locations"]',
    '[data-automation-id="location"]',
  ]);
  const description =
    firstText(doc, ['[data-automation-id="jobPostingDescription"]', "main"])?.slice(0, 4000) ??
    null;

  return { title, companyName, location, description };
}

function extractSmartRecruiters(doc: Document): PartialExtractedJob {
  const fromDocTitle = parseTitleAndCompany(
    cleanText(doc.title),
    /\s*[|\-–—]\s*smartrecruiters\s*$/i,
  );
  const title = firstText(doc, ["h1.job-title", '[data-test="job-title"]', "h1"]) ?? fromDocTitle.title;
  const companyName =
    firstText(doc, [".company-name", '[data-test="company-name"]']) ?? fromDocTitle.companyName;
  const location = firstText(doc, ['[data-test="job-location"]', ".job-location", '[class*="location"]']);
  const description =
    firstText(doc, ['[data-test="job-description"]', ".job-description", "main"])?.slice(0, 4000) ??
    null;

  return { title, companyName, location, description };
}

function extractRippling(doc: Document): PartialExtractedJob {
  const fromDocTitle = parseTitleAndCompany(cleanText(doc.title), /\s*[|\-–—]\s*rippling\s*$/i);
  const title = firstText(doc, ['[data-testid="job-title"]', "main h1", "h1"]) ?? fromDocTitle.title;
  const companyName =
    firstText(doc, ['[data-testid="company-name"]']) ??
    extractLogoAltCompany(doc, /^rippling$/i) ??
    fromDocTitle.companyName;
  const location = firstText(doc, ['[data-testid="job-location"]', '[class*="location"]']);
  const description =
    firstText(doc, ['[data-testid="job-description"]', '[class*="description"]', "main"])?.slice(
      0,
      4000,
    ) ?? null;

  return { title, companyName, location, description };
}

function extractWellfound(doc: Document): PartialExtractedJob {
  const fromDocTitle = parseTitleAndCompany(cleanText(doc.title), /\s*[|\-–—]\s*wellfound\s*$/i);
  const title = firstText(doc, ["h1", '[data-test="JobTitle"]']) ?? fromDocTitle.title;
  const companyName =
    firstText(doc, ['[data-test="StartupName"]', 'a[href*="/company/"]']) ??
    fromDocTitle.companyName;
  const location = firstText(doc, ['[data-test="Location"]', '[class*="location"]']);
  const description =
    firstText(doc, ['[data-test="JobDescription"]', '[class*="description"]', "main"])?.slice(
      0,
      4000,
    ) ?? null;

  return { title, companyName, location, description };
}

function extractLinkedIn(doc: Document): PartialExtractedJob {
  const title = firstText(doc, [
    ".job-details-jobs-unified-top-card__job-title h1",
    ".top-card-layout__title",
    "h1",
  ]);
  const companyName = firstText(doc, [
    ".job-details-jobs-unified-top-card__company-name a",
    ".topcard__org-name-link",
  ]);
  const location = firstText(doc, [
    ".job-details-jobs-unified-top-card__primary-description-container",
    ".topcard__flavor--bullet",
  ]);
  const description =
    firstText(doc, ["#job-details", ".jobs-description__content", ".description__text"])?.slice(
      0,
      4000,
    ) ?? null;

  return { title, companyName, location, description };
}

const ADAPTERS: Record<string, (doc: Document) => PartialExtractedJob> = {
  greenhouse: extractGreenhouse,
  lever: extractLever,
  ycombinator: extractYCombinator,
  ashby: extractAshby,
  workday: extractWorkday,
  smartrecruiters: extractSmartRecruiters,
  rippling: extractRippling,
  wellfound: extractWellfound,
  linkedin: extractLinkedIn,
};

export function extractFromPlatformAdapter(
  doc: Document,
  sourcePlatform: string | null,
): PartialExtractedJob {
  if (!sourcePlatform) return {};
  const adapter = ADAPTERS[sourcePlatform];
  return adapter ? adapter(doc) : {};
}
