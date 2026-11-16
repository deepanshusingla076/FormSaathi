"""
FormSaathi AI Services — Eligibility Evaluation Router
Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
All rights reserved.

Rule-based eligibility evaluator. Does NOT use ML for decisions —
the logic is deterministic and auditable. Each result includes
the source page and threshold used.

Results are labelled LIKELY_ELIGIBLE or LIKELY_INELIGIBLE — they
are decision-support aids, NOT authoritative eligibility certificates.
"""
from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter(prefix="/eligibility", tags=["eligibility"])


class Requirement(BaseModel):
    requirement_type: str
    operator: str | None = None
    required_value: float | None = None
    unit: str | None = None
    source_page: int | None = None
    source_text: str = ""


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


class EvaluationRequest(BaseModel):
    requirements: list[Requirement]
    profile: ApplicantProfile


def _evaluate_requirement(req: Requirement, profile: ApplicantProfile) -> dict:
    """Evaluate a single requirement against the applicant profile."""
    rtype = req.requirement_type
    op = req.operator
    threshold = req.required_value
    result = {
        "requirement_type": rtype,
        "status": "NOT_CHECKED",
        "user_value": None,
        "threshold": threshold,
        "evidence_page": req.source_page,
        "notes": "No matching profile field for this requirement type.",
    }

    if rtype == "income_limit" and profile.annual_income is not None and threshold:
        user_val = profile.annual_income
        result["user_value"] = user_val
        if op in ("<=", "<"):
            result["status"] = "MEETS" if user_val <= threshold else "FAILS"
        elif op in (">=", ">"):
            result["status"] = "MEETS" if user_val >= threshold else "FAILS"
        result["notes"] = f"Income ₹{user_val:,.0f} vs threshold ₹{threshold:,.0f}"

    elif rtype == "percentage_threshold":
        user_val = profile.twelfth_percentage or profile.tenth_percentage
        if user_val is not None and threshold:
            result["user_value"] = user_val
            result["status"] = "MEETS" if user_val >= threshold else "FAILS"
            result["notes"] = f"Percentage {user_val}% vs required {threshold}%"

    elif rtype == "cgpa_threshold":
        if profile.graduation_cgpa is not None and threshold:
            result["user_value"] = profile.graduation_cgpa
            result["status"] = "MEETS" if profile.graduation_cgpa >= threshold else "FAILS"
            result["notes"] = f"CGPA {profile.graduation_cgpa} vs required {threshold}"

    elif rtype == "caste_category" and profile.caste_category:
        result["user_value"] = profile.caste_category
        result["status"] = "NEEDS_REVIEW"
        result["notes"] = (
            "Category eligibility requires manual verification "
            "against the official notice."
        )

    elif rtype == "document_required":
        result["status"] = "NEEDS_REVIEW"
        result["notes"] = "Document availability must be confirmed by the applicant."

    elif rtype == "age_limit" and profile.age is not None and threshold:
        result["user_value"] = profile.age
        if op in ("<=", "<"):
            result["status"] = "MEETS" if profile.age <= int(threshold) else "FAILS"
        elif op in (">=", ">"):
            result["status"] = "MEETS" if profile.age >= int(threshold) else "FAILS"
        result["notes"] = f"Age {profile.age} vs limit {int(threshold)} years"

    elif rtype == "domicile_requirement" and profile.state_of_domicile:
        result["user_value"] = profile.state_of_domicile
        result["status"] = "NEEDS_REVIEW"
        result["notes"] = "State domicile must be verified with domicile certificate."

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
