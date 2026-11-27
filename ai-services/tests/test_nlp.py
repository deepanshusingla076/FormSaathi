"""
FormSaathi AI Services — NLP Requirement Extraction Tests
"""
import pytest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

SAMPLE_SCHOLARSHIP_TEXT = """
The scholarship is open to students belonging to SC/ST/OBC categories.
Annual family income should not exceed Rs. 8 lakh from all sources.
Minimum 60% marks in Class 12th or equivalent examination.
Students must be below 30 years of age as on 1st April of the year.
Required documents: Aadhaar, income certificate, caste certificate, marksheet.
Last date for application: 30/09/2026.
The applicant must be a permanent resident of Haryana.
"""

SAMPLE_GOVT_SCHEME_TEXT = """
Pradhan Mantri Awas Yojana is available for BPL card holders.
Annual family income must not exceed Rs. 3 lakh.
Applicant should be an unemployed youth below 35 years.
Required documents: Aadhaar Card, ration card, bank passbook, voter ID.
Applicant must be a permanent resident of India.
Self-employed artisans and construction workers are also eligible.
"""


def test_extract_requirements_income():
    response = client.post(
        "/nlp/extract-requirements",
        json={"text": SAMPLE_SCHOLARSHIP_TEXT, "source_page": 2},
    )
    assert response.status_code == 200
    data = response.json()
    types = [r["requirement_type"] for r in data["requirements"]]
    assert "income_limit" in types


def test_extract_requirements_percentage():
    response = client.post(
        "/nlp/extract-requirements",
        json={"text": SAMPLE_SCHOLARSHIP_TEXT, "source_page": 2},
    )
    data = response.json()
    types = [r["requirement_type"] for r in data["requirements"]]
    assert "percentage_threshold" in types


def test_extract_requirements_caste():
    response = client.post(
        "/nlp/extract-requirements",
        json={"text": SAMPLE_SCHOLARSHIP_TEXT, "source_page": 1},
    )
    data = response.json()
    types = [r["requirement_type"] for r in data["requirements"]]
    assert "caste_category" in types


def test_extract_requirements_documents():
    response = client.post(
        "/nlp/extract-requirements",
        json={"text": SAMPLE_SCHOLARSHIP_TEXT, "source_page": 3},
    )
    data = response.json()
    types = [r["requirement_type"] for r in data["requirements"]]
    assert "document_required" in types


def test_extract_requirements_domicile():
    response = client.post(
        "/nlp/extract-requirements",
        json={"text": SAMPLE_SCHOLARSHIP_TEXT, "source_page": 1},
    )
    data = response.json()
    types = [r["requirement_type"] for r in data["requirements"]]
    assert "domicile_requirement" in types


def test_extract_requirements_deadline():
    response = client.post(
        "/nlp/extract-requirements",
        json={"text": SAMPLE_SCHOLARSHIP_TEXT, "source_page": 1},
    )
    data = response.json()
    types = [r["requirement_type"] for r in data["requirements"]]
    assert "deadline" in types


def test_govt_scheme_bpl():
    response = client.post(
        "/nlp/extract-requirements",
        json={"text": SAMPLE_GOVT_SCHEME_TEXT, "source_page": 1},
    )
    data = response.json()
    types = [r["requirement_type"] for r in data["requirements"]]
    assert "poverty_line_status" in types


def test_govt_scheme_occupation():
    response = client.post(
        "/nlp/extract-requirements",
        json={"text": SAMPLE_GOVT_SCHEME_TEXT, "source_page": 1},
    )
    data = response.json()
    types = [r["requirement_type"] for r in data["requirements"]]
    assert "occupation_requirement" in types


def test_all_requirements_need_review():
    """NLP output must never be auto-confirmed — always NEEDS_REVIEW."""
    response = client.post(
        "/nlp/extract-requirements",
        json={"text": SAMPLE_SCHOLARSHIP_TEXT, "source_page": 1},
    )
    data = response.json()
    for req in data["requirements"]:
        assert req["review_status"] == "NEEDS_REVIEW", (
            f"Requirement {req['requirement_type']} was auto-confirmed"
        )


def test_disclaimer_present():
    response = client.post(
        "/nlp/extract-requirements",
        json={"text": "Some text", "source_page": 1},
    )
    data = response.json()
    assert "disclaimer" in data
    assert len(data["disclaimer"]) > 20


def test_empty_text_returns_no_requirements():
    response = client.post(
        "/nlp/extract-requirements",
        json={"text": "", "source_page": 1},
    )
    data = response.json()
    assert data["requirementCount"] == 0
    assert data["requirements"] == []


def test_hindi_requirements_and_opening_date_and_exception():
    hindi_text = """
    आवेदन प्रारंभ तिथि: 01/08/2026
    अंतिम तिथि: 30/09/2026
    वार्षिक आय 2.5 लाख से अधिक नहीं होनी चाहिए।
    न्यूनतम 60% अंक आवश्यक हैं।
    अनुसूचित जाति और अन्य पिछड़ा वर्ग के छात्र पात्र हैं।
    आवश्यक दस्तावेज़: आधार कार्ड, आय प्रमाण पत्र, जाति प्रमाण पत्र।
    SC/ST candidates are given 5 years age relaxation.
    """
    response = client.post(
        "/nlp/extract-requirements",
        json={"text": hindi_text, "source_page": 1},
    )
    assert response.status_code == 200
    types = {r["requirement_type"] for r in response.json()["requirements"]}
    assert "opening_date" in types
    assert "deadline" in types
    assert "income_limit" in types
    assert "percentage_threshold" in types
    assert "caste_category" in types
    assert "document_required" in types
    assert "exception_or_relaxation" in types


def test_explain_endpoint_grounded_fallback():
    response = client.post(
        "/nlp/explain",
        json={
            "document_name": "NSP Notice 2026",
            "pages": [
                {"page": 1, "text": SAMPLE_SCHOLARSHIP_TEXT},
            ],
            "question": "What is the income limit?",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert "plain_summary" in data
    assert len(data["eligibility_overview"]) >= 1
    assert data["answer"] is not None
    assert "[Page 1]" in data["answer"]
