import { describe, it, expect, vi, beforeEach } from "vitest";
import { fetchAvailableModels, generateAIAnswer, cleanAnswer } from "../lib/openai";
import type { UserProfile } from "../types/ai";

describe("OpenAI Compatible Client", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("fetchAvailableModels", () => {
    it("fetches and sorts models from OpenAI-compatible standard response", async () => {
      const mockResponse = {
        data: [
          { id: "gpt-4o" },
          { id: "gpt-4o-mini" },
          { id: "text-embedding-3-small" },
        ],
      };

      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      } as any);

      const models = await fetchAvailableModels("https://api.openai.com/v1", "sk-test123");
      expect(models).toEqual(["gpt-4o", "gpt-4o-mini", "text-embedding-3-small"]);
      expect(globalThis.fetch).toHaveBeenCalledWith(
        "https://api.openai.com/v1/models",
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: "Bearer sk-test123",
          }),
        })
      );
    });

    it("handles Ollama-style models response", async () => {
      const mockOllamaResponse = {
        models: [{ name: "llama3:latest" }, { name: "mistral:latest" }],
      };

      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockOllamaResponse,
      } as any);

      const models = await fetchAvailableModels("http://localhost:11434/v1", "");
      expect(models).toEqual(["llama3:latest", "mistral:latest"]);
    });

    it("throws helpful error when endpoint returns non-ok status", async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        statusText: "Unauthorized",
        text: async () => "Invalid API key",
      } as any);

      await expect(
        fetchAvailableModels("https://api.openai.com/v1", "invalid-key")
      ).rejects.toThrow("Failed to fetch models (401 Unauthorized)");
    });
  });

  describe("generateAIAnswer", () => {
    const mockProfile: UserProfile = {
      fullName: "Taylor Morgan",
      email: "taylor@example.com",
      phone: "+1-555-0144",
      location: "Seattle, WA",
      linkedinUrl: "https://linkedin.com/in/taylormorgan",
      githubUrl: "https://github.com/taylormorgan",
      portfolioUrl: "https://taylor.dev",
      currentTitle: "Senior Full Stack Engineer",
      yearsOfExperience: "6",
      resumeText: "Experienced with React, Node.js, Python, and cloud infrastructure.",
      customNotes: "Excited about developer tools and fast-paced engineering teams.",
    };

    it("calls chat completions endpoint and returns cleaned answer", async () => {
      const mockChatResponse = {
        choices: [
          {
            message: {
              content:
                '"I have spent the past 6 years designing robust full-stack applications and am eager to bring this expertise to your team."',
            },
          },
        ],
      };

      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockChatResponse,
      } as any);

      const answer = await generateAIAnswer({
        endpoint: "https://api.openai.com/v1",
        apiKey: "sk-test",
        model: "gpt-4o",
        question: "Why do you want to join our company?",
        companyName: "Acme Corp",
        jobTitle: "Senior Backend Engineer",
        jobDescription: "Building scalable distributed services.",
        userProfile: mockProfile,
      });

      expect(answer).toBe(
        "I have spent the past 6 years designing robust full-stack applications and am eager to bring this expertise to your team."
      );
      expect(globalThis.fetch).toHaveBeenCalledWith(
        "https://api.openai.com/v1/chat/completions",
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            "Content-Type": "application/json",
            Authorization: "Bearer sk-test",
          }),
        })
      );
    });

    it("strips wrapping quotes and markdown fences cleanly", () => {
      expect(cleanAnswer('```markdown\n"Hello World"\n```')).toBe("Hello World");
      expect(cleanAnswer('"Direct Quote"')).toBe("Direct Quote");
      expect(cleanAnswer("Plain text without quotes")).toBe("Plain text without quotes");
    });
  });
});
