export type ApplicationStatus =
  | "interested"
  | "saved"
  | "applied"
  | "assessment"
  | "interview"
  | "offer"
  | "rejected"
  | "withdrawn"
  | "no_response";

export type JobSource = "manual" | "browser_extension" | "email" | "import";

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    details: unknown | null;
  };
}
