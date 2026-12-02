import { useEffect, useState } from "react";
import { generateOutreachDrafts, type OutreachDrafts } from "../../lib/outreach-generator";
import { loadLLMConfig, loadUserProfile } from "../../lib/storage";
import type { LLMConfig, UserProfile } from "../../types/ai";
import type { ExtractedJob } from "../../types/job";

interface OutreachTabProps {
  currentJob: ExtractedJob | null;
}

export function OutreachTab({ currentJob }: OutreachTabProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [llm, setLlm] = useState<LLMConfig | null>(null);
  const [recruiterName, setRecruiterName] = useState("");
  const [generating, setGenerating] = useState(false);
  const [drafts, setDrafts] = useState<OutreachDrafts | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    loadUserProfile().then(setProfile);
    loadLLMConfig().then(setLlm);
  }, []);

  async function handleGenerate() {
    if (!profile) return;
    setGenerating(true);
    setErrorMsg(null);

    try {
      const generated = await generateOutreachDrafts({
        llmConfig: llm || { endpoint: "", apiKey: "", selectedModel: "", availableModels: [] },
        userProfile: profile,
        companyName: currentJob?.companyName,
        jobTitle: currentJob?.title,
        recruiterName: recruiterName.trim() || undefined,
        jobDescription: currentJob?.description,
      });
      setDrafts(generated);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to generate outreach drafts.");
    } finally {
      setGenerating(false);
    }
  }

  function handleCopy(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  return (
    <div className="at-tab-content">
      {/* Target Info & Recruiter input */}
      <div className="at-card at-field-group">
        <div className="at-card-header">
          <span className="at-card-title">Recruiter &amp; InMail Outreach</span>
          <span className="at-pill-tag">1-Click</span>
        </div>

        <div className="at-context-row">
          <div>
            <div className="at-context-title">{currentJob?.title || "Target Role"}</div>
            <div className="at-context-sub">{currentJob?.companyName || "Target Company"}</div>
          </div>
          <span className="at-tag at-tag-purple">Personalized</span>
        </div>

        <div>
          <label className="at-section-label">Recruiter / Contact Name (Optional)</label>
          <input
            type="text"
            className="at-input"
            value={recruiterName}
            onChange={(e) => setRecruiterName(e.target.value)}
            placeholder="e.g. Sarah Connor or Hiring Manager"
          />
        </div>

        <button
          type="button"
          className="at-btn at-btn-accent"
          disabled={generating}
          onClick={handleGenerate}
        >
          {generating && <span className="at-spinner" aria-hidden="true" />}
          {generating ? "Crafting Outreach Notes..." : "⚡ Generate Outreach Drafts"}
        </button>
      </div>

      {errorMsg && <div className="at-alert at-alert-error">{errorMsg}</div>}

      {/* Generated Drafts */}
      {drafts && (
        <div className="at-field-group">
          {/* 1. LinkedIn Connection Note */}
          <div className="at-card at-field-group">
            <div className="at-card-header">
              <span className="at-card-title">LinkedIn Connection Note</span>
              <span
                className={`at-pill-tag ${
                  drafts.linkedinNote.length <= 300 ? "at-tag-success" : "at-tag-warning"
                }`}
              >
                {drafts.linkedinNote.length} / 300 chars
              </span>
            </div>
            <p className="at-card-desc">
              Tailored for LinkedIn's connection invite modal (300 character max).
            </p>
            <textarea
              className="at-input at-textarea"
              rows={3}
              value={drafts.linkedinNote}
              readOnly
            />
            <button
              type="button"
              className="at-btn at-btn-secondary"
              onClick={() => handleCopy(drafts.linkedinNote, "linkedin")}
            >
              {copiedKey === "linkedin" ? "✓ Copied to Clipboard!" : "Copy LinkedIn Note"}
            </button>
          </div>

          {/* 2. Recruiter InMail / Direct Email */}
          <div className="at-card at-field-group">
            <div className="at-card-header">
              <span className="at-card-title">Recruiter InMail / Direct Message</span>
              <span className="at-pill-tag">3 Paragraphs</span>
            </div>
            <div>
              <span className="at-section-label">Subject:</span>
              <div className="at-copy-row">
                <input type="text" className="at-input" value={drafts.inMailSubject} readOnly />
                <button
                  type="button"
                  className="at-pill-btn"
                  onClick={() => handleCopy(drafts.inMailSubject, "subject")}
                >
                  {copiedKey === "subject" ? "✓ Copied" : "Copy"}
                </button>
              </div>
            </div>
            <div>
              <span className="at-section-label">Body:</span>
              <textarea
                className="at-input at-textarea"
                rows={6}
                value={drafts.inMailBody}
                readOnly
              />
            </div>
            <button
              type="button"
              className="at-btn at-btn-secondary"
              onClick={() => handleCopy(drafts.inMailBody, "inmail")}
            >
              {copiedKey === "inmail" ? "✓ Copied to Clipboard!" : "Copy InMail Body"}
            </button>
          </div>

          {/* 3. Follow-up Email */}
          <div className="at-card at-field-group">
            <div className="at-card-header">
              <span className="at-card-title">Application Follow-Up Note</span>
              <span className="at-pill-tag">Post-Apply</span>
            </div>
            <textarea
              className="at-input at-textarea"
              rows={4}
              value={drafts.followUpEmail}
              readOnly
            />
            <button
              type="button"
              className="at-btn at-btn-secondary"
              onClick={() => handleCopy(drafts.followUpEmail, "followup")}
            >
              {copiedKey === "followup" ? "✓ Copied to Clipboard!" : "Copy Follow-Up Note"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
