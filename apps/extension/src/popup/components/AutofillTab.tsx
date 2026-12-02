import { useEffect, useState } from "react";
import { loadLLMConfig, loadStoredResumeFile, loadUserProfile, type StoredResumeFile } from "../../lib/storage";
import type { AutofillSummary, LLMConfig, UserProfile } from "../../types/ai";

interface AutofillTabProps {
  onGoToSettings: () => void;
}

export function AutofillTab({ onGoToSettings }: AutofillTabProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [llm, setLlm] = useState<LLMConfig | null>(null);
  const [resumeFile, setResumeFile] = useState<StoredResumeFile | null>(null);
  const [running, setRunning] = useState(false);
  const [summary, setSummary] = useState<AutofillSummary | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    loadUserProfile().then(setProfile);
    loadLLMConfig().then(setLlm);
    loadStoredResumeFile().then(setResumeFile);
  }, []);

  const hasBasicProfile = Boolean(profile?.fullName && profile?.email);
  const hasAIConfig = Boolean(llm?.endpoint && llm?.selectedModel);

  async function handleTriggerAutofill() {
    setRunning(true);
    setErrorMsg(null);
    setSummary(null);

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tabId = tabs[0]?.id;
      if (!tabId) {
        setRunning(false);
        setErrorMsg("No active tab detected.");
        return;
      }

      chrome.tabs.sendMessage(
        tabId,
        {
          type: "AUTOFILL_FORM",
          payload: {
            profile: profile || {},
            llmConfig: llm || {},
            resumeFile,
          },
        },
        (resp) => {
          setRunning(false);
          if (chrome.runtime.lastError || !resp?.ok) {
            setErrorMsg(
              resp?.error ??
                "Could not auto-fill active page. Ensure the tab is an application form and refresh if needed."
            );
            return;
          }
          setSummary(resp.summary as AutofillSummary);
        }
      );
    });
  }

  return (
    <div className="at-tab-content">
      {/* Status Bar */}
      <div className="at-card at-field-group">
        <div className="at-status-grid at-status-grid-3">
          <div className="at-status-item">
            <span className="at-status-label">Profile</span>
            {hasBasicProfile ? (
              <span className="at-tag at-tag-success">Ready ({profile?.fullName.split(" ")[0]})</span>
            ) : (
              <span className="at-tag at-tag-warning">Incomplete</span>
            )}
          </div>
          <div className="at-status-item">
            <span className="at-status-label">Resume PDF</span>
            {resumeFile ? (
              <span className="at-tag at-tag-success" title={resumeFile.fileName}>Attached</span>
            ) : (
              <span className="at-tag at-tag-muted">None uploaded</span>
            )}
          </div>
          <div className="at-status-item">
            <span className="at-status-label">AI Model</span>
            {hasAIConfig ? (
              <span className="at-tag at-tag-success">{llm?.selectedModel}</span>
            ) : (
              <span className="at-tag at-tag-muted">None</span>
            )}
          </div>
        </div>

        {(!hasBasicProfile || !hasAIConfig) && (
          <div className="at-banner-notice">
            <span>
              {!hasBasicProfile
                ? "Add your resume and info in Settings so the autofiller knows your background."
                : "Configure your OpenAI-compatible endpoint to auto-generate answers to open-ended questions."}
            </span>
            <button
              type="button"
              className="at-link-btn"
              onClick={onGoToSettings}
            >
              Configure in Settings ↗
            </button>
          </div>
        )}
      </div>

      {/* Main Action Card */}
      <div className="at-card at-action-card">
        <div className="at-action-info">
          <h3 className="at-card-title">One-Click Form Autofill</h3>
          <p className="at-card-desc">
            Scans the active job application form, populates your contact details, URLs, and uses AI
            to answer subjective questions based on your resume.
          </p>
        </div>

        <button
          type="button"
          className="at-btn at-btn-accent"
          disabled={running || !hasBasicProfile}
          onClick={handleTriggerAutofill}
        >
          {running && <span className="at-spinner" aria-hidden="true" />}
          {running ? "Scanning & Auto-filling Form..." : "⚡ Auto-fill Form"}
        </button>
      </div>

      {errorMsg && <div className="at-alert at-alert-error">{errorMsg}</div>}

      {/* Results Summary */}
      {summary && (
        <div className="at-card at-field-group">
          <div className="at-card-header">
            <span className="at-card-title">Autofill Summary</span>
            <span className="at-pill-tag">
              {summary.deterministicFilled + summary.aiFilled} Fields Filled
            </span>
          </div>

          <div className="at-stats-row">
            <div className="at-stat-box">
              <span className="at-stat-num">{summary.deterministicFilled}</span>
              <span className="at-stat-label">Profile Fields</span>
            </div>
            <div className="at-stat-box">
              <span className="at-stat-num">{summary.aiFilled}</span>
              <span className="at-stat-label">AI Answers</span>
            </div>
            <div className="at-stat-box">
              <span className="at-stat-num">{summary.skipped}</span>
              <span className="at-stat-label">Skipped</span>
            </div>
          </div>

          {summary.details.length > 0 && (
            <div className="at-details-list">
              <span className="at-section-label">Filled Fields on Page:</span>
              {summary.details.map((d, i) => (
                <div key={i} className="at-detail-item">
                  <div className="at-detail-left">
                    <span className="at-detail-label">{d.fieldLabel || d.fieldName}</span>
                    <span className="at-detail-val">{d.value.slice(0, 75)}{d.value.length > 75 ? "..." : ""}</span>
                  </div>
                  <span className={d.isAI ? "at-tag at-tag-purple" : "at-tag at-tag-success"}>
                    {d.isAI ? "AI" : "Profile"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
