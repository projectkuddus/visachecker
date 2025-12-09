
export type Language = 'en' | 'bn';

export enum VisaType {
  TOURIST = 'Tourist/Visitor',
  STUDENT = 'Student',
  WORK = 'Work/Employment',
  BUSINESS = 'Business',
  MEDICAL = 'Medical'
}

export type PageType = 'landing' | 'app' | 'pricing' | 'about' | 'contact';

export interface DocumentRequirement {
  id: string;
  title: string;
  description: string;
  file_guidelines: string;
  is_mandatory: boolean;
}

export interface Source {
  title: string;
  uri: string;
}

export interface NewsItem {
  title: string;
  date: string;
  source: string;
  summary: string;
  url?: string;
}

export interface VisaRequirementsData {
  html_content: string;
  required_documents: DocumentRequirement[];
  sources?: Source[];
  lastChecked?: string; // ISO timestamp string
  official_form_url?: string;
  official_form_name?: string;
}

// New detailed structure for Section-by-Section Guidance
export interface AnalysisSection {
  category: string; // e.g. "Financial Capability", "Passport Validity"
  status: 'pass' | 'warning' | 'fail';
  observation: string; // What the AI found in the user's docs (e.g. "Bank balance is 50k")
  requirement: string; // What the official rule is (e.g. "Minimum 200k required")
  advice: string; // Specific action to fix this (e.g. "Add a sponsor letter")
}

export interface EligibilityResult {
  score: number;
  status: 'GREEN' | 'YELLOW' | 'RED';
  summary: string;
  detailed_analysis: AnalysisSection[]; // New detailed array replacing simple string arrays
}

export interface FileWithPreview {
  id: string; // Unique ID for the file instance
  file: File;
  previewUrl: string;
  base64?: string;
  expiryWarning?: string | null;
  isCheckingExpiry?: boolean;
  uploadProgress?: number;
  expiryCheckComplete?: boolean;
}

export const COUNTRIES = [
  "United States",
  "Canada",
  "United Kingdom",
  "Australia",
  "Germany",
  "Japan",
  "South Korea",
  "United Arab Emirates",
  "Saudi Arabia",
  "Malaysia",
  "Singapore",
  "Italy",
  "France",
  "Thailand",
  "Turkey"
];
