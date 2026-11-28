import re
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

_TRACKING_PARAMS = frozenset(
    {
        "fbclid",
        "gclid",
        "dclid",
        "msclkid",
        "mc_cid",
        "mc_eid",
        "trk",
        "trkinfo",
        "ref",
        "referrer",
        "source",
    }
)

_LEGAL_SUFFIXES = re.compile(
    r"\b(pvt\.?\s*ltd\.?|private\s+limited|limited|ltd\.?|inc\.?|llc|corp\.?|corporation|gmbh|plc|co\.?)\b",
    re.IGNORECASE,
)


def normalize_url(url: str | None) -> str | None:
    """Normalize job URLs by stripping tracking params, fragments, and trailing slashes."""
    if not url:
        return None
    raw = url.strip()
    if not raw:
        return None

    parsed = urlparse(raw)
    if not parsed.scheme or not parsed.netloc:
        return raw

    scheme = parsed.scheme.lower()
    netloc = parsed.netloc.lower()
    path = parsed.path.rstrip("/") or "/"

    kept_params = [
        (k, v)
        for k, v in parse_qsl(parsed.query, keep_blank_values=False)
        if not k.lower().startswith("utm_") and k.lower() not in _TRACKING_PARAMS
    ]
    kept_params.sort(key=lambda item: item[0].lower())
    query = urlencode(kept_params)

    return urlunparse((scheme, netloc, path, "", query, ""))


def extract_domain(url: str | None) -> str | None:
    """Extract lowercase domain without www. prefix from a URL."""
    if not url:
        return None
    parsed = urlparse(url.strip())
    host = parsed.netloc.lower().split(":")[0]
    if not host:
        return None
    return host.removeprefix("www.")


def normalize_company_name(name: str) -> str:
    """Normalize company name for matching while preserving original display name separately."""
    cleaned = _LEGAL_SUFFIXES.sub("", name.lower())
    cleaned = re.sub(r"[^\w\s]", " ", cleaned)
    return re.sub(r"\s+", " ", cleaned).strip()


def normalize_job_title(title: str) -> str:
    """Normalize job title for case-insensitive matching."""
    return re.sub(r"\s+", " ", title.strip().lower())
