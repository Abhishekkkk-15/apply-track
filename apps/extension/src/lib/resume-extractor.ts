import type { UserProfile } from "../types/ai";

export function extractProfileFromResumeText(rawText: string): UserProfile {
  const text = rawText.trim();
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  // 1. Email extraction
  const emailMatch = text.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/);
  const email = emailMatch ? emailMatch[0].trim() : "";

  // 2. Phone extraction (matches US/Intl formats like (415) 555-0192, +1-555-0192, 555-123-4567)
  const phoneMatch = text.match(/(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/);
  const phone = phoneMatch ? phoneMatch[0].trim() : "";

  // 3. LinkedIn URL
  const linkedinMatch = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_.-]+/i);
  let linkedinUrl = "";
  if (linkedinMatch) {
    linkedinUrl = linkedinMatch[0].trim();
    if (!linkedinUrl.startsWith("http")) {
      linkedinUrl = `https://${linkedinUrl}`;
    }
  }

  // 4. GitHub URL
  const githubMatch = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9_.-]+/i);
  let githubUrl = "";
  if (githubMatch) {
    githubMatch[0].trim();
    githubUrl = githubMatch[0].trim();
    if (!githubUrl.startsWith("http")) {
      githubUrl = `https://${githubUrl}`;
    }
  }

  // 5. Portfolio / personal website
  const textWithoutEmail = email ? text.replace(new RegExp(email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"), "") : text;
  const portfolioMatch = textWithoutEmail.match(
    /\b(?:https?:\/\/)?(?:www\.)?[a-zA-Z0-9_-]+\.(?:dev|me|io|page|app|fyi|site)(?:\/[^\s,]*)?\b/i
  );
  let portfolioUrl = "";
  if (portfolioMatch) {
    portfolioUrl = portfolioMatch[0].trim();
    if (!portfolioUrl.startsWith("http")) {
      portfolioUrl = `https://${portfolioUrl}`;
    }
  }

  // 6. Candidate Name
  let fullName = "";
  const headerDisqualifiers = /resume|curriculum|vitae|cv|page|profile|summary|contact|email|phone/i;
  for (let i = 0; i < Math.min(lines.length, 5); i++) {
    const line = lines[i];
    // Strip bullet points or strange leading symbols
    const candidate = line.replace(/^[•\-\*\|\s]+/, "").trim();
    if (
      candidate &&
      !headerDisqualifiers.test(candidate) &&
      !candidate.includes("@") &&
      !candidate.includes("http") &&
      candidate.split(/\s+/).length >= 2 &&
      candidate.split(/\s+/).length <= 4 &&
      candidate.length < 50
    ) {
      fullName = candidate;
      break;
    }
  }

  // 7. Location (look for City, ST or City, Country)
  let location = "";
  const locationMatch = text.match(
    /\b([A-Z][a-zA-Z\s.-]+,\s*(?:[A-Z]{2}|USA|United States|UK|Canada|Germany|India|France|Australia|Singapore))\b/
  );
  if (locationMatch) {
    location = locationMatch[1].trim();
  }

  // 8. Current Title
  let currentTitle = "";
  const titlePatterns = [
    /\b((?:Senior|Staff|Principal|Lead|Junior|Associate)?\s*(?:Software|Backend|Frontend|Full\s*Stack|Mobile|DevOps|Site\s*Reliability|Data|Machine\s*Learning|AI|Cloud|Platform|Systems)\s*(?:Engineer|Developer|Architect))\b/i,
    /\b((?:Product|Engineering|Technical|Project)\s*Manager)\b/i,
  ];

  for (const pattern of titlePatterns) {
    const match = text.match(pattern);
    if (match) {
      currentTitle = match[1].trim();
      break;
    }
  }

  // 9. Years of Experience
  let yearsOfExperience = "";
  const expMatch = text.match(/(\d+)\+?\s*years(?:\s*of)?\s*experience/i);
  if (expMatch) {
    yearsOfExperience = expMatch[1].trim();
  } else {
    // Look for date ranges e.g. 2018 - Present, 2016 - 2024
    const yearMatches = Array.from(text.matchAll(/\b(20\d\d|19\d\d)\b/g)).map((m) =>
      parseInt(m[1], 10)
    );
    if (yearMatches.length >= 2) {
      const earliest = Math.min(...yearMatches);
      const currentYear = new Date().getFullYear();
      const diff = currentYear - earliest;
      if (diff > 0 && diff <= 40) {
        yearsOfExperience = String(diff);
      }
    }
  }

  return {
    fullName,
    email,
    phone,
    location,
    linkedinUrl,
    githubUrl,
    portfolioUrl,
    currentTitle,
    yearsOfExperience,
    resumeText: text,
    customNotes: "",
  };
}
