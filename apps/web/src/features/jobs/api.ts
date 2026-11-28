import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "../../lib/api";

export interface JobItem {
  id: string;
  company_id: string | null;
  title: string;
  description: string | null;
  location: string | null;
  workplace_type: string | null;
  employment_type: string | null;
  job_url: string | null;
  source_type: string;
  created_at: string;
}

export interface PaginatedJobs {
  items: JobItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface CreateJobPayload {
  title: string;
  company?: { name: string; website?: string | null };
  location?: string | null;
  job_url?: string | null;
  description?: string | null;
  workplace_type?: string | null;
}

export function useJobs(search = "", page = 1, unappliedOnly = true) {
  const params = new URLSearchParams({
    page: String(page),
    page_size: "20",
    unapplied_only: String(unappliedOnly),
  });
  if (search) params.set("search", search);
  return useQuery({
    queryKey: ["jobs", search, page, unappliedOnly],
    queryFn: () => apiRequest<PaginatedJobs>(`/jobs?${params.toString()}`),
  });
}

export function useCreateJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateJobPayload) =>
      apiRequest<JobItem>("/jobs", { method: "POST", body: JSON.stringify(payload) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["jobs"] });
      qc.invalidateQueries({ queryKey: ["companies"] });
    },
  });
}

export function useDeleteJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (jobId: string) => apiRequest<void>(`/jobs/${jobId}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["jobs"] });
    },
  });
}
