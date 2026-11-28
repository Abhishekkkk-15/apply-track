import { useState } from "react";
import type { ExtractedJob } from "../../types/job";

interface JobReviewFormProps {
  initialJob: ExtractedJob;
  submitting: boolean;
  onSubmit: (job: ExtractedJob, action: "save" | "applied") => void;
}

const inputStyle = {
  width: "100%",
  boxSizing: "border-box" as const,
  padding: "6px 8px",
  borderRadius: "6px",
  border: "1px solid #cbd5e1",
  fontSize: "12px",
};

export function JobReviewForm({ initialJob, submitting, onSubmit }: JobReviewFormProps) {
  const [job, setJob] = useState<ExtractedJob>(initialJob);

  function updateField<K extends keyof ExtractedJob>(key: K, value: ExtractedJob[K]) {
    setJob((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <div>
        <label style={{ fontSize: "11px", fontWeight: 600 }}>Role Title *</label>
        <input
          style={inputStyle}
          value={job.title ?? ""}
          onChange={(e) => updateField("title", e.target.value || null)}
        />
      </div>
      <div>
        <label style={{ fontSize: "11px", fontWeight: 600 }}>Company</label>
        <input
          style={inputStyle}
          value={job.companyName ?? ""}
          onChange={(e) => updateField("companyName", e.target.value || null)}
        />
      </div>
      <div>
        <label style={{ fontSize: "11px", fontWeight: 600 }}>Location</label>
        <input
          style={inputStyle}
          value={job.location ?? ""}
          onChange={(e) => updateField("location", e.target.value || null)}
        />
      </div>
      <div>
        <label style={{ fontSize: "11px", fontWeight: 600 }}>Description</label>
        <textarea
          rows={3}
          style={inputStyle}
          value={job.description ?? ""}
          onChange={(e) => updateField("description", e.target.value || null)}
        />
      </div>
      <div style={{ fontSize: "11px", color: "#64748b" }}>
        Confidence: {Math.round(job.confidence * 100)}%
        {job.sourcePlatform ? ` · ${job.sourcePlatform}` : ""}
      </div>
      <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
        <button
          type="button"
          disabled={submitting || !job.title}
          onClick={() => onSubmit(job, "save")}
          style={{
            flex: 1,
            padding: "8px",
            borderRadius: "6px",
            border: "1px solid #0f172a",
            background: "#fff",
            color: "#0f172a",
            fontWeight: 600,
            fontSize: "12px",
            cursor: "pointer",
          }}
        >
          Save Job
        </button>
        <button
          type="button"
          disabled={submitting || !job.title}
          onClick={() => onSubmit(job, "applied")}
          style={{
            flex: 1,
            padding: "8px",
            borderRadius: "6px",
            border: "none",
            background: "#0f172a",
            color: "#fff",
            fontWeight: 600,
            fontSize: "12px",
            cursor: "pointer",
          }}
        >
          Mark as Applied
        </button>
      </div>
    </div>
  );
}
