import re
from dataclasses import dataclass, field
from datetime import UTC, datetime
from email.utils import parseaddr, parsedate_to_datetime
from typing import Any

_EMAIL_ADDR_RE = re.compile(r"[\w.+-]+@([\w-]+\.[\w.-]+)")
_URL_RE = re.compile(r"https?://[^\s<>\"']+")
_ATS_DOMAINS = frozenset(
    {"greenhouse.io", "lever.co", "myworkdayjobs.com", "ashbyhq.com", "smartrecruiters.com"}
)
_NOREPLY_PREFIXES = (
    "noreply",
    "no-reply",
    "donotreply",
    "do-not-reply",
    "notifications",
    "mailer-daemon",
    "bounce",
)


@dataclass(slots=True)
class ParsedEmail:
    gmail_message_id: str
    gmail_thread_id: str | None
    sender: str | None
    sender_domain: str | None
    subject: str | None
    snippet: str
    received_at: datetime | None
    urls: list[str] = field(default_factory=list)
    recruiter_name: str | None = None
    recruiter_email: str | None = None


def _extract_header(headers: list[dict[str, str]], name: str) -> str | None:
    target = name.lower()
    for h in headers:
        if h.get("name", "").lower() == target:
            return h.get("value")
    return None


def parse_gmail_message(raw: dict[str, Any]) -> ParsedEmail:
    """Extract metadata and signals without persisting full email bodies."""
    payload = raw.get("payload", {})
    headers = payload.get("headers", [])

    sender = _extract_header(headers, "From")
    subject = _extract_header(headers, "Subject")
    date_raw = _extract_header(headers, "Date")
    snippet = (raw.get("snippet") or "").strip()

    sender_domain: str | None = None
    if sender:
        m = _EMAIL_ADDR_RE.search(sender.lower())
        if m:
            domain = m.group(1)
            if domain not in _ATS_DOMAINS:
                sender_domain = domain

    received_at: datetime | None = None
    if date_raw:
        try:
            dt = parsedate_to_datetime(date_raw)
            received_at = dt.astimezone(UTC) if dt.tzinfo else dt.replace(tzinfo=UTC)
        except Exception:
            received_at = None

    urls = _URL_RE.findall(f"{subject or ''} {snippet}")

    recruiter_name: str | None = None
    recruiter_email: str | None = None
    if sender:
        disp_name, addr = parseaddr(sender)
        addr_clean = addr.strip().lower()
        local_part = addr_clean.split("@")[0] if "@" in addr_clean else ""
        if addr_clean and not any(local_part.startswith(p) for p in _NOREPLY_PREFIXES):
            recruiter_email = addr_clean
            recruiter_name = disp_name.strip().strip('"') or None

    return ParsedEmail(
        gmail_message_id=raw["id"],
        gmail_thread_id=raw.get("threadId"),
        sender=sender,
        sender_domain=sender_domain,
        subject=subject,
        snippet=snippet[:500],
        received_at=received_at,
        urls=urls,
        recruiter_name=recruiter_name,
        recruiter_email=recruiter_email,
    )
