import { cleanText } from "../../lib/normalizer";
import type { PartialExtractedJob } from "../../types/job";

interface JsonLdNode {
  "@type"?: string | string[];
  "@graph"?: JsonLdNode[];
  title?: string;
  name?: string;
  description?: string;
  employmentType?: string | string[];
  jobLocationType?: string;
  hiringOrganization?: { name?: string; sameAs?: string; url?: string };
  jobLocation?:
    | { address?: { addressLocality?: string; addressRegion?: string; addressCountry?: string } }
    | Array<{
        address?: { addressLocality?: string; addressRegion?: string; addressCountry?: string };
      }>;
  baseSalary?: {
    currency?: string;
    value?: { minValue?: number; maxValue?: number; value?: number };
  };
}

function isJobPosting(node: JsonLdNode): boolean {
  const t = node["@type"];
  if (Array.isArray(t)) return t.includes("JobPosting");
  return t === "JobPosting";
}

function findJobPosting(raw: unknown): JsonLdNode | null {
  if (!raw || typeof raw !== "object") return null;
  if (Array.isArray(raw)) {
    for (const item of raw) {
      const found = findJobPosting(item);
      if (found) return found;
    }
    return null;
  }
  const node = raw as JsonLdNode;
  if (isJobPosting(node)) return node;
  if (Array.isArray(node["@graph"])) {
    return findJobPosting(node["@graph"]);
  }
  return null;
}

export function extractFromJsonLd(doc: Document): PartialExtractedJob | null {
  const scripts = doc.querySelectorAll('script[type="application/ld+json"]');
  for (const script of scripts) {
    try {
      const parsed = JSON.parse(script.textContent ?? "");
      const job = findJobPosting(parsed);
      if (!job) continue;

      const locNode = Array.isArray(job.jobLocation) ? job.jobLocation[0] : job.jobLocation;
      const addr = locNode?.address;
      const locationParts = [addr?.addressLocality, addr?.addressRegion, addr?.addressCountry]
        .filter(Boolean)
        .join(", ");

      const employmentRaw = Array.isArray(job.employmentType)
        ? job.employmentType[0]
        : job.employmentType;

      const workplaceType =
        job.jobLocationType?.toUpperCase() === "TELECOMMUTE" ? "remote" : null;

      return {
        title: cleanText(job.title ?? job.name),
        companyName: cleanText(job.hiringOrganization?.name),
        companyWebsite: cleanText(job.hiringOrganization?.sameAs ?? job.hiringOrganization?.url),
        description: cleanText(job.description?.replace(/<[^>]+>/g, " ")),
        location: cleanText(locationParts) ?? (workplaceType === "remote" ? "Remote" : null),
        employmentType: cleanText(employmentRaw),
        workplaceType,
        salaryMin: job.baseSalary?.value?.minValue ?? job.baseSalary?.value?.value ?? null,
        salaryMax: job.baseSalary?.value?.maxValue ?? null,
        salaryCurrency: cleanText(job.baseSalary?.currency),
      };
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }
  return null;
}
