import { useEffect, useState, type FormEvent } from "react";
import {
  loadLLMConfig,
  saveLLMConfig,
  loadUserProfile,
  saveUserProfile,
} from "../../lib/storage";
import type { LLMConfig, UserProfile } from "../../types/ai";

export function ProfileSettingsTab() {
  const [llm, setLlm] = useState<LLMConfig>({
    endpoint: "https://api.openai.com/v1",
    apiKey: "",
    selectedModel: "",
    availableModels: [],
  });

  const [profile, setProfile] = useState<UserProfile>({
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
  });

  const [fetchingModels, setFetchingModels] = useState(false);
  const [llmSavedMsg, setLlmSavedMsg] = useState<string | null>(null);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    loadLLMConfig().then(setLlm);
    loadUserProfile().then(setProfile);
  }, []);

  async function handleFetchModels() {
    setFetchingModels(true);
    setErrorMsg(null);
    setLlmSavedMsg(null);

    chrome.runtime.sendMessage(
      {
        type: "FETCH_MODELS",
        payload: { endpoint: llm.endpoint, apiKey: llm.apiKey },
      },
      (resp) => {
        setFetchingModels(false);
        if (chrome.runtime.lastError || !resp?.ok) {
          setErrorMsg(resp?.error ?? "Failed to connect to endpoint.");
          return;
        }

        const models = (resp.models as string[]) || [];
        const nextModel = models.includes(llm.selectedModel)
          ? llm.selectedModel
          : models[0] || "";

        const updated = {
          ...llm,
          availableModels: models,
          selectedModel: nextModel,
        };
        setLlm(updated);
        saveLLMConfig(updated).then(() => {
          setLlmSavedMsg(`Fetched ${models.length} models and saved endpoint.`);
        });
      }
    );
  }

  async function handleSaveLLM(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    await saveLLMConfig(llm);
    setLlmSavedMsg("LLM configuration saved.");
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    await saveUserProfile(profile);
    setProfileSavedMsg("Resume & profile details saved!");
    setTimeout(() => setProfileSavedMsg(null), 3000);
  }

  return (
    <div className="at-tab-content">
      {errorMsg && <div className="at-alert at-alert-error">{errorMsg}</div>}
      {llmSavedMsg && <div className="at-alert at-alert-success">{llmSavedMsg}</div>}
      {profileSavedMsg && <div className="at-alert at-alert-success">{profileSavedMsg}</div>}

      {/* Section 1: LLM Configuration */}
      <form onSubmit={handleSaveLLM} className="at-card at-field-group">
        <div className="at-card-header">
          <span className="at-card-title">OpenAI-Compatible AI Endpoint</span>
          <span className="at-pill-tag">BYO Key</span>
        </div>

        <div>
          <label className="at-section-label">Endpoint URL</label>
          <input
            type="url"
            className="at-input"
            value={llm.endpoint}
            onChange={(e) => setLlm({ ...llm, endpoint: e.target.value })}
            placeholder="https://api.openai.com/v1"
            required
          />
          <div className="at-hint">OpenAI, Groq, OpenRouter, Together, or local Ollama / vLLM</div>
        </div>

        <div>
          <label className="at-section-label">API Key</label>
          <input
            type="password"
            className="at-input"
            value={llm.apiKey}
            onChange={(e) => setLlm({ ...llm, apiKey: e.target.value })}
            placeholder="sk-..."
          />
        </div>

        <div className="at-row-actions">
          <button
            type="button"
            className="at-btn at-btn-secondary"
            onClick={handleFetchModels}
            disabled={fetchingModels || !llm.endpoint}
          >
            {fetchingModels ? "Fetching..." : "Fetch Models"}
          </button>
        </div>

        <div>
          <label className="at-section-label">Model</label>
          {llm.availableModels.length > 0 ? (
            <select
              className="at-input"
              value={llm.selectedModel}
              onChange={(e) => setLlm({ ...llm, selectedModel: e.target.value })}
            >
              {llm.availableModels.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              className="at-input"
              value={llm.selectedModel}
              onChange={(e) => setLlm({ ...llm, selectedModel: e.target.value })}
              placeholder="e.g. gpt-4o, llama-3.3-70b-versatile"
            />
          )}
        </div>

        <button type="submit" className="at-btn at-btn-primary">
          Save LLM Settings
        </button>
      </form>

      {/* Section 2: User Profile & Resume */}
      <form onSubmit={handleSaveProfile} className="at-card at-field-group">
        <div className="at-card-header">
          <span className="at-card-title">Candidate Profile & Resume</span>
          <span className="at-pill-tag">Local Privacy</span>
        </div>

        <div className="at-grid-2">
          <div>
            <label className="at-section-label">Full Name</label>
            <input
              type="text"
              className="at-input"
              value={profile.fullName}
              onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
              placeholder="Jordan Lee"
            />
          </div>
          <div>
            <label className="at-section-label">Email</label>
            <input
              type="email"
              className="at-input"
              value={profile.email}
              onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              placeholder="jordan@example.com"
            />
          </div>
        </div>

        <div className="at-grid-2">
          <div>
            <label className="at-section-label">Phone</label>
            <input
              type="tel"
              className="at-input"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              placeholder="+1-555-0199"
            />
          </div>
          <div>
            <label className="at-section-label">Location / City</label>
            <input
              type="text"
              className="at-input"
              value={profile.location}
              onChange={(e) => setProfile({ ...profile, location: e.target.value })}
              placeholder="San Francisco, CA"
            />
          </div>
        </div>

        <div className="at-grid-2">
          <div>
            <label className="at-section-label">Current Title</label>
            <input
              type="text"
              className="at-input"
              value={profile.currentTitle}
              onChange={(e) => setProfile({ ...profile, currentTitle: e.target.value })}
              placeholder="Senior Backend Engineer"
            />
          </div>
          <div>
            <label className="at-section-label">Years of Experience</label>
            <input
              type="text"
              className="at-input"
              value={profile.yearsOfExperience}
              onChange={(e) => setProfile({ ...profile, yearsOfExperience: e.target.value })}
              placeholder="6"
            />
          </div>
        </div>

        <div>
          <label className="at-section-label">LinkedIn URL</label>
          <input
            type="url"
            className="at-input"
            value={profile.linkedinUrl}
            onChange={(e) => setProfile({ ...profile, linkedinUrl: e.target.value })}
            placeholder="https://linkedin.com/in/..."
          />
        </div>

        <div className="at-grid-2">
          <div>
            <label className="at-section-label">GitHub URL</label>
            <input
              type="url"
              className="at-input"
              value={profile.githubUrl}
              onChange={(e) => setProfile({ ...profile, githubUrl: e.target.value })}
              placeholder="https://github.com/..."
            />
          </div>
          <div>
            <label className="at-section-label">Portfolio URL</label>
            <input
              type="url"
              className="at-input"
              value={profile.portfolioUrl}
              onChange={(e) => setProfile({ ...profile, portfolioUrl: e.target.value })}
              placeholder="https://..."
            />
          </div>
        </div>

        <div>
          <label className="at-section-label">Resume & Background Text</label>
          <textarea
            className="at-input at-textarea"
            rows={5}
            value={profile.resumeText}
            onChange={(e) => setProfile({ ...profile, resumeText: e.target.value })}
            placeholder="Paste your resume summary, work experience highlights, top achievements, and technical skills..."
          />
          <div className="at-hint">The AI uses this to craft authentic, tailored answers.</div>
        </div>

        <div>
          <label className="at-section-label">Custom Motivation & Career Notes</label>
          <textarea
            className="at-input at-textarea"
            rows={3}
            value={profile.customNotes}
            onChange={(e) => setProfile({ ...profile, customNotes: e.target.value })}
            placeholder="What drives you? Preferred culture, technical passions, why you are looking for new roles..."
          />
        </div>

        <button type="submit" className="at-btn at-btn-primary">
          Save Candidate Profile
        </button>
      </form>
    </div>
  );
}
