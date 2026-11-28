import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "../../lib/api";

export interface CompanyItem {
  id: string;
  name: string;
  website: string | null;
  domain: string | null;
  industry: string | null;
  location: string | null;
  created_at: string;
}

export interface PaginatedCompanies {
  items: CompanyItem[];
  total: number;
  page: number;
  page_size: number;
}

export function useCompanies(search = "") {
  const params = new URLSearchParams({ page: "1", page_size: "50" });
  if (search) params.set("search", search);
  return useQuery({
    queryKey: ["companies", search],
    queryFn: () => apiRequest<PaginatedCompanies>(`/companies?${params.toString()}`),
  });
}

export function useCompanyDetail(companyId: string) {
  return useQuery({
    queryKey: ["companies", "detail", companyId],
    queryFn: () => apiRequest<CompanyItem>(`/companies/${companyId}`),
    enabled: Boolean(companyId),
  });
}

export function useCompanyApplications(companyId: string) {
  return useQuery({
    queryKey: ["companies", "applications", companyId],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          job_id: string;
          status: string;
          applied_at: string | null;
          last_activity_at: string;
        }>
      >(`/companies/${companyId}/applications`),
    enabled: Boolean(companyId),
  });
}

export function useCreateCompany() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { name: string; website?: string | null; location?: string | null }) =>
      apiRequest<CompanyItem>("/companies", { method: "POST", body: JSON.stringify(payload) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["companies"] });
    },
  });
}
