import { useEffect, useState, type FormEvent } from "react";
import { getExtensionConfig, saveExtensionConfig } from "../lib/auth";
import type { ExtractedJob } from "../types/job";
import { JobReviewForm } from "./components/JobReviewForm";

export function App() {
  const [job, setJob] = useState<ExtractedJob | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [dashboardUrl, setDashboardUrl] = useState("http://localhost:5173");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [serverInput, setServerInput] = useState("");

  useEffect(() => {
    getExtensionConfig().then((cfg) => {
      setDashboardUrl(cfg.dashboardUrl);
      setServerInput(cfg.apiBaseUrl.replace(/\/api\/v1\/?$/, ""));
    });
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tabId = tabs[0]?.id;
      if (!tabId) return;
      chrome.tabs.sendMessage(tabId, { type: "EXTRACT_JOB" }, (resp) => {
        if (chrome.runtime.lastError || !resp?.ok) {
          setErrorMsg("Unable to extract from this page. Open a job listing tab.");
          return;
        }
        setJob(resp.job as ExtractedJob);
      });
    });
  }, []);

  async function handleSaveServer(e: FormEvent) {
    e.preventDefault();
    const cleaned = serverInput.trim().replace(/\/+$/, "");
    if (!cleaned) return;
    const updated = await saveExtensionConfig({
      apiBaseUrl: `${cleaned}/api/v1`,
      dashboardUrl: cleaned,
    });
    setDashboardUrl(updated.dashboardUrl);
    setSettingsOpen(false);
    setStatusMsg("Server URL saved.");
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
    <div style={{ padding: "14px", color: "#0f172a" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
        <strong style={{ fontSize: "14px" }}>ApplyTrack</strong>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <button
            type="button"
            onClick={() => setSettingsOpen((prev) => !prev)}
            style={{
              fontSize: "11px",
              color: "#475569",
              background: "transparent",
              border: "none",
              padding: 0,
              cursor: "pointer",
            }}
          >
            {settingsOpen ? "Close" : "Server"}
          </button>
          <a
            href={dashboardUrl}
            target="_blank"
            rel="noreferrer"
            style={{ fontSize: "11px", color: "#2563eb", textDecoration: "none" }}
          >
            Open Dashboard
          </a>
        </div>
      </div>

      {settingsOpen && (
        <form
          onSubmit={handleSaveServer}
          style={{
            padding: "8px",
            marginBottom: "10px",
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "6px",
            display: "flex",
            flexDirection: "column",
            gap: "6px",
          }}
        >
          <label style={{ fontSize: "11px", fontWeight: 600 }}>ApplyTrack Server URL</label>
          <input
            type="url"
            value={serverInput}
            onChange={(e) => setServerInput(e.target.value)}
            placeholder="https://your-app.onrender.com"
            required
            style={{
              fontSize: "12px",
              padding: "5px 7px",
              border: "1px solid #cbd5e1",
              borderRadius: "4px",
            }}
          />
          <button
            type="submit"
            style={{
              fontSize: "11px",
              fontWeight: 600,
              padding: "5px 8px",
              background: "#0f172a",
              color: "#ffffff",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
            }}
          >
            Save Server URL
          </button>
        </form>
      )}

      {errorMsg && (
        <div style={{ padding: "8px", background: "#fef2f2", color: "#b91c1c", borderRadius: "6px", fontSize: "12px", marginBottom: "8px" }}>
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div style={{ padding: "8px", background: "#ecfdf5", color: "#047857", borderRadius: "6px", fontSize: "12px", marginBottom: "8px" }}>
          {statusMsg}
        </div>
      )}

      {job ? (
        <JobReviewForm initialJob={job} submitting={submitting} onSubmit={handleSubmit} />
      ) : (
        !errorMsg && <p style={{ fontSize: "12px", color: "#64748b" }}>Scanning page...</p>
      )}
    </div>
  );
}
