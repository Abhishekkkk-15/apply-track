import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import { parsePdfToText } from "../../lib/pdf-parser";
import { extractProfileFromResumeText } from "../../lib/resume-extractor";
import {
  loadLLMConfig,
  loadStoredResumeFile,
  loadUserProfile,
  saveLLMConfig,
  saveStoredResumeFile,
  saveUserProfile,
  type StoredResumeFile,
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

  const [storedFile, setStoredFile] = useState<StoredResumeFile | null>(null);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [parsingPdf, setParsingPdf] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [llmSavedMsg, setLlmSavedMsg] = useState<string | null>(null);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const isPopupMode =
    typeof window !== "undefined" &&
    window.innerWidth <= 450 &&
    !new URLSearchParams(window.location.search).get("full");

  function handleDropzoneClick() {
    if (parsingPdf) return;
    if (isPopupMode && typeof chrome !== "undefined" && chrome.tabs?.create && chrome.runtime?.getURL) {
      chrome.tabs.create({
        url: chrome.runtime.getURL("popup.html?tab=settings&full=1"),
      });
      return;
    }
    fileInputRef.current?.click();
  }

  useEffect(() => {
    loadLLMConfig().then(setLlm);
    loadUserProfile().then(setProfile);
    loadStoredResumeFile().then(setStoredFile);
  }, []);

  async function handleResumeFileUpload(file: File) {
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setErrorMsg("Please upload a PDF file (.pdf)");
      return;
    }
    setParsingPdf(true);
    setErrorMsg(null);
    setProfileSavedMsg(null);

    try {
      const arrayBuffer = await file.arrayBuffer();

      // Convert array buffer to base64 for persistent extension storage
      const bytes = new Uint8Array(arrayBuffer);
      let binary = "";
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64Data = btoa(binary);

      // Parse text from PDF
      const extractedText = await parsePdfToText(arrayBuffer);
      if (!extractedText.trim()) {
        throw new Error(
          "Could not extract readable text from this PDF (it may be a scanned image or protected)."
        );
      }

      // Extract structured profile fields
      const parsed = extractProfileFromResumeText(extractedText);

      const merged: UserProfile = {
        fullName: parsed.fullName || profile.fullName,
        email: parsed.email || profile.email,
        phone: parsed.phone || profile.phone,
        location: parsed.location || profile.location,
        linkedinUrl: parsed.linkedinUrl || profile.linkedinUrl,
        githubUrl: parsed.githubUrl || profile.githubUrl,
        portfolioUrl: parsed.portfolioUrl || profile.portfolioUrl,
        currentTitle: parsed.currentTitle || profile.currentTitle,
        yearsOfExperience: parsed.yearsOfExperience || profile.yearsOfExperience,
        resumeText: parsed.resumeText,
        customNotes: profile.customNotes,
      };

      const fileMeta: StoredResumeFile = {
        fileName: file.name,
        fileType: file.type || "application/pdf",
        fileSize: file.size,
        base64Data,
        uploadedAt: new Date().toISOString(),
      };

      await saveUserProfile(merged);
      await saveStoredResumeFile(fileMeta);

      setProfile(merged);
      setStoredFile(fileMeta);

      const count = [
        merged.fullName,
        merged.email,
        merged.phone,
        merged.location,
        merged.currentTitle,
        merged.yearsOfExperience,
        merged.linkedinUrl,
        merged.githubUrl,
        merged.portfolioUrl,
      ].filter(Boolean).length;

      setProfileSavedMsg(`Resume parsed! Auto-populated ${count} fields from "${file.name}"`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to parse PDF resume.");
    } finally {
      setParsingPdf(false);
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      handleResumeFileUpload(file);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleResumeFileUpload(file);
    }
  }

  async function handleRemoveFile() {
    await saveStoredResumeFile(null);
    setStoredFile(null);
    setProfileSavedMsg("Uploaded resume removed.");
  }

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

      {/* Section 1: Resume PDF Auto-Parser */}
      <div className="at-card at-field-group">
        <div className="at-card-header">
          <span className="at-card-title">Instant Resume PDF Parser</span>
          <span className="at-pill-tag">Auto-Fill</span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          style={{ display: "none" }}
          onChange={handleFileChange}
        />

        <div
          className={`at-dropzone ${dragOver ? "at-dropzone-active" : ""} ${parsingPdf ? "at-dropzone-disabled" : ""}`}
          onClick={handleDropzoneClick}
          onDragOver={(e) => {
            e.preventDefault();
            if (!parsingPdf) setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            if (parsingPdf) {
              e.preventDefault();
              return;
            }
            handleDrop(e);
          }}
        >
          <div className="at-dropzone-icon">
            {parsingPdf ? (
              <span className="at-spinner" aria-hidden="true" />
            ) : (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="12" y1="18" x2="12" y2="12" />
                <line x1="9" y1="15" x2="12" y2="12" />
                <line x1="15" y1="15" x2="12" y2="12" />
              </svg>
            )}
          </div>
          <span className="at-dropzone-text">
            {parsingPdf
              ? "Parsing Resume PDF..."
              : isPopupMode
                ? "Click to open Full Tab & Upload PDF"
                : "Drop Resume PDF here or click to browse"}
          </span>
          <span className="at-hint">
            {isPopupMode
              ? "Opens in a browser tab so Chrome doesn't close the file picker (or drag & drop PDF here)"
              : "Auto-extracts Contact Details, Experience, Education & Links instantly"}
          </span>
        </div>

        {storedFile && (
          <div className="at-resume-pill">
            <div className="at-resume-info">
              <span className="at-resume-name">📄 {storedFile.fileName}</span>
              <span className="at-resume-size">({(storedFile.fileSize / 1024).toFixed(0)} KB)</span>
            </div>
            <button
              type="button"
              className="at-btn-remove"
              onClick={handleRemoveFile}
              title="Remove resume"
            >
              Remove
            </button>
          </div>
        )}
      </div>

      {/* Section 2: LLM Configuration */}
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
            {fetchingModels && <span className="at-spinner" aria-hidden="true" />}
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

      {/* Section 3: Candidate Profile & Resume */}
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
            placeholder="Upload your resume PDF above or paste your summary here..."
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
