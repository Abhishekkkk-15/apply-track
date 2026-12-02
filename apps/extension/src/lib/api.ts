import { getExtensionConfig } from "./auth";
import type { ExtractedJob } from "../types/job";

export interface CaptureRequestPayload {
  idempotencyKey: string;
  action: "save" | "applied";
  job: ExtractedJob;
}

export interface CaptureResponse {
  job_id: string;
  application_id: string | null;
  created: boolean;
  deduplicated: boolean;
}

export async function captureJobToApi(payload: CaptureRequestPayload): Promise<CaptureResponse> {
  const config = await getExtensionConfig();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (config.accessToken) {
    headers.Authorization = `Bearer ${config.accessToken}`;
  }

  const response = await fetch(`${config.apiBaseUrl}/jobs/capture`, {
    method: "POST",
    credentials: "include",
    headers,
    body: JSON.stringify({
      idempotency_key: payload.idempotencyKey,
      source: "browser_extension",
      action: payload.action,
      page_url: payload.job.jobUrl,
      job: {
        title: payload.job.title,
        company_name: payload.job.companyName,
        company_website: payload.job.companyWebsite,
        location: payload.job.location,
        description: payload.job.description,
        workplace_type: payload.job.workplaceType,
        employment_type: payload.job.employmentType,
        salary_min: payload.job.salaryMin,
        salary_max: payload.job.salaryMax,
        salary_currency: payload.job.salaryCurrency,
        source_platform: payload.job.sourcePlatform,
      },
    }),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error(
        "Not authenticated. Open Dashboard → Integrations → Generate Extension Token and paste it in API settings.",
      );
    }
    let message = `Capture failed (${response.status})`;
    try {
      const body = await response.json();
      if (body?.error?.message) message = body.error.message;
    } catch {
      // ignore non-JSON error
    }
    throw new Error(message);
  }

  return response.json() as Promise<CaptureResponse>;
}
