export type FaqCategory =
  | 'College Information'
  | 'Admissions'
  | 'Courses & Departments'
  | 'Facilities & Campus'
  | 'Placements'
  | 'VTU Academics'
  | 'Examinations & Results';

export type AdminRole = 'super_admin' | 'college_admin';

export interface CollegeRecord {
  id: number;
  collegeCode: string;
  name: string;
  district: string;
  location: string;
  address: string;
  contactNumber: string;
  email: string;
  website: string;
  category: string;
  establishmentYear: string;
  updatedAt: string;
}

export interface CollegeAdminAccount {
  id: number;
  username: string;
  role: AdminRole;
  collegeId: number | null;
  collegeName?: string | null;
  email: string;
  createdAt: string;
}

export interface StudentProfile {
  id: number;
  name: string;
  usn: string;
  email: string;
  selectedCollegeId: number | null;
  selectedCollegeName?: string | null;
  createdAt: string;
}

export interface DepartmentRecord {
  id: number;
  collegeId: number;
  code: string;
  name: string;
  description: string;
  updatedAt: string;
}

export interface CourseRecord {
  id: number;
  collegeId: number;
  courseName: string;
  branch: string;
  degreeType: string;
  duration: string;
  intake: string;
  schemeSyllabus: string;
  updatedAt: string;
}

export interface FacultyRecord {
  id: number;
  collegeId: number;
  departmentName: string;
  name: string;
  designation: string;
  qualification: string;
  email: string;
  updatedAt: string;
}

export interface AdmissionRecord {
  id: number;
  collegeId: number;
  procedureDetails: string;
  eligibilityCriteria: string;
  requiredDocuments: string;
  admissionCategories: string;
  academicCalendar: string;
  updatedAt: string;
}

export interface FeeStructureRecord {
  id: number;
  collegeId: number;
  quotaCategory: string;
  courseOrProgram: string;
  annualFee: string;
  notes: string;
  updatedAt: string;
}

export interface FacilityRecord {
  id: number;
  collegeId: number;
  facilityType: string;
  title: string;
  details: string;
  updatedAt: string;
}

export interface PlacementRecord {
  id: number;
  collegeId: number;
  placementSummary: string;
  visitingCompanies: string;
  trainingActivities: string;
  internshipOpportunities: string;
  updatedAt: string;
}

export interface VtuAcademicRecord {
  id: number;
  topic: string;
  schemeName: string;
  details: string;
  circularReference: string;
  keywords: string;
  updatedAt: string;
}

export interface FaqItem {
  id: number;
  collegeId: number | null;
  collegeName?: string | null;
  category: FaqCategory;
  question: string;
  keywords: string;
  answer: string;
  updatedAt: string;
}

export interface ChatHistoryRecord {
  id: number;
  studentId: number | null;
  studentName?: string;
  studentUsn?: string;
  collegeId: number | null;
  collegeName?: string | null;
  question: string;
  answer: string;
  matchedSource: string | null;
  similarityScore: number;
  isFallback: boolean;
  createdAt: string;
}

export interface CollegeUpdateHistoryRecord {
  id: number;
  collegeId: number | null;
  collegeName?: string | null;
  adminUsername: string;
  adminRole: AdminRole;
  tableName: string;
  action: string;
  summary: string;
  updatedAt: string;
}

export interface CollegeFullProfile {
  college: CollegeRecord;
  departments: DepartmentRecord[];
  courses: CourseRecord[];
  faculty: FacultyRecord[];
  admissions: AdmissionRecord[];
  fees: FeeStructureRecord[];
  facilities: FacilityRecord[];
  placements: PlacementRecord[];
  faqs: FaqItem[];
}

export interface ChatResponsePayload {
  answer: string;
  collegeId: number | null;
  collegeName: string | null;
  matchedQuestion: string | null;
  matchedSource: string | null;
  category: string | null;
  similarity: number;
  isFallback: boolean;
  lastUpdated: string | null;
  preprocessedTokens: string[];
  suggestions: Array<{ id: number; question: string; category: string }>;
}

export interface SourceFileEntry {
  path: string;
  language: string;
  description: string;
  content: string;
}
