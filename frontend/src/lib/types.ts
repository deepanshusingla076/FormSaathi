/*
 * FormSaathi — Type Definitions
 * Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
 * All rights reserved.
 */

export type SessionUser = {
  id: number;
  username: string;
  email: string;
};

export type DocumentStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";

export type DocumentItem = {
  id: number;
  originalName: string;
  status: DocumentStatus;
  createdAt: string;
  pageCount?: number;
};

export type DocumentPage = {
  pageNumber: number;
  extractedText: string;
  extractionMethod: "TEXT" | "OCR";
  ocrConfidence: number | null;
};

export type DocumentDetail = DocumentItem & {
  pages: DocumentPage[];
};

export type ApplicationStatus =
  | "DRAFT"
  | "IN_PROGRESS"
  | "SUBMITTED"
  | "CLOSED";

export type ChecklistItem = {
  id: number;
  title: string;
  completed: boolean;
  createdAt: string;
};

export type ApplicationItem = {
  id: number;
  name: string;
  deadline: string | null;
  status: ApplicationStatus;
  createdAt: string;
  checklistCount?: number;
  checklistCompleted?: number;
};

export type ApplicationDetail = ApplicationItem & {
  checklist: ChecklistItem[];
};

export type ApiSuccess<T> = {
  success: true;
  data: T;
};

export type SourceRecord = {
  id: string;
  title: string;
  authority: string;
  document_url: string;
  source_page: string;
  language: string;
  suggested_folder: string;
  priority: string;
  use: string;
  status_note: string;
};

// ---- Eligibility Types ----

export type CasteCategory = "GENERAL" | "OBC" | "SC" | "ST" | "EWS";
export type InstitutionType = "GOVERNMENT" | "PRIVATE_AIDED" | "PRIVATE_UNAIDED";
export type Gender = "MALE" | "FEMALE" | "OTHER";

export type ApplicantProfile = {
  user_id: number;
  annual_income: number | null;
  caste_category: CasteCategory | null;
  disability_status: boolean;
  tenth_percentage: number | null;
  twelfth_percentage: number | null;
  graduation_cgpa: number | null;
  institution_type: InstitutionType | null;
  state_of_domicile: string | null;
  date_of_birth: string | null;
  course?: string | null;
  academic_year?: string | null;
  gender?: Gender | null;
};

export type RequirementType =
  | "income_limit"
  | "percentage_threshold"
  | "cgpa_threshold"
  | "caste_category"
  | "document_required"
  | "age_limit"
  | "deadline"
  | "domicile_requirement"
  | "poverty_line_status"
  | "occupation_requirement";

export type ReviewStatus = "CONFIRMED" | "NEEDS_REVIEW" | "REJECTED";

export type ExtractedRequirement = {
  id: number;
  document_id: number;
  documentName: string;
  page_number: number;
  requirement_type: RequirementType;
  description: string;
  operator: string | null;
  required_value: number | null;
  unit: string | null;
  source_text: string;
  nlp_confidence: number;
  review_status: ReviewStatus;
  created_at: string;
};

export type EligibilityStatus =
  | "LIKELY_ELIGIBLE"
  | "LIKELY_INELIGIBLE"
  | "NEEDS_REVIEW"
  | "INCOMPLETE_DATA";

export type RequirementResult = {
  requirement_type: string;
  status: "MEETS" | "FAILS" | "NEEDS_REVIEW" | "NOT_CHECKED";
  user_value: string | number | null;
  threshold: number | null;
  evidence_page: number | null;
  notes: string;
};

export type EligibilityEvaluation = {
  overall_status: EligibilityStatus;
  summary: { meets: number; fails: number; needs_review: number; total: number };
  requirement_results: RequirementResult[];
  disclaimer: string;
  message?: string;
};

// ---- Scholarship Recommendation Types ----

export type EvaluatedCriterion = {
  id: number;
  criterion_type: string;
  description: string;
  operator: string;
  threshold: number | null;
  required_text: string | null;
  is_mandatory: boolean;
  weight: number;
  status: "MEETS" | "FAILS" | "NEEDS_REVIEW" | "NOT_CHECKED";
  user_value: string | number | null;
  notes: string;
};

export type ScholarshipRecommendation = {
  id: number;
  code: string;
  name: string;
  authority: string;
  description: string;
  benefits: string;
  eligible_courses: string | null;
  target_categories: string | null;
  target_gender: string;
  target_state: string | null;
  min_percentage: number | null;
  max_income: number | null;
  deadline: string | null;
  days_remaining: number | null;
  official_portal_url: string;
  guidelines_url: string | null;
  match_score: number;
  overall_status: EligibilityStatus;
  reasons: string[];
  failed_conditions: string[];
  missing_info: string[];
  required_documents: string[];
  criteria: EvaluatedCriterion[];
};

export type RecommendationSummary = {
  total: number;
  likelyEligible: number;
  needsReview: number;
  likelyIneligible: number;
  incompleteData: number;
};
