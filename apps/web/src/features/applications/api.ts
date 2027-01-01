import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "../../lib/api";

export interface ApplicationListItem {
  id: string;
  job: {
    id: string;
    title: string;
    job_url: string | null;
    location: string | null;
    workplace_type: string | null;
    salary_min: string | null;
    salary_max: string | null;
    salary_currency: string | null;
  };
  company: { id: string; name: string; website: string | null } | null;
  status: string;
  source: string;
  applied_at: string | null;
  follow_up_at: string | null;
  recruiter_name: string | null;
  recruiter_email: string | null;
  notes: string | null;
  last_activity_at: string;
}

export interface ApplicationDetail extends ApplicationListItem {
  external_reference: string | null;
  notes: string | null;
  job_description: string | null;
}

export interface ApplicationEventItem {
  id: string;
  application_id: string;
  event_type: string;
  title: string;
  description: string | null;
  source: string;
  occurred_at: string;
}

export interface StatusHistoryItem {
  id: string;
  from_status: string;
  to_status: string;
  changed_at: string;
}

export interface PaginatedApplications {
  items: ApplicationListItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface OverviewAnalytics {
  total_applications: number;
  active_applications: number;
  interviews: number;
  offers: number;
  rejections: number;
  response_rate: number;
  recent_activity: Array<{
    id: string;
    application_id: string;
    event_type: string;
    title: string;
    occurred_at: string;
  }>;
}

export interface ReminderItem {
  id: string;
  application_id: string;
  title: string;
  remind_at: string;
  completed_at: string | null;
}

export function useOverviewAnalytics() {
  return useQuery({
    queryKey: ["analytics", "overview"],
    queryFn: () => apiRequest<OverviewAnalytics>("/analytics/overview"),
  });
}

export function useApplicationTrends(granularity: "day" | "week" | "month" = "week") {
  return useQuery({
    queryKey: ["analytics", "trends", granularity],
    queryFn: () =>
      apiRequest<Array<{ period: string; count: number }>>(
        `/analytics/application-trends?granularity=${granularity}`,
      ),
  });
}

export function useSourcePerformance() {
  return useQuery({
    queryKey: ["analytics", "source-performance"],
    queryFn: () =>
      apiRequest<
        Array<{
          source: string;
          total: number;
          responses: number;
          interviews: number;
          offers: number;
          response_rate: number;
        }>
      >("/analytics/source-performance"),
  });
}

export function useReminders() {
  return useQuery({
    queryKey: ["reminders"],
    queryFn: () => apiRequest<ReminderItem[]>("/reminders"),
  });
}

export function useApplications(filters: {
  search?: string;
  status?: string;
  page?: number;
}) {
  const params = new URLSearchParams({
    page: String(filters.page ?? 1),
    page_size: "20",
  });
  if (filters.search) params.set("search", filters.search);
  if (filters.status) params.set("status", filters.status);

  return useQuery({
    queryKey: ["applications", filters],
    queryFn: () => apiRequest<PaginatedApplications>(`/applications?${params.toString()}`),
  });
}

export function useApplicationDetail(applicationId: string) {
  return useQuery({
    queryKey: ["applications", "detail", applicationId],
    queryFn: () => apiRequest<ApplicationDetail>(`/applications/${applicationId}`),
    enabled: Boolean(applicationId),
  });
}

export function useApplicationEvents(applicationId: string) {
  return useQuery({
    queryKey: ["applications", "events", applicationId],
    queryFn: () => apiRequest<ApplicationEventItem[]>(`/applications/${applicationId}/events`),
    enabled: Boolean(applicationId),
  });
}

export function useApplicationStatusHistory(applicationId: string) {
  return useQuery({
    queryKey: ["applications", "status-history", applicationId],
    queryFn: () => apiRequest<StatusHistoryItem[]>(`/applications/${applicationId}/status-history`),
    enabled: Boolean(applicationId),
  });
}

export function useCreateApplication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { job_id: string; status?: string; notes?: string }) =>
      apiRequest<ApplicationDetail>("/applications", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["applications"] });
      qc.invalidateQueries({ queryKey: ["jobs"] });
      qc.invalidateQueries({ queryKey: ["analytics"] });
    },
  });
}

export function useUpdateApplication(applicationId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      status?: string;
      notes?: string;
      recruiter_name?: string | null;
      recruiter_email?: string | null;
    }) =>
      apiRequest<ApplicationDetail>(`/applications/${applicationId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["applications"] });
      qc.invalidateQueries({ queryKey: ["jobs"] });
      qc.invalidateQueries({ queryKey: ["analytics"] });
    },
  });
}

export function useCreateReminder(applicationId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { title: string; remind_at: string }) =>
      apiRequest<ReminderItem>(`/applications/${applicationId}/reminders`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reminders"] });
      qc.invalidateQueries({ queryKey: ["applications"] });
    },
  });
}
