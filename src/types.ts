export type FaqCategory =
  | 'College Information'
  | 'Admissions'
  | 'Courses & Departments'
  | 'Facilities & Campus'
  | 'VTU Academics'
  | 'Examinations & Results';

export interface FaqItem {
  id: number;
  category: FaqCategory;
  question: string;
  keywords: string;
  answer: string;
  updatedAt: string;
}

export interface CollegeConfig {
  collegeName: string;
  shortName: string;
  location: string;
  collegeCode: string;
  vtuAffiliation: string;
  timings: string;
  contactPhone: string;
  contactEmail: string;
  websiteUrl: string;
  vtuScheme: string;
  vtuCircularNote: string;
  similarityThreshold: number;
}

export interface ChatResponsePayload {
  answer: string;
  matchedQuestion: string | null;
  category: FaqCategory | null;
  similarity: number;
  isFallback: boolean;
  preprocessedTokens: string[];
  suggestions: Array<{ id: number; question: string; category: FaqCategory }>;
}

export interface SourceFileEntry {
  path: string;
  language: string;
  description: string;
  content: string;
}
