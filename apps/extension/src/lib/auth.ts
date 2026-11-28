/// <reference types="vite/client" />

const STORAGE_KEY = "applytrack_settings";

export interface ExtensionConfig {
  apiBaseUrl: string;
  dashboardUrl: string;
  accessToken: string | null;
}

const DEFAULT_SERVER_URL = (
  import.meta.env.VITE_APP_URL ?? "http://localhost:8000"
).replace(/\/+$/, "");

const DEFAULT_CONFIG: ExtensionConfig = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? `${DEFAULT_SERVER_URL}/api/v1`,
  dashboardUrl: import.meta.env.VITE_DASHBOARD_URL ?? "http://localhost:5173",
  accessToken: null,
};

export async function getExtensionConfig(): Promise<ExtensionConfig> {
  const stored = await chrome.storage.local.get(STORAGE_KEY);
  return { ...DEFAULT_CONFIG, ...(stored[STORAGE_KEY] ?? {}) };
}

export async function saveExtensionConfig(partial: Partial<ExtensionConfig>): Promise<ExtensionConfig> {
  const current = await getExtensionConfig();
  const next = { ...current, ...partial };
  await chrome.storage.local.set({ [STORAGE_KEY]: next });
  return next;
}
