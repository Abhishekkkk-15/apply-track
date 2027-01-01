import { useEffect, useState, type FormEvent } from "react";
import { getExtensionConfig, saveExtensionConfig } from "../lib/auth";
import type { ExtractedJob } from "../types/job";
import { JobReviewForm } from "./components/JobReviewForm";
import { AutofillTab } from "./components/AutofillTab";
import { ProfileSettingsTab } from "./components/ProfileSettingsTab";
import { AtsMatchTab } from "./components/AtsMatchTab";
import { OutreachTab } from "./components/OutreachTab";

type TabId = "capture" | "autofill" | "ats" | "outreach" | "settings";

const VALID_TABS: TabId[] = ["capture", "autofill", "ats", "outreach", "settings"];

function getInitialTab(): TabId {
  const param = new URLSearchParams(window.location.search).get("tab");
  return param && VALID_TABS.includes(param as TabId) ? (param as TabId) : "capture";
}

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>(getInitialTab);
  const [job, setJob] = useState<ExtractedJob | null>(null);
  const [scanning, setScanning] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [dashboardUrl, setDashboardUrl] = useState("http://localhost:5173");
  const [serverSettingsOpen, setServerSettingsOpen] = useState(false);
  const [serverInput, setServerInput] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [hasToken, setHasToken] = useState(false);

  useEffect(() => {
    getExtensionConfig().then((cfg) => {
      setDashboardUrl(cfg.dashboardUrl);
      setServerInput(cfg.apiBaseUrl.replace(/\/api\/v1\/?$/, ""));
      setTokenInput(cfg.accessToken ?? "");
      setHasToken(Boolean(cfg.accessToken));
    });
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tabId = tabs[0]?.id;
      if (!tabId) {
        setScanning(false);
        return;
      }
      const extract = (retried = false) => {
        chrome.tabs.sendMessage(tabId, { type: "EXTRACT_JOB" }, (resp) => {
          if (chrome.runtime.lastError && !retried && chrome.scripting?.executeScript) {
            chrome.scripting.executeScript(
              { target: { tabId }, files: ["content.js"] },
              () => {
                if (chrome.runtime.lastError) {
                  setScanning(false);
                  return;
                }
                extract(true);
              },
            );
            return;
          }
          setScanning(false);
          if (chrome.runtime.lastError || !resp?.ok) {
            return;
          }
          setJob(resp.job as ExtractedJob);
        });
      };
      extract();
    });
  }, []);

  async function handleSaveServer(e: FormEvent) {
    e.preventDefault();
    const cleaned = serverInput.trim().replace(/\/+$/, "");
    if (!cleaned) return;
    const cleanedToken = tokenInput.trim() || null;
    const updated = await saveExtensionConfig({
      apiBaseUrl: `${cleaned}/api/v1`,
      dashboardUrl: cleaned,
      accessToken: cleanedToken,
    });
    setDashboardUrl(updated.dashboardUrl);
    setHasToken(Boolean(updated.accessToken));
    setServerSettingsOpen(false);
    setStatusMsg(updated.accessToken ? "Server URL & extension token saved." : "Server URL saved.");
  }

  function handleSubmit(updated: ExtractedJob, action: "save" | "applied") {
    setSubmitting(true);
    setErrorMsg(null);
    setStatusMsg(null);
    const idempotencyKey = `${action}-${crypto.randomUUID()}`;
    chrome.runtime.sendMessage(
      { type: "CAPTURE_JOB", payload: { idempotencyKey, action, job: updated } },
      (resp) => {
        setSubmitting(false);
        if (!resp?.ok) {
          setErrorMsg(resp?.error ?? "Capture failed. Ensure you are signed in to ApplyTrack.");
          return;
        }
        setStatusMsg(action === "applied" ? "Marked as applied!" : "Job saved to ApplyTrack!");
      },
    );
  }

  return (
    <div className="at-shell">
      <header className="at-header">
        <div className="at-brand">
          <div className="at-logo" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
          </div>
          <span className="at-brand-name">ApplyTrack</span>
        </div>

        <div className="at-header-actions">
          <button
            type="button"
            className="at-pill-btn"
            onClick={() => setServerSettingsOpen((prev) => !prev)}
            title="Backend server URL & Extension Token"
          >
            {hasToken && <span className="at-dot" />}
            {serverSettingsOpen ? "Close" : "API"}
          </button>
          <a
            href={dashboardUrl}
            target="_blank"
            rel="noreferrer"
            className="at-pill-btn"
          >
            Dashboard ↗
          </a>
        </div>
      </header>

      {/* Primary Tab Navigation */}
      <nav className="at-nav-tabs">
        <button
          type="button"
          className={`at-tab-btn ${activeTab === "capture" ? "at-tab-active" : ""}`}
          onClick={() => setActiveTab("capture")}
        >
          Capture
        </button>
        <button
          type="button"
          className={`at-tab-btn ${activeTab === "autofill" ? "at-tab-active" : ""}`}
          onClick={() => setActiveTab("autofill")}
        >
          Auto-Fill
        </button>
        <button
          type="button"
          className={`at-tab-btn ${activeTab === "ats" ? "at-tab-active" : ""}`}
          onClick={() => setActiveTab("ats")}
        >
          ATS Match
        </button>
        <button
          type="button"
          className={`at-tab-btn ${activeTab === "outreach" ? "at-tab-active" : ""}`}
          onClick={() => setActiveTab("outreach")}
        >
          Outreach
        </button>
        <button
          type="button"
          className={`at-tab-btn ${activeTab === "settings" ? "at-tab-active" : ""}`}
          onClick={() => setActiveTab("settings")}
        >
          Profile & AI
        </button>
      </nav>

      <main className="at-main">
        {serverSettingsOpen && (
          <form onSubmit={handleSaveServer} className="at-card at-field-group">
            <div>
              <label className="at-section-label">ApplyTrack Backend Server URL</label>
              <input
                type="url"
                className="at-input"
                value={serverInput}
                onChange={(e) => setServerInput(e.target.value)}
                placeholder="http://localhost:8000"
                required
              />
            </div>
            <div>
              <label className="at-section-label">Extension Token (from Integrations)</label>
              <input
                type="password"
                className="at-input"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="Paste token from Dashboard → Integrations"
              />
            </div>
            <button type="submit" className="at-btn at-btn-primary">
              Save API Settings
            </button>
          </form>
        )}

        {errorMsg && (
          <div className="at-alert at-alert-error">
            <span>{errorMsg}</span>
          </div>
        )}
        {statusMsg && (
          <div className="at-alert at-alert-success">
            <span>{statusMsg}</span>
          </div>
        )}

        {activeTab === "capture" && (
          scanning ? (
            <div className="at-card at-empty">
              <span className="at-loading-inline">
                <span className="at-spinner" aria-hidden="true" />
                Scanning page for job details...
              </span>
            </div>
          ) : job ? (
            <div className="at-card">
              <JobReviewForm initialJob={job} submitting={submitting} onSubmit={handleSubmit} />
            </div>
          ) : (
            <div className="at-card at-empty">
              No active job posting detected on this tab. Open a job listing page (LinkedIn, Greenhouse, Lever, Indeed, etc.) to capture.
            </div>
          )
        )}

        {activeTab === "autofill" && (
          <AutofillTab onGoToSettings={() => setActiveTab("settings")} />
        )}

        {activeTab === "ats" && (
          <AtsMatchTab currentJob={job} onGoToSettings={() => setActiveTab("settings")} />
        )}

        {activeTab === "outreach" && (
          <OutreachTab currentJob={job} />
        )}

        {activeTab === "settings" && <ProfileSettingsTab />}
      </main>
    </div>
  );
}
