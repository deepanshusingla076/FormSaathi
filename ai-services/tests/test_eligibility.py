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
