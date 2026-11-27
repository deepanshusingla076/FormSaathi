"""
FormSaathi AI Services — Grounded Document Explainer Router

Generates plain-language explanations and answers user questions strictly
grounded in the uploaded document pages with [Page N] citations.
Uses Google Gemini API when GEMINI_API_KEY is configured; otherwise falls
back to a deterministic, extractive grounded explainer (never fabricates facts).
"""
import json
import os
import re
from typing import Optional

import httpx
from fastapi import APIRouter
from pydantic import BaseModel

from routers.nlp import extract_requirements

router = APIRouter(prefix="/nlp", tags=["explainer"])


class PageInput(BaseModel):
    page: int
    text: str


class ExplainRequest(BaseModel):
    document_name: str = "Document"
    pages: list[PageInput]
    question: Optional[str] = None
    language: str = "en"


def _build_extractive_explanation(payload: ExplainRequest) -> dict:
    """Deterministic, document-grounded fallback explainer when no LLM key is set."""
    all_reqs: list[dict] = []
    for p in payload.pages:
        if p.text and p.text.strip():
            all_reqs.extend(extract_requirements(p.text, p.page))

    # Build plain-language summary from first substantive lines of page 1
    first_page_lines = []
    if payload.pages:
        first_page_lines = [
            line.strip()
            for line in (payload.pages[0].text or "").splitlines()
            if len(line.strip()) > 10
        ][:4]

    plain_summary = (
        f"This document ({payload.document_name}, {len(payload.pages)} page(s)) "
        + (f"covers: {' — '.join(first_page_lines)} [Page 1]." if first_page_lines else "contains extracted text across its pages.")
    )

    eligibility_overview = []
    required_documents_summary = []
    important_dates = []
    exceptions_and_warnings = []

    for req in all_reqs:
        citation = f"[Page {req['source_page']}]" if req.get("source_page") else ""
        rtype = req.get("requirement_type", "")
        desc = req.get("description", "")
        if rtype in (
            "income_limit", "percentage_threshold", "cgpa_threshold",
            "caste_category", "age_limit", "domicile_requirement",
            "poverty_line_status", "occupation_requirement",
        ):
            eligibility_overview.append(f"{desc} {citation}".strip())
        elif rtype == "document_required":
            required_documents_summary.append(f"{desc.replace('Document required: ', '')} {citation}".strip())
        elif rtype in ("deadline", "opening_date"):
            important_dates.append(f"{desc} {citation}".strip())
        elif rtype in ("exception_or_relaxation", "important_instruction"):
            exceptions_and_warnings.append(f"{desc} {citation}".strip())

    # If user asked a question, find the most relevant sentences by keyword overlap
    answer = None
    if payload.question and payload.question.strip():
        q_tokens = {
            t.lower()
            for t in re.findall(r"[A-Za-z0-9\u0900-\u097F]{3,}", payload.question)
        }
        scored_sentences: list[tuple[int, int, str]] = []
        for p in payload.pages:
            for sent in re.split(r"(?<=[.!?।])\s+|\r?\n", p.text or ""):
                s = sent.strip()
                if len(s) < 12:
                    continue
                s_tokens = set(re.findall(r"[A-Za-z0-9\u0900-\u097F]{3,}", s.lower()))
                overlap = len(q_tokens & s_tokens)
                if overlap > 0:
                    scored_sentences.append((overlap, p.page, s))
        scored_sentences.sort(key=lambda x: (-x[0], x[1]))
        if scored_sentences:
            top = scored_sentences[:3]
            answer = " ".join(f"{s} [Page {pg}]" for _, pg, s in top)
        else:
            answer = (
                "No direct match for that question was found in the extracted document text. "
                "Please review the original document pages or configure GEMINI_API_KEY for deeper AI Q&A."
            )

    key_takeaways = []
    if eligibility_overview:
        key_takeaways.append(f"Found {len(eligibility_overview)} eligibility condition(s) across the document.")
    if required_documents_summary:
        key_takeaways.append(f"Identified {len(required_documents_summary)} required supporting document(s).")
    if important_dates:
        key_takeaways.append(f"Detected {len(important_dates)} important date(s) / deadline(s).")
    if exceptions_and_warnings:
        key_takeaways.append(f"Flagged {len(exceptions_and_warnings)} instruction(s) or relaxation/exception clause(s).")
    if not key_takeaways:
        key_takeaways.append("Document text extracted; review page-by-page text for manual verification.")

    return {
        "mode": "extractive_fallback",
        "plain_summary": plain_summary,
        "key_takeaways": key_takeaways,
        "eligibility_overview": eligibility_overview[:12],
        "required_documents_summary": required_documents_summary[:15],
        "important_dates": important_dates[:10],
        "exceptions_and_warnings": exceptions_and_warnings[:10],
        "answer": answer,
        "ai_note": (
            "Using deterministic grounded extraction. Add GEMINI_API_KEY in ai-services/.env "
            "to enable generative plain-language explanations and conversational Q&A."
        ),
        "disclaimer": (
            "All points are grounded strictly in the uploaded document text with page citations. "
            "Always verify against the official notice before applying."
        ),
    }


async def _call_gemini_explainer(payload: ExplainRequest, api_key: str) -> dict:
    """Call Google Gemini API with strict document-grounded JSON output."""
    primary_model = os.getenv("GEMINI_MODEL", "gemini-flash-latest")
    candidate_models = [primary_model]
    if "gemini-flash-lite-latest" not in candidate_models:
        candidate_models.append("gemini-flash-lite-latest")

    doc_context = "\n\n".join(
        f"--- PAGE {p.page} ---\n{(p.text or '')[:6000]}"
        for p in payload.pages[:15]
    )

    lang_instruction = (
        "Write explanations in simple, clear Hindi (Devanagari) with key terms in English in parentheses."
        if payload.language == "hi"
        else "Write explanations in simple, plain English easy for a citizen/student to understand."
    )

    question_block = (
        f"\nUser Question: {payload.question.strip()}\n"
        "Answer the user question strictly from the document pages with [Page N] citations in the 'answer' field."
        if payload.question and payload.question.strip()
        else "\nSet 'answer' to null."
    )

    prompt = (
        "You are FormSaathi, an assistant that explains official Indian government notices, "
        "scholarships, and application forms.\n"
        "STRICT RULES:\n"
        "1. ONLY state facts, dates, amounts, documents, and rules explicitly present in the provided pages.\n"
        "2. NEVER invent or guess eligibility criteria, deadlines, or instructions. If something is missing, say 'Not specified in document'.\n"
        "3. Cite [Page N] after every extracted point.\n"
        f"4. {lang_instruction}\n"
        "5. Return ONLY valid JSON with keys: plain_summary (string), key_takeaways (list of strings), "
        "eligibility_overview (list of strings), required_documents_summary (list of strings), "
        "important_dates (list of strings), exceptions_and_warnings (list of strings), answer (string or null).\n"
        f"{question_block}\n\n"
        f"Document Name: {payload.document_name}\n\n{doc_context}"
    )

    async with httpx.AsyncClient(timeout=30.0) as client:
        last_error = None
        resp = None
        used_model = primary_model
        for model in candidate_models:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
            resp = await client.post(
                url,
                headers={"x-goog-api-key": api_key},
                json={
                    "contents": [{"parts": [{"text": prompt}]}],
                    "generationConfig": {
                        "temperature": 0.1,
                        "responseMimeType": "application/json",
                    },
                },
            )
            if resp.status_code == 200:
                used_model = model
                break
            last_error = resp
        if resp is None or resp.status_code != 200:
            (last_error or resp).raise_for_status()
        data = resp.json()
        raw_text = data["candidates"][0]["content"]["parts"][0]["text"]
        parsed = json.loads(raw_text)
        return {
            "mode": "gemini",
            "plain_summary": parsed.get("plain_summary", ""),
            "key_takeaways": parsed.get("key_takeaways", []),
            "eligibility_overview": parsed.get("eligibility_overview", []),
            "required_documents_summary": parsed.get("required_documents_summary", []),
            "important_dates": parsed.get("important_dates", []),
            "exceptions_and_warnings": parsed.get("exceptions_and_warnings", []),
            "answer": parsed.get("answer"),
            "ai_note": f"Generated using Google Gemini ({used_model}) grounded in your uploaded document.",
            "disclaimer": (
                "AI explanation is strictly grounded in your uploaded document. "
                "Verify all requirements and dates on the official portal."
            ),
        }


@router.post("/explain")
async def explain_document(payload: ExplainRequest) -> dict:
    """
    Generate a plain-language, page-cited explanation of an uploaded document,
    and optionally answer a specific user question grounded in the document.
    """
    if not payload.pages:
        return {
            "mode": "extractive_fallback",
            "plain_summary": "No extracted pages were provided.",
            "key_takeaways": [],
            "eligibility_overview": [],
            "required_documents_summary": [],
            "important_dates": [],
            "exceptions_and_warnings": [],
            "answer": None,
            "ai_note": "Upload and process a document first.",
            "disclaimer": "No document text available.",
        }

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if api_key:
        try:
            return await _call_gemini_explainer(payload, api_key)
        except Exception:
            # Fall back safely without failing the user request
            pass

    return _build_extractive_explanation(payload)
