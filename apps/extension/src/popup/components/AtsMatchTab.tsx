import { useEffect, useState } from "react";
import { analyzeAtsMatchWithAI, type AtsMatchResult } from "../../lib/ats-analyzer";
import { loadLLMConfig, loadUserProfile } from "../../lib/storage";
import type { LLMConfig, UserProfile } from "../../types/ai";
import type { ExtractedJob } from "../../types/job";

interface AtsMatchTabProps {
  currentJob: ExtractedJob | null;
  onGoToSettings: () => void;
}

export function AtsMatchTab({ currentJob, onGoToSettings }: AtsMatchTabProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [llm, setLlm] = useState<LLMConfig | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<AtsMatchResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    loadUserProfile().then(setProfile);
    loadLLMConfig().then(setLlm);
  }, []);

  const hasResume = Boolean(profile?.resumeText?.trim());
  const hasJobDesc = Boolean(currentJob?.description?.trim());

  async function handleRunAnalysis() {
    if (!profile || !currentJob?.description) return;
    setAnalyzing(true);
    setErrorMsg(null);

    try {
      const match = await analyzeAtsMatchWithAI({
        llmConfig: llm || { endpoint: "", apiKey: "", selectedModel: "", availableModels: [] },
        userProfile: profile,
        jobTitle: currentJob.title,
        companyName: currentJob.companyName,
        jobDescription: currentJob.description,
      });
      setResult(match);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to analyze match.");
    } finally {
      setAnalyzing(false);
    }
  }

  function getScoreBadgeClass(score: number) {
    if (score >= 75) return "at-score-high";
    if (score >= 50) return "at-score-med";
    return "at-score-low";
  }

  return (
    <div className="at-tab-content">
      {/* Target Context */}
      <div className="at-card at-field-group">
        <div className="at-card-header">
          <span className="at-card-title">Target Job Context</span>
          <span className="at-pill-tag">{currentJob?.sourcePlatform || "Active Page"}</span>
        </div>
        <div className="at-context-row">
          <div>
            <div className="at-context-title">{currentJob?.title || "No job detected"}</div>
            <div className="at-context-sub">{currentJob?.companyName || "Open a job posting tab"}</div>
          </div>
          {hasResume ? (
            <span className="at-tag at-tag-success">Resume Loaded</span>
          ) : (
            <span className="at-tag at-tag-warning">No Resume</span>
          )}
        </div>

        {!hasResume && (
          <div className="at-banner-notice">
            <span>Upload or paste your resume in Settings first so we can analyze your fit.</span>
            <button type="button" className="at-link-btn" onClick={onGoToSettings}>
              Upload Resume in Settings ↗
            </button>
          </div>
        )}

        <button
          type="button"
          className="at-btn at-btn-accent"
          disabled={analyzing || !hasResume || !hasJobDesc}
          onClick={handleRunAnalysis}
        >
          {analyzing && <span className="at-spinner" aria-hidden="true" />}
          {analyzing ? "Analyzing Keywords & Alignment..." : "🔍 Run ATS Match Analysis"}
        </button>
      </div>

      {errorMsg && <div className="at-alert at-alert-error">{errorMsg}</div>}

      {/* Analysis Results */}
      {result && (
        <div className="at-card at-field-group">
          <div className="at-score-header">
            <div className={`at-score-circle ${getScoreBadgeClass(result.score)}`}>
              <span className="at-score-number">{result.score}%</span>
              <span className="at-score-caption">ATS Match</span>
            </div>
            <div className="at-score-summary">
              <div className="at-card-header" style={{ marginBottom: 2 }}>
                <span className="at-card-title">
                  {result.score >= 75 ? "Strong Candidate Match" : result.score >= 50 ? "Moderate Match" : "Significant Skill Gaps"}
                </span>
                <span className={result.source === "ai" ? "at-tag at-tag-purple" : "at-tag at-tag-muted"}>
                  {result.source === "ai" ? "AI Analysis" : "Local Heuristic"}
                </span>
              </div>
              <p className="at-card-desc">
                {result.score >= 75
                  ? "Your resume strongly reflects the core skills required for this position."
                  : "Consider adding the missing keywords below to pass automated ATS filters."}
              </p>
            </div>
          </div>

          {/* Matched Skills */}
          {result.matchedSkills.length > 0 && (
            <div>
              <span className="at-section-label">Matched Keywords &amp; Skills ({result.matchedSkills.length}):</span>
              <div className="at-chips-wrap">
                {result.matchedSkills.map((s, idx) => (
                  <span key={idx} className="at-chip at-chip-green">
                    ✓ {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Missing Skills */}
          {result.missingSkills.length > 0 && (
            <div>
              <span className="at-section-label">Missing From Resume ({result.missingSkills.length}):</span>
              <div className="at-chips-wrap">
                {result.missingSkills.map((s, idx) => (
                  <span key={idx} className="at-chip at-chip-red">
                    + {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Recommendations */}
          {result.recommendations.length > 0 && (
            <div>
              <span className="at-section-label">Tailoring Recommendations:</span>
              <ul className="at-tips-list">
                {result.recommendations.map((rec, idx) => (
                  <li key={idx}>{rec}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
