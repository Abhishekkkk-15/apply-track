from enum import StrEnum


class ApplicationStatus(StrEnum):
    INTERESTED = "interested"
    SAVED = "saved"
    APPLIED = "applied"
    ASSESSMENT = "assessment"
    INTERVIEW = "interview"
    OFFER = "offer"
    REJECTED = "rejected"
    WITHDRAWN = "withdrawn"
    NO_RESPONSE = "no_response"


class JobSource(StrEnum):
    MANUAL = "manual"
    BROWSER_EXTENSION = "browser_extension"
    EMAIL = "email"
    IMPORT = "import"


class IntegrationProvider(StrEnum):
    GMAIL = "gmail"
    GOOGLE_SHEETS = "google_sheets"
    GOOGLE_DOCS = "google_docs"


class IntegrationStatus(StrEnum):
    CONNECTED = "connected"
    DISCONNECTED = "disconnected"
    ERROR = "error"
    REAUTH_REQUIRED = "reauth_required"


class ApplicationEventType(StrEnum):
    JOB_SAVED = "job_saved"
    APPLICATION_SUBMITTED = "application_submitted"
    ASSESSMENT_RECEIVED = "assessment_received"
    ASSESSMENT_COMPLETED = "assessment_completed"
    INTERVIEW_SCHEDULED = "interview_scheduled"
    INTERVIEW_COMPLETED = "interview_completed"
    OFFER_RECEIVED = "offer_received"
    APPLICATION_REJECTED = "application_rejected"
    APPLICATION_WITHDRAWN = "application_withdrawn"
    FOLLOW_UP_SENT = "follow_up_sent"
    STATUS_CHANGED = "status_changed"
    NOTE_ADDED = "note_added"
    EMAIL_RECEIVED = "email_received"
