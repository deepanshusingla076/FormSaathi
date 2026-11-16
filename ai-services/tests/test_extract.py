"""
FormSaathi AI Services — Health & Extraction Tests
Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
"""
import io
import pytest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["service"] == "formsaathi-ai-services"
    assert data["version"] == "2.0.0"
    assert data["status"] == "running"
    assert "ocr" in data
    assert "nlp" in data


def test_extract_text_no_file():
    response = client.post("/extract/text")
    assert response.status_code == 422


def test_extract_text_wrong_type():
    response = client.post(
        "/extract/text",
        files={"file": ("test.txt", io.BytesIO(b"hello world"), "text/plain")},
    )
    assert response.status_code == 400
    assert "PDF" in response.json()["detail"]


def test_extract_text_corrupted_pdf():
    response = client.post(
        "/extract/text",
        files={"file": ("broken.pdf", io.BytesIO(b"not a pdf at all"), "application/pdf")},
    )
    assert response.status_code == 400
