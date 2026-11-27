export type SessionUser = {
  id: number;
  username: string;
  email: string;
};

export type DocumentStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";

export type DocumentItem = {
  id: number;
  originalName: string;
  documentType?: string | null;
  issueDate?: string | null;
  expiryDate?: string | null;
  verificationStatus?: "UNVERIFIED" | "REVIEWED" | "REJECTED";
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
  | "NOT_STARTED"
  | "DRAFT"
  | "IN_PROGRESS"
  | "DOCUMENTS_PENDING"
  | "READY_TO_APPLY"
  | "SUBMITTED"
  | "COMPLETED"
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
  notes?: string | null;
};

export type ApplicationGap = {
  id: number;
  title: string;
  requirement_type: string;
  status: "MISSING" | "AVAILABLE" | "EXPIRED" | "NEEDS_REVIEW" | "NOT_APPLICABLE";
  matchedDocumentName: string | null;
  source_page: number | null;
  source_text: string | null;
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

// ---- Government Notice Analysis Types ----

export type NoticeRequirementItem = {
  id: number;
  pageNumber: number;
  requirementType: string;
  description: string;
  operator: string | null;
  requiredValue: number | null;
  unit: string | null;
  sourceText: string;
  nlpConfidence: number;
  reviewStatus: ReviewStatus;
};

export type NoticeSnippet = {
  text: string;
  sourcePage: number;
};

export type NoticeAnalysisPayload = {
  document: {
    id: number;
    originalName: string;
    documentType: string | null;
    pageCount: number;
  };
  analysis: {
    purpose: {
      summary: string;
      sourcePage: number | null;
      available: boolean;
    };
    eligibilityCriteria: NoticeRequirementItem[];
    requiredDocuments: NoticeRequirementItem[];
    importantDates: NoticeRequirementItem[];
    feesAndBenefits: NoticeSnippet[];
    importantInstructions: NoticeSnippet[];
    qualityCheck: {
      hasWarnings: boolean;
      lowConfidencePages: Array<{ pageNumber: number; ocrConfidence: number }>;
      message: string;
    };
    disclaimer: string;
  };
};

export type ConsistencyIssue = {
  type: "EXPIRED_DOCUMENT" | "LOW_OCR_QUALITY" | "NAME_MISMATCH" | "DOB_MISMATCH";
  severity: "HIGH" | "MEDIUM";
  documentIds: number[];
  documentNames: string[];
  message: string;
};

export type ConsistencyCheckPayload = {
  consistent: boolean;
  checkedDocuments: number;
  issues: ConsistencyIssue[];
  extractedSummary: Array<{
    documentId: number;
    originalName: string;
    documentType: string | null;
    extractedName: string | null;
    extractedDob: string | null;
    expiryDate: string | null;
  }>;
  disclaimer: string;
};

export type NoticeComparisonPayload = {
  baseDocument: { id: number; originalName: string; documentType: string | null };
  comparedDocument: { id: number; originalName: string; documentType: string | null };
  summary: { added: number; removed: number; changed: number; unchanged: number };
  differences: {
    addedInSecondNotice: NoticeRequirementItem[];
    removedFromFirstNotice: NoticeRequirementItem[];
    modifiedThresholds: Array<{ base: NoticeRequirementItem; updated: NoticeRequirementItem }>;
    unchanged: NoticeRequirementItem[];
  };
};

export type TerminologyItem = {
  term: string;
  category: string;
  en: string;
  hi: string;
  tip: string;
};

export type DeadlineRiskItem = {
  applicationId: number;
  applicationName: string;
  deadline: string;
  daysRemaining: number;
  riskLevel: "PAST_DUE" | "CRITICAL" | "HIGH" | "MODERATE" | "LOW";
  status: ApplicationStatus;
  pendingTasks: number;
  totalTasks: number;
  message: string;
};

export type DocumentExplanation = {
  mode: "gemini" | "extractive_fallback";
  plain_summary: string;
  key_takeaways: string[];
  eligibility_overview: string[];
  required_documents_summary: string[];
  important_dates: string[];
  exceptions_and_warnings: string[];
  answer: string | null;
  ai_note: string;
  disclaimer: string;
};

export type NotificationItem = {
  id: number;
  applicationId: number | null;
  type: "DEADLINE_REMINDER" | "GAP_ALERT" | "SYSTEM";
  title: string;
  message: string;
  dueDate: string | null;
  isRead: boolean;
  createdAt: string;
};
