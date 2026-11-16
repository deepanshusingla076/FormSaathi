"""
FormSaathi AI Services — Eligibility Evaluation Tests
Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
"""
import pytest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

ELIGIBLE_PROFILE = {
    "annual_income": 450000,
    "caste_category": "SC",
    "twelfth_percentage": 72.0,
    "age": 22,
    "state_of_domicile": "Haryana",
}

INCOME_REQUIREMENT = {
    "requirement_type": "income_limit",
    "operator": "<=",
    "required_value": 800000,
    "unit": "INR/year",
    "source_page": 4,
    "source_text": "Annual family income must not exceed Rs. 8 lakh",
}

PERCENTAGE_REQUIREMENT = {
    "requirement_type": "percentage_threshold",
    "operator": ">=",
    "required_value": 60.0,
    "unit": "percentage",
    "source_page": 2,
    "source_text": "Minimum 60% marks in Class 12th",
}

AGE_REQUIREMENT = {
    "requirement_type": "age_limit",
    "operator": "<=",
    "required_value": 35.0,
    "unit": "years",
    "source_page": 3,
    "source_text": "below 35 years of age",
}


def test_evaluate_eligible():
    payload = {
        "requirements": [INCOME_REQUIREMENT, PERCENTAGE_REQUIREMENT, AGE_REQUIREMENT],
        "profile": ELIGIBLE_PROFILE,
    }
    response = client.post("/eligibility/evaluate", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["overall_status"] in ("LIKELY_ELIGIBLE", "NEEDS_REVIEW")
    assert data["summary"]["fails"] == 0
    assert "disclaimer" in data


def test_evaluate_ineligible_income():
    payload = {
        "requirements": [INCOME_REQUIREMENT],
        "profile": {"annual_income": 1200000, "age": 22},
    }
    response = client.post("/eligibility/evaluate", json=payload)
    data = response.json()
    assert data["overall_status"] == "LIKELY_INELIGIBLE"
    fails = [r for r in data["requirement_results"] if r["status"] == "FAILS"]
    assert len(fails) > 0


def test_evaluate_ineligible_age():
    payload = {
        "requirements": [AGE_REQUIREMENT],
        "profile": {"age": 40},
    }
    response = client.post("/eligibility/evaluate", json=payload)
    data = response.json()
    assert data["overall_status"] == "LIKELY_INELIGIBLE"


def test_evaluate_incomplete_data():
    payload = {
        "requirements": [INCOME_REQUIREMENT],
        "profile": {},
    }
    response = client.post("/eligibility/evaluate", json=payload)
    data = response.json()
    assert data["overall_status"] in ("INCOMPLETE_DATA", "NEEDS_REVIEW")


def test_evaluate_percentage_pass():
    payload = {
        "requirements": [PERCENTAGE_REQUIREMENT],
        "profile": {"twelfth_percentage": 75.0},
    }
    response = client.post("/eligibility/evaluate", json=payload)
    data = response.json()
    meets = [r for r in data["requirement_results"] if r["status"] == "MEETS"]
    assert len(meets) == 1


def test_evaluate_percentage_fail():
    payload = {
        "requirements": [PERCENTAGE_REQUIREMENT],
        "profile": {"twelfth_percentage": 45.0},
    }
    response = client.post("/eligibility/evaluate", json=payload)
    data = response.json()
    assert data["overall_status"] == "LIKELY_INELIGIBLE"


def test_disclaimer_always_present():
    payload = {
        "requirements": [INCOME_REQUIREMENT],
        "profile": ELIGIBLE_PROFILE,
    }
    response = client.post("/eligibility/evaluate", json=payload)
    data = response.json()
    assert "disclaimer" in data
    assert "NOT" in data["disclaimer"] or "not" in data["disclaimer"]


def test_summary_counts():
    payload = {
        "requirements": [INCOME_REQUIREMENT, PERCENTAGE_REQUIREMENT],
        "profile": ELIGIBLE_PROFILE,
    }
    response = client.post("/eligibility/evaluate", json=payload)
    data = response.json()
    assert "summary" in data
    assert data["summary"]["total"] == 2


def test_evaluate_scholarship_eligible():
    scholarship = {
        "code": "FS-CSSS-2026",
        "name": "Central Sector Scheme",
        "authority": "MoE",
    }
    criteria = [
        {
            "requirement_type": "income_limit",
            "operator": "<=",
            "required_value": 450000,
            "is_mandatory": True,
            "weight": 40,
        },
        {
            "requirement_type": "percentage_threshold",
            "operator": ">=",
            "required_value": 80,
            "is_mandatory": True,
            "weight": 40,
        },
        {
            "requirement_type": "document_required",
            "required_text": "Income Certificate",
            "is_mandatory": True,
            "weight": 20,
        },
    ]
    profile = {
        "annual_income": 300000,
        "twelfth_percentage": 85.0,
        "state_of_domicile": "Haryana",
    }
    response = client.post(
        "/eligibility/evaluate-scholarship",
        json={"scholarship": scholarship, "criteria": criteria, "profile": profile},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["match_score"] >= 80
    assert data["overall_status"] in ("LIKELY_ELIGIBLE", "NEEDS_REVIEW")
    assert len(data["reasons"]) >= 2
    assert len(data["failed_conditions"]) == 0
    assert "Income Certificate" in data["required_documents"]


def test_evaluate_scholarship_ineligible_income():
    scholarship = {"code": "FS-SC-POSTMATRIC", "name": "Post-Matric SC"}
    criteria = [
        {
            "requirement_type": "income_limit",
            "operator": "<=",
            "required_value": 250000,
            "is_mandatory": True,
            "weight": 50,
        },
        {
            "requirement_type": "caste_category",
            "required_text": "SC",
            "is_mandatory": True,
            "weight": 50,
        },
    ]
    # Income exceeds 2.5 Lakhs
    profile = {
        "annual_income": 600000,
        "caste_category": "SC",
    }
    response = client.post(
        "/eligibility/evaluate-scholarship",
        json={"scholarship": scholarship, "criteria": criteria, "profile": profile},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["overall_status"] == "LIKELY_INELIGIBLE"
    assert data["match_score"] <= 30
    assert any("Income" in f for f in data["failed_conditions"])


def test_evaluate_scholarship_gender_and_disability():
    scholarship = {"code": "FS-PRAGATI-2026", "name": "AICTE Pragati"}
    criteria = [
        {
            "requirement_type": "gender_requirement",
            "required_text": "FEMALE",
            "is_mandatory": True,
            "weight": 50,
        },
        {
            "requirement_type": "income_limit",
            "operator": "<=",
            "required_value": 800000,
            "is_mandatory": True,
            "weight": 50,
        },
    ]
    # Male applicant should fail gender condition
    profile = {
        "annual_income": 200000,
        "gender": "MALE",
    }
    response = client.post(
        "/eligibility/evaluate-scholarship",
        json={"scholarship": scholarship, "criteria": criteria, "profile": profile},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["overall_status"] == "LIKELY_INELIGIBLE"
    assert any("restricted to FEMALE" in f for f in data["failed_conditions"])

