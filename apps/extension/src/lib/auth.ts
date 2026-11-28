const STORAGE_KEY = "applytrack_settings";

export interface ExtensionConfig {
  apiBaseUrl: string;
  dashboardUrl: string;
  accessToken: string | null;
}

const DEFAULT_CONFIG: ExtensionConfig = {
  apiBaseUrl: "http://localhost:8000/api/v1",
  dashboardUrl: "http://localhost:5173",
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
