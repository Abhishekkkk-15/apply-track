from dataclasses import dataclass

from app.modules.integrations.gmail.parser import ParsedEmail
from app.shared.enums import ApplicationEventType, ApplicationStatus


@dataclass(slots=True)
class EmailClassification:
    detected_type: str | None
    target_status: ApplicationStatus | None
    event_type: ApplicationEventType | None


_RULES: list[tuple[tuple[str, ...], str, ApplicationStatus | None, ApplicationEventType]] = [
    (
        ("offer letter", "pleased to offer", "job offer", "formal offer"),
        "offer",
        ApplicationStatus.OFFER,
        ApplicationEventType.OFFER_RECEIVED,
    ),
    (
        (
            "unfortunately",
            "not moving forward",
            "other candidates",
            "regret to inform",
            "decided not to proceed",
        ),
        "rejection",
        ApplicationStatus.REJECTED,
        ApplicationEventType.APPLICATION_REJECTED,
    ),
    (
        ("reschedule", "rescheduling your interview"),
        "interview_rescheduling",
        ApplicationStatus.INTERVIEW,
        ApplicationEventType.INTERVIEW_SCHEDULED,
    ),
    (
        (
            "interview invitation",
            "schedule an interview",
            "technical interview",
            "phone screen",
            "interview with",
        ),
        "interview_invitation",
        ApplicationStatus.INTERVIEW,
        ApplicationEventType.INTERVIEW_SCHEDULED,
    ),
    (
        ("completed your assessment", "assessment submitted"),
        "assessment_completion",
        ApplicationStatus.ASSESSMENT,
        ApplicationEventType.ASSESSMENT_COMPLETED,
    ),
    (
        ("coding assessment", "online assessment", "take-home", "hackerrank", "codility"),
        "assessment_invitation",
        ApplicationStatus.ASSESSMENT,
        ApplicationEventType.ASSESSMENT_RECEIVED,
    ),
    (
        ("thank you for applying", "application received", "we received your application"),
        "application_confirmation",
        ApplicationStatus.APPLIED,
        ApplicationEventType.APPLICATION_SUBMITTED,
    ),
    (
        ("recruiter", "reaching out", "opportunity at"),
        "general_recruiter",
        None,
        ApplicationEventType.EMAIL_RECEIVED,
    ),
]


def classify_email(parsed: ParsedEmail) -> EmailClassification:
    """Deterministically classify an email into an ApplyTrack event type."""
    haystack = f"{parsed.subject or ''} {parsed.snippet}".lower()
    for keywords, detected_type, target_status, event_type in _RULES:
        if any(kw in haystack for kw in keywords):
            return EmailClassification(
                detected_type=detected_type,
                target_status=target_status,
                event_type=event_type,
            )
    return EmailClassification(detected_type=None, target_status=None, event_type=None)
