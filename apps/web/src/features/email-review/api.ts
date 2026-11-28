import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "../../lib/api";

export interface EmailReviewItem {
  id: string;
  gmail_message_id: string;
  sender: string | null;
  subject: string | null;
  received_at: string | null;
  detected_type: string | null;
  confidence: string | null;
  review_status: string;
  extracted_data: {
    snippet?: string;
    suggested_status?: string | null;
  };
}

export function useReviewEmails() {
  return useQuery({
    queryKey: ["emails", "review"],
    queryFn: () => apiRequest<EmailReviewItem[]>("/emails/review"),
  });
}

export function useMatchEmail() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      emailId,
      applicationId,
      confirm = true,
    }: {
      emailId: string;
      applicationId: string;
      confirm?: boolean;
    }) =>
      apiRequest<EmailReviewItem>(`/emails/${emailId}/match`, {
        method: "POST",
        body: JSON.stringify({ application_id: applicationId, confirm }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["emails", "review"] });
      qc.invalidateQueries({ queryKey: ["applications"] });
      qc.invalidateQueries({ queryKey: ["analytics"] });
    },
  });
}

export function useIgnoreEmail() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (emailId: string) =>
      apiRequest<EmailReviewItem>(`/emails/${emailId}/ignore`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["emails", "review"] });
    },
  });
}
