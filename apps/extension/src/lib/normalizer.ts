export function cleanText(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.replace(/\s+/g, " ").trim();
  return trimmed.length > 0 ? trimmed : null;
}

function matchesDomain(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

export function detectSourcePlatform(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();

    if (matchesDomain(host, "greenhouse.io")) return "greenhouse";
    if (matchesDomain(host, "lever.co")) return "lever";
    if (matchesDomain(host, "myworkdayjobs.com")) return "workday";
    if (matchesDomain(host, "linkedin.com")) return "linkedin";
    if (matchesDomain(host, "indeed.com")) return "indeed";
    if (matchesDomain(host, "wellfound.com")) return "wellfound";
    if (matchesDomain(host, "naukri.com")) return "naukri";
    if (
      matchesDomain(host, "workatastartup.com") ||
      (matchesDomain(host, "ycombinator.com") && path.startsWith("/jobs"))
    ) {
      return "ycombinator";
    }
    if (matchesDomain(host, "ashbyhq.com")) return "ashby";
    if (matchesDomain(host, "smartrecruiters.com")) return "smartrecruiters";
    if (host === "ats.rippling.com") return "rippling";
    if (matchesDomain(host, "bamboohr.com")) return "bamboohr";
    if (matchesDomain(host, "icims.com")) return "icims";
    return null;
  } catch {
    return null;
  }
}
