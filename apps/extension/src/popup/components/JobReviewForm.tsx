import { useState } from "react";
import type { ExtractedJob } from "../../types/job";

interface JobReviewFormProps {
  initialJob: ExtractedJob;
  submitting: boolean;
  onSubmit: (job: ExtractedJob, action: "save" | "applied") => void;
}

export function JobReviewForm({ initialJob, submitting, onSubmit }: JobReviewFormProps) {
  const [job, setJob] = useState<ExtractedJob>(initialJob);

  function updateField<K extends keyof ExtractedJob>(key: K, value: ExtractedJob[K]) {
    setJob((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="at-field-group">
      <div>
        <label className="at-section-label">Role Title *</label>
        <input
          className="at-input"
          value={job.title ?? ""}
          onChange={(e) => updateField("title", e.target.value || null)}
        />
      </div>

      <div>
        <label className="at-section-label">Company</label>
        <input
          className="at-input"
          value={job.companyName ?? ""}
          onChange={(e) => updateField("companyName", e.target.value || null)}
        />
      </div>

      <div>
        <label className="at-section-label">Location</label>
        <input
          className="at-input"
          value={job.location ?? ""}
          onChange={(e) => updateField("location", e.target.value || null)}
        />
      </div>

      <div>
        <label className="at-section-label">Description</label>
        <textarea
          rows={3}
          className="at-textarea"
          value={job.description ?? ""}
          onChange={(e) => updateField("description", e.target.value || null)}
        />
      </div>

      <div className="at-meta-strip">
        <span className="at-badge">
          <span className="at-dot" />
          {Math.round(job.confidence * 100)}% Match
        </span>
        <span>{job.sourcePlatform ?? "web page"}</span>
      </div>

      <div className="at-actions">
        <button
          type="button"
          className="at-btn at-btn-secondary"
          disabled={submitting || !job.title}
          onClick={() => onSubmit(job, "save")}
        >
          {submitting && <span className="at-spinner" aria-hidden="true" />}
          {submitting ? "Saving..." : "Save Job"}
        </button>
        <button
          type="button"
          className="at-btn at-btn-primary"
          disabled={submitting || !job.title}
          onClick={() => onSubmit(job, "applied")}
        >
          {submitting && <span className="at-spinner" aria-hidden="true" />}
          {submitting ? "Saving..." : "Mark Applied"}
        </button>
      </div>
    </div>
  );
}
