import type { LLMConfig, UserProfile } from "../types/ai";

export const STORAGE_KEYS = {
  LLM_CONFIG: "applytrack_llm_config",
  USER_PROFILE: "applytrack_user_profile",
  RESUME_FILE: "applytrack_resume_file",
} as const;

export interface StoredResumeFile {
  fileName: string;
  fileType: string;
  fileSize: number;
  base64Data: string;
  uploadedAt: string;
}

export const DEFAULT_LLM_CONFIG: LLMConfig = {
  endpoint: "https://api.openai.com/v1",
  apiKey: "",
  selectedModel: "",
  availableModels: [],
};

export const DEFAULT_USER_PROFILE: UserProfile = {
  fullName: "",
  email: "",
  phone: "",
  location: "",
  linkedinUrl: "",
  githubUrl: "",
  portfolioUrl: "",
  currentTitle: "",
  yearsOfExperience: "",
  resumeText: "",
  customNotes: "",
};

export async function loadLLMConfig(): Promise<LLMConfig> {
  return new Promise((resolve) => {
    chrome.storage.local.get([STORAGE_KEYS.LLM_CONFIG], (result) => {
      const stored = result?.[STORAGE_KEYS.LLM_CONFIG];
      if (!stored) {
        resolve({ ...DEFAULT_LLM_CONFIG });
      } else {
        resolve({
          endpoint: stored.endpoint || DEFAULT_LLM_CONFIG.endpoint,
          apiKey: stored.apiKey || "",
          selectedModel: stored.selectedModel || "",
          availableModels: Array.isArray(stored.availableModels) ? stored.availableModels : [],
        });
      }
    });
  });
}

export async function saveLLMConfig(config: Partial<LLMConfig>): Promise<LLMConfig> {
  const current = await loadLLMConfig();
  const updated: LLMConfig = { ...current, ...config };
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.LLM_CONFIG]: updated }, () => {
      resolve(updated);
    });
  });
}

export async function loadUserProfile(): Promise<UserProfile> {
  return new Promise((resolve) => {
    chrome.storage.local.get([STORAGE_KEYS.USER_PROFILE], (result) => {
      const stored = result?.[STORAGE_KEYS.USER_PROFILE];
      if (!stored) {
        resolve({ ...DEFAULT_USER_PROFILE });
      } else {
        resolve({ ...DEFAULT_USER_PROFILE, ...stored });
      }
    });
  });
}

export async function saveUserProfile(profile: Partial<UserProfile>): Promise<UserProfile> {
  const current = await loadUserProfile();
  const updated: UserProfile = { ...current, ...profile };
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.USER_PROFILE]: updated }, () => {
      resolve(updated);
    });
  });
}

export async function loadStoredResumeFile(): Promise<StoredResumeFile | null> {
  return new Promise((resolve) => {
    chrome.storage.local.get([STORAGE_KEYS.RESUME_FILE], (result) => {
      resolve(result?.[STORAGE_KEYS.RESUME_FILE] || null);
    });
  });
}

export async function saveStoredResumeFile(file: StoredResumeFile | null): Promise<void> {
  return new Promise((resolve) => {
    if (!file) {
      chrome.storage.local.remove([STORAGE_KEYS.RESUME_FILE], () => resolve());
    } else {
      chrome.storage.local.set({ [STORAGE_KEYS.RESUME_FILE]: file }, () => resolve());
    }
  });
}
