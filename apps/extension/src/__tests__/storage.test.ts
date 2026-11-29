import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  DEFAULT_LLM_CONFIG,
  DEFAULT_USER_PROFILE,
  loadLLMConfig,
  saveLLMConfig,
  loadUserProfile,
  saveUserProfile,
} from "../lib/storage";

describe("Extension Storage Manager", () => {
  let mockStorage: Record<string, any> = {};

  beforeEach(() => {
    mockStorage = {};
    (global as any).chrome = {
      storage: {
        local: {
          get: vi.fn((keys: string | string[], cb?: (res: any) => void) => {
            const keyList = Array.isArray(keys) ? keys : [keys];
            const result: Record<string, any> = {};
            for (const k of keyList) {
              if (mockStorage[k] !== undefined) {
                result[k] = mockStorage[k];
              }
            }
            if (cb) cb(result);
            return Promise.resolve(result);
          }),
          set: vi.fn((items: Record<string, any>, cb?: () => void) => {
            Object.assign(mockStorage, items);
            if (cb) cb();
            return Promise.resolve();
          }),
        },
      },
    };
  });

  it("returns default LLM config when none is stored", async () => {
    const config = await loadLLMConfig();
    expect(config.endpoint).toBe(DEFAULT_LLM_CONFIG.endpoint);
    expect(config.apiKey).toBe("");
    expect(config.selectedModel).toBe("");
    expect(config.availableModels).toEqual([]);
  });

  it("saves and retrieves updated LLM config", async () => {
    await saveLLMConfig({
      endpoint: "https://api.groq.com/openai/v1",
      apiKey: "gsk-test1234",
      selectedModel: "llama-3.3-70b-versatile",
      availableModels: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"],
    });

    const retrieved = await loadLLMConfig();
    expect(retrieved.endpoint).toBe("https://api.groq.com/openai/v1");
    expect(retrieved.apiKey).toBe("gsk-test1234");
    expect(retrieved.selectedModel).toBe("llama-3.3-70b-versatile");
    expect(retrieved.availableModels).toHaveLength(2);
  });

  it("returns default UserProfile when empty", async () => {
    const profile = await loadUserProfile();
    expect(profile.fullName).toBe("");
    expect(profile.email).toBe("");
    expect(profile.resumeText).toBe("");
  });

  it("persists user profile changes", async () => {
    await saveUserProfile({
      fullName: "Alex Rivera",
      email: "alex@example.com",
      phone: "+1-555-0199",
      location: "San Francisco, CA",
      linkedinUrl: "https://linkedin.com/in/alexrivera",
      githubUrl: "https://github.com/alexrivera",
      portfolioUrl: "https://alex.dev",
      currentTitle: "Staff Software Engineer",
      yearsOfExperience: "8",
      resumeText: "8+ years building distributed Python and TypeScript applications.",
      customNotes: "Interested in high scale backend architectures and AI agents.",
    });

    const retrieved = await loadUserProfile();
    expect(retrieved.fullName).toBe("Alex Rivera");
    expect(retrieved.email).toBe("alex@example.com");
    expect(retrieved.yearsOfExperience).toBe("8");
  });
});
