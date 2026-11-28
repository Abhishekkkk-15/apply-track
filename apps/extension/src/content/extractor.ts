import { detectSourcePlatform } from "../lib/normalizer";
import type { ExtractedJob, PartialExtractedJob } from "../types/job";
import { extractFromGenericDom } from "./extractors/generic-dom";
import { extractFromJsonLd } from "./extractors/json-ld";
import { extractFromMetadata } from "./extractors/metadata";
import { extractFromPlatformAdapter } from "./extractors/platform-adapters";

function pickFirst<T>(...values: Array<T | null | undefined>): T | null {
  for (const val of values) {
    if (val !== null && val !== undefined && val !== "") {
      return val;
    }
  }
  return null;
}

export function extractJobFromDocument(doc: Document, pageUrl: string): ExtractedJob {
  const sourcePlatform = detectSourcePlatform(pageUrl);
  const jsonLd = extractFromJsonLd(doc) ?? {};
  const meta = extractFromMetadata(doc);
  const generic = extractFromGenericDom(doc);
  const adapter = extractFromPlatformAdapter(doc, sourcePlatform);

  const layers: PartialExtractedJob[] = [jsonLd, meta, generic, adapter];

  const title = pickFirst(...layers.map((l) => l.title));
  const companyName = pickFirst(...layers.map((l) => l.companyName));
  const companyWebsite = pickFirst(...layers.map((l) => l.companyWebsite));
  const description = pickFirst(...layers.map((l) => l.description));
  const location = pickFirst(...layers.map((l) => l.location));
  const employmentType = pickFirst(...layers.map((l) => l.employmentType));
  const workplaceType = pickFirst(...layers.map((l) => l.workplaceType));
  const salaryMin = pickFirst(...layers.map((l) => l.salaryMin));
  const salaryMax = pickFirst(...layers.map((l) => l.salaryMax));
  const salaryCurrency = pickFirst(...layers.map((l) => l.salaryCurrency));

  const populatedCount = [title, companyName, description, location].filter(Boolean).length;
  const baseConfidence = Object.keys(jsonLd).length > 0 ? 0.5 : 0.2;
  const confidence = Number(Math.min(1, baseConfidence + populatedCount * 0.125).toFixed(2));

  return {
    title,
    companyName,
    companyWebsite,
    description,
    location,
    employmentType,
    workplaceType,
    salaryMin,
    salaryMax,
    salaryCurrency,
    jobUrl: pageUrl,
    sourcePlatform,
    confidence,
  };
}
