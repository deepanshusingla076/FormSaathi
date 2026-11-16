"""
FormSaathi AI Services — Eligibility Evaluation Router
Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
All rights reserved.

Rule-based eligibility evaluator. Does NOT use ML for decisions —
the logic is deterministic and auditable. Each result includes
the source page and threshold used.

Results are labelled LIKELY_ELIGIBLE, NEEDS_REVIEW, LIKELY_INELIGIBLE,
or INCOMPLETE_DATA — they are decision-support aids, NOT authoritative
eligibility certificates.
"""
from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter(prefix="/eligibility", tags=["eligibility"])


class Requirement(BaseModel):
    requirement_type: str
    operator: str | None = None
    required_value: float | None = None
    required_text: str | None = None
    unit: str | None = None
    source_page: int | None = None
    source_text: str = ""
    is_mandatory: bool = True
    weight: int = 20


class ApplicantProfile(BaseModel):
    annual_income: float | None = None
    caste_category: str | None = None
    disability_status: bool = False
    tenth_percentage: float | None = None
    twelfth_percentage: float | None = None
    graduation_cgpa: float | None = None
    age: int | None = None
    state_of_domicile: str | None = None
    occupation: str | None = None
    has_ration_card: bool = False
    has_bpl_card: bool = False
    course: str | None = None
    academic_year: str | None = None
    gender: str | None = None


class EvaluationRequest(BaseModel):
    requirements: list[Requirement]
    profile: ApplicantProfile


class ScholarshipData(BaseModel):
    id: int | None = None
    code: str
    name: str
    authority: str | None = None
    deadline: str | None = None
    official_portal_url: str | None = None
    benefits: str | None = None


class ScholarshipEvaluationRequest(BaseModel):
    scholarship: ScholarshipData
    criteria: list[Requirement]
    profile: ApplicantProfile


def _evaluate_requirement(req: Requirement, profile: ApplicantProfile) -> dict:
    """Evaluate a single requirement against the applicant profile."""
    rtype = req.requirement_type
    op = req.operator or "="
    threshold = req.required_value
    req_text = (req.required_text or "").strip()

    result = {
        "requirement_type": rtype,
        "status": "NOT_CHECKED",
        "user_value": None,
        "threshold": threshold,
        "required_text": req_text or None,
        "evidence_page": req.source_page,
        "is_mandatory": req.is_mandatory,
        "weight": req.weight,
        "notes": "No matching profile field for this requirement type.",
    }

    if rtype == "income_limit":
        if profile.annual_income is None:
            result["status"] = "NOT_CHECKED"
            result["notes"] = "Annual family income not provided in profile."
        elif threshold is not None:
            user_val = profile.annual_income
            result["user_value"] = user_val
            if op in ("<=", "<"):
                result["status"] = "MEETS" if user_val <= threshold else "FAILS"
            elif op in (">=", ">"):
                result["status"] = "MEETS" if user_val >= threshold else "FAILS"
            result["notes"] = f"Income ₹{user_val:,.0f} vs threshold ₹{threshold:,.0f}"

    elif rtype == "percentage_threshold":
        user_val = profile.twelfth_percentage or profile.tenth_percentage
        if user_val is None:
            result["status"] = "NOT_CHECKED"
            result["notes"] = "Academic marks not provided in profile."
        elif threshold is not None:
            result["user_value"] = user_val
            result["status"] = "MEETS" if user_val >= threshold else "FAILS"
            result["notes"] = f"Percentage {user_val}% vs required {threshold}%"

    elif rtype == "cgpa_threshold":
        if profile.graduation_cgpa is None:
            result["status"] = "NOT_CHECKED"
            result["notes"] = "Graduation CGPA not provided in profile."
        elif threshold is not None:
            result["user_value"] = profile.graduation_cgpa
            result["status"] = "MEETS" if profile.graduation_cgpa >= threshold else "FAILS"
            result["notes"] = f"CGPA {profile.graduation_cgpa} vs required {threshold}"

    elif rtype == "caste_category":
        if not profile.caste_category:
            result["status"] = "NOT_CHECKED"
            result["notes"] = "Social category not provided in profile."
        else:
            result["user_value"] = profile.caste_category
            if req_text:
                allowed = [c.strip().upper() for c in req_text.split(",") if c.strip()]
                if profile.caste_category.upper() in allowed:
                    result["status"] = "MEETS"
                    result["notes"] = f"Category '{profile.caste_category}' matches required ({req_text})"
                else:
                    result["status"] = "FAILS"
                    result["notes"] = f"Category '{profile.caste_category}' does not match required ({req_text})"
            else:
                result["status"] = "NEEDS_REVIEW"
                result["notes"] = "Category eligibility requires manual verification against official notice."

    elif rtype == "domicile_requirement":
        if not profile.state_of_domicile:
            result["status"] = "NOT_CHECKED"
            result["notes"] = "State of domicile not provided in profile."
        else:
            result["user_value"] = profile.state_of_domicile
            if req_text:
                if (
                    req_text.lower() in profile.state_of_domicile.lower()
                    or profile.state_of_domicile.lower() in req_text.lower()
                ):
                    result["status"] = "MEETS"
                    result["notes"] = f"Domicile '{profile.state_of_domicile}' matches scheme state '{req_text}'"
                else:
                    result["status"] = "FAILS"
                    result["notes"] = f"Domicile '{profile.state_of_domicile}' does not match scheme state '{req_text}'"
            else:
                result["status"] = "NEEDS_REVIEW"
                result["notes"] = "State domicile must be verified with domicile certificate."

    elif rtype == "gender_requirement":
        if not profile.gender:
            result["status"] = "NOT_CHECKED"
            result["notes"] = "Gender not provided in profile."
        else:
            result["user_value"] = profile.gender
            target = req_text.upper() if req_text else "ALL"
            if target in ("ALL", "ANY") or profile.gender.upper() == target:
                result["status"] = "MEETS"
                result["notes"] = f"Gender '{profile.gender}' meets eligibility ({target})"
            else:
                result["status"] = "FAILS"
                result["notes"] = f"Scheme is restricted to {target} applicants only"

    elif rtype == "disability_requirement":
        if profile.disability_status is None:
            result["status"] = "NOT_CHECKED"
            result["notes"] = "Disability status not provided in profile."
        else:
            result["user_value"] = "Yes" if profile.disability_status else "No"
            if profile.disability_status:
                result["status"] = "MEETS"
                result["notes"] = "Benchmark disability requirement satisfied (40%+ certificate required)"
            else:
                result["status"] = "FAILS"
                result["notes"] = "Scheme exclusively requires benchmark disability status"

    elif rtype == "course_requirement":
        if not profile.course:
            result["status"] = "NOT_CHECKED"
            result["notes"] = "Enrolled course not provided in profile. Verify enrollment eligibility."
        else:
            result["user_value"] = profile.course
            if req_text:
                if (
                    req_text.lower() in profile.course.lower()
                    or profile.course.lower() in req_text.lower()
                ):
                    result["status"] = "MEETS"
                    result["notes"] = f"Course '{profile.course}' matches required discipline '{req_text}'"
                else:
                    result["status"] = "NEEDS_REVIEW"
                    result["notes"] = f"Course '{profile.course}' requires manual check against '{req_text}' stream"
            else:
                result["status"] = "NEEDS_REVIEW"
                result["notes"] = "Course eligibility requires verification against institution notification."

    elif rtype == "age_limit":
        if profile.age is None:
            result["status"] = "NOT_CHECKED"
            result["notes"] = "Date of birth / age not provided in profile."
        elif threshold is not None:
            result["user_value"] = profile.age
            if op in ("<=", "<"):
                result["status"] = "MEETS" if profile.age <= int(threshold) else "FAILS"
            elif op in (">=", ">"):
                result["status"] = "MEETS" if profile.age >= int(threshold) else "FAILS"
            result["notes"] = f"Age {profile.age} vs limit {int(threshold)} years"

    elif rtype == "document_required":
        result["status"] = "NEEDS_REVIEW"
        doc_name = req_text or req.source_text or "Required official document"
        result["notes"] = f"Document required: {doc_name} (must be uploaded during application)"

    elif rtype == "poverty_line_status":
        if profile.has_bpl_card:
            result["user_value"] = "BPL card holder"
            result["status"] = "NEEDS_REVIEW"
            result["notes"] = "BPL status reported; needs official BPL card verification."
        else:
            result["notes"] = "BPL/APL status not provided in profile."

    elif rtype == "occupation_requirement" and profile.occupation:
        result["user_value"] = profile.occupation
        result["status"] = "NEEDS_REVIEW"
        result["notes"] = "Occupation eligibility requires manual verification."

    elif rtype == "deadline":
        result["status"] = "NEEDS_REVIEW"
        result["notes"] = "Check that the deadline has not passed on the official portal."

    return result


@router.post("/evaluate")
def evaluate_eligibility(payload: EvaluationRequest) -> dict:
    """
    Evaluate an applicant profile against extracted requirements.
    Returns LIKELY_ELIGIBLE, LIKELY_INELIGIBLE, NEEDS_REVIEW, or
    INCOMPLETE_DATA.
    """
    results = [
        _evaluate_requirement(req, payload.profile) for req in payload.requirements
    ]

    meets = sum(1 for r in results if r["status"] == "MEETS")
    fails = sum(1 for r in results if r["status"] == "FAILS")
    needs_review = sum(
        1 for r in results if r["status"] in ("NEEDS_REVIEW", "NOT_CHECKED")
    )

    if not results or all(r["status"] == "NOT_CHECKED" for r in results):
        overall = "INCOMPLETE_DATA"
    elif fails > 0:
        overall = "LIKELY_INELIGIBLE"
    elif needs_review > 0:
        overall = "NEEDS_REVIEW"
    else:
        overall = "LIKELY_ELIGIBLE"

    return {
        "overall_status": overall,
        "summary": {
            "meets": meets,
            "fails": fails,
            "needs_review": needs_review,
            "total": len(results),
        },
        "requirement_results": results,
        "disclaimer": (
            "This is an automated eligibility check for reference only. "
            "It is NOT an official eligibility determination. Always verify "
            "on the official portal before submitting your application."
        ),
    }


@router.post("/evaluate-scholarship")
def evaluate_scholarship(payload: ScholarshipEvaluationRequest) -> dict:
    """
    Evaluate a scholarship's criteria against an applicant profile and calculate
    a transparent match score (0-100), eligibility status, positive match reasons,
    failed mandatory conditions, and missing information.
    """
    evaluated = [
        _evaluate_requirement(req, payload.profile) for req in payload.criteria
    ]

    reasons: list[str] = []
    failed_conditions: list[str] = []
    missing_info: list[str] = []
    required_docs: list[str] = []

    total_weight = sum(req.weight for req in payload.criteria) or (len(payload.criteria) * 20) or 100
    earned_weight = 0.0
    has_mandatory_fail = False

    for req, res in zip(payload.criteria, evaluated):
        weight = req.weight or 20
        status = res["status"]

        if req.requirement_type == "document_required":
            doc_title = req.required_text or req.source_text or "Mandatory certificate"
            if doc_title not in required_docs:
                required_docs.append(doc_title)

        if status == "MEETS":
            earned_weight += weight * 1.0
            reasons.append(res["notes"])
        elif status == "NEEDS_REVIEW":
            earned_weight += weight * 0.5
            if req.requirement_type != "document_required":
                missing_info.append(res["notes"])
        elif status == "NOT_CHECKED":
            earned_weight += weight * 0.15
            missing_info.append(res["notes"])
        elif status == "FAILS":
            if req.is_mandatory:
                has_mandatory_fail = True
            failed_conditions.append(res["notes"])

    non_doc_criteria = [req for req in payload.criteria if req.requirement_type != "document_required"]
    all_non_docs_not_checked = len(non_doc_criteria) > 0 and all(
        res["status"] == "NOT_CHECKED" for req, res in zip(payload.criteria, evaluated) if req.requirement_type != "document_required"
    )

    if has_mandatory_fail:
        match_score = min(25, round((earned_weight / total_weight) * 30))
        overall = "LIKELY_INELIGIBLE"
    elif not evaluated or all(r["status"] == "NOT_CHECKED" for r in evaluated) or all_non_docs_not_checked:
        match_score = 20
        overall = "INCOMPLETE_DATA"
    elif any(r["status"] in ("NEEDS_REVIEW", "NOT_CHECKED") for r in evaluated):
        raw_score = round((earned_weight / total_weight) * 100)
        match_score = max(35, min(88, raw_score))
        overall = "NEEDS_REVIEW"
    else:
        match_score = min(100, max(85, round((earned_weight / total_weight) * 100)))
        overall = "LIKELY_ELIGIBLE"

    return {
        "scholarship_id": payload.scholarship.id,
        "scholarship_code": payload.scholarship.code,
        "scholarship_name": payload.scholarship.name,
        "match_score": match_score,
        "overall_status": overall,
        "reasons": reasons,
        "failed_conditions": failed_conditions,
        "missing_info": missing_info,
        "required_documents": required_docs,
        "criteria_results": evaluated,
        "disclaimer": (
            "Match scores and eligibility determinations are automated advisory aids "
            "based on entered profile data and official scheme guidelines. They do NOT "
            "guarantee scholarship sanction or government approval. Always review the "
            "official portal and upload verified documents before applying."
        ),
    }
