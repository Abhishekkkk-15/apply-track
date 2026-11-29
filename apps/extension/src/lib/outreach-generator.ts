import type { LLMConfig, UserProfile } from "../types/ai";
import { cleanAnswer, normalizeBaseUrl } from "./openai";

export interface OutreachOptions {
  llmConfig: LLMConfig;
  userProfile: UserProfile;
  companyName?: string | null;
  jobTitle?: string | null;
  recruiterName?: string | null;
  jobDescription?: string | null;
}

export interface OutreachDrafts {
  linkedinNote: string;
  inMailSubject: string;
  inMailBody: string;
  followUpEmail: string;
}

export function truncateLinkedInNote(text: string, maxLen: number = 300): string {
  const cleaned = text.trim();
  if (cleaned.length <= maxLen) return cleaned;

  // Trim to maxLen and look for last word boundary
  const sliced = cleaned.slice(0, maxLen - 3);
  const lastSpace = sliced.lastIndexOf(" ");
  if (lastSpace > 150) {
    return `${sliced.slice(0, lastSpace).trim()}...`;
  }
  return `${sliced.trim()}...`;
}

export async function generateOutreachDrafts(options: OutreachOptions): Promise<OutreachDrafts> {
  const company = options.companyName?.trim() || "your team";
  const role = options.jobTitle?.trim() || "Software Engineer";
  const recruiter = options.recruiterName?.trim() || "there";
  const candidateName = options.userProfile.fullName || "Candidate";
  const title = options.userProfile.currentTitle || "Engineer";

  // Fallback high-converting templates
  const fallbackLinkedIn = truncateLinkedInNote(
    `Hi ${recruiter}, I noticed the ${role} opening at ${company} and was really excited by what you are building. With my background as a ${title}, I'd love to connect and follow your work!`
  );

  const fallbackInMailSubject = `${role} role at ${company} — ${candidateName}`;
  const fallbackInMailBody = [
    `Hi ${recruiter},`,
    "",
    `I recently came across the ${role} opening at ${company} and wanted to reach out directly. I've spent the past several years working as a ${title}, focusing on building reliable distributed systems and high-impact products.`,
    "",
    `Given ${company}'s current trajectory, I'm very eager to contribute my background to your engineering challenges. I've submitted my application, and would love to chat briefly if you're open to connecting!`,
    "",
    `Best regards,`,
    candidateName,
    options.userProfile.phone || "",
    options.userProfile.linkedinUrl || "",
  ]
    .filter(Boolean)
    .join("\n");

  const fallbackFollowUp = [
    `Hi ${recruiter},`,
    "",
    `Following up on my application for the ${role} role at ${company}. I wanted to reiterate my strong enthusiasm for the role and confirm that you have all the necessary information.`,
    "",
    `Looking forward to hearing about next steps!`,
    "",
    `Best,`,
    candidateName,
  ].join("\n");

  const defaults: OutreachDrafts = {
    linkedinNote: fallbackLinkedIn,
    inMailSubject: fallbackInMailSubject,
    inMailBody: fallbackInMailBody,
    followUpEmail: fallbackFollowUp,
  };

  if (!options.llmConfig.endpoint || !options.llmConfig.selectedModel) {
    return defaults;
  }

  const base = normalizeBaseUrl(options.llmConfig.endpoint);
  const url = base.endsWith("/chat/completions") ? base : `${base}/chat/completions`;

  const systemPrompt = `You are an elite career strategist helping a candidate write personalized recruiter outreach messages.
Return a valid JSON object strictly matching this schema:
{
  "linkedinNote": "<Connection request note, MUST BE STRICTLY UNDER 280 CHARACTERS including spaces, engaging and genuine>",
  "inMailSubject": "<Compelling 5-8 word subject line>",
  "inMailBody": "<Personalized 3-paragraph outreach note to the recruiter or hiring manager>",
  "followUpEmail": "<Concise 2-paragraph follow-up message after application submission>"
}
No other text or markdown fences outside the JSON.`;

  const userPrompt = `Target Company: ${company}
Target Role: ${role}
Recruiter / Contact Name: ${recruiter}
Job Context: ${options.jobDescription ? options.jobDescription.slice(0, 1500) : "Not provided"}

Candidate Details:
Name: ${candidateName}
Current Title: ${title}
Years Experience: ${options.userProfile.yearsOfExperience || "Experienced"}
Resume Summary: ${options.userProfile.resumeText.slice(0, 1000)}
Custom Motivation: ${options.userProfile.customNotes || "Excited about company impact"}

Write tailored, human, authentic outreach drafts:`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (options.llmConfig.apiKey.trim()) {
    headers.Authorization = `Bearer ${options.llmConfig.apiKey.trim()}`;
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: options.llmConfig.selectedModel,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.7,
      }),
    });

    if (!res.ok) return defaults;

    const data = (await res.json()) as any;
    const content = data?.choices?.[0]?.message?.content;
    if (!content) return defaults;

    const cleaned = cleanAnswer(content);
    const parsed = JSON.parse(cleaned);

    return {
      linkedinNote: truncateLinkedInNote(parsed.linkedinNote || defaults.linkedinNote, 300),
      inMailSubject: parsed.inMailSubject?.trim() || defaults.inMailSubject,
      inMailBody: parsed.inMailBody?.trim() || defaults.inMailBody,
      followUpEmail: parsed.followUpEmail?.trim() || defaults.followUpEmail,
    };
  } catch {
    return defaults;
  }
}
