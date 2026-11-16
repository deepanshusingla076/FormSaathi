"""
FormSaathi AI Services
Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
All rights reserved.

Intelligent document extraction, NLP-powered requirement detection,
and rule-based eligibility evaluation for Indian government schemes,
scholarships, public-service applications, and employment programmes.

FastAPI application entry point.
"""
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import extract, nlp, eligibility, health

app = FastAPI(
    title="FormSaathi AI Services",
    description=(
        "Document intelligence platform for Indian government schemes, "
        "scholarships, admissions, employment programmes, and public-service "
        "applications. Provides PDF extraction with OCR, NLP-based requirement "
        "detection, and rule-based eligibility evaluation."
    ),
    version="2.0.0",
    docs_url="/docs",
    redoc_url=None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("BACKEND_ORIGIN", "http://localhost:5000")],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(extract.router)
app.include_router(nlp.router)
app.include_router(eligibility.router)
