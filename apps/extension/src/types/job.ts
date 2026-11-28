export interface ExtractedJob {
  title: string | null;
  companyName: string | null;
  companyWebsite: string | null;
  description: string | null;
  location: string | null;
  employmentType: string | null;
  workplaceType: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  jobUrl: string;
  sourcePlatform: string | null;
  confidence: number;
}

export type PartialExtractedJob = Partial<Omit<ExtractedJob, "jobUrl" | "confidence">>;
