import { useEffect, useState } from "react";
import { getExtensionConfig } from "../lib/auth";
import type { ExtractedJob } from "../types/job";
import { JobReviewForm } from "./components/JobReviewForm";

export function App() {
  const [job, setJob] = useState<ExtractedJob | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [dashboardUrl, setDashboardUrl] = useState("http://localhost:5173");

  useEffect(() => {
    getExtensionConfig().then((cfg) => setDashboardUrl(cfg.dashboardUrl));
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
        <a
          href={dashboardUrl}
          target="_blank"
          rel="noreferrer"
          style={{ fontSize: "11px", color: "#2563eb", textDecoration: "none" }}
        >
          Open Dashboard
        </a>
      </div>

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
