import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "../../lib/api";

export interface IntegrationSummary {
  id: string | null;
  provider: "gmail" | "google_sheets";
  status: "connected" | "disconnected" | "error" | "reauth_required";
  external_account_id: string | null;
  settings: Record<string, unknown>;
  last_synced_at: string | null;
  last_error: string | null;
}

export function useIntegrations() {
  return useQuery({
    queryKey: ["integrations"],
    queryFn: () => apiRequest<IntegrationSummary[]>("/integrations"),
  });
}

export function useConnectSheets() {
  return useMutation({
    mutationFn: () =>
      apiRequest<{ authorization_url: string }>("/integrations/sheets/connect", {
        method: "POST",
      }),
    onSuccess: (data) => {
      window.location.href = data.authorization_url;
    },
  });
}

export function useConfigureSheets() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { spreadsheet_id: string; worksheet_name: string; auto_sync: boolean }) =>
      apiRequest<{ spreadsheet_id: string; worksheet_name: string }>("/integrations/sheets/configure", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["integrations"] });
    },
  });
}

export function useSyncSheets() {
  return useMutation({
    mutationFn: () =>
      apiRequest<{ status: string; message: string }>("/integrations/sheets/sync", {
        method: "POST",
      }),
  });
}

export function useDisconnectSheets() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiRequest<void>("/integrations/sheets/disconnect", { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["integrations"] });
    },
  });
}

export function useConnectGmail() {
  return useMutation({
    mutationFn: () =>
      apiRequest<{ authorization_url: string }>("/integrations/gmail/connect", {
        method: "POST",
      }),
    onSuccess: (data) => {
      window.location.href = data.authorization_url;
    },
  });
}

export function useSyncGmail() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiRequest<{ status: string }>("/integrations/gmail/sync", { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["integrations"] });
      qc.invalidateQueries({ queryKey: ["emails", "review"] });
      qc.invalidateQueries({ queryKey: ["applications"] });
    },
  });
}

export function useDisconnectGmail() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiRequest<void>("/integrations/gmail/disconnect", { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["integrations"] });
    },
  });
}

export function useIssueExtensionToken() {
  return useMutation({
    mutationFn: () =>
      apiRequest<{ access_token: string; token_type: string; expires_in_days: number }>(
        "/auth/extension-token",
        { method: "POST" },
      ),
  });
}
