export interface LLMConfig {
  endpoint: string;
  apiKey: string;
  selectedModel: string;
  availableModels: string[];
}

export interface UserProfile {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
  currentTitle: string;
  yearsOfExperience: string;
  resumeText: string;
  customNotes: string;
}

export interface AutofillFieldResult {
  selector: string;
  fieldName: string;
  fieldLabel: string;
  value: string;
  isAI: boolean;
  success: boolean;
  error?: string;
}

export interface AutofillSummary {
  totalScanned: number;
  deterministicFilled: number;
  aiFilled: number;
  skipped: number;
  details: AutofillFieldResult[];
}
