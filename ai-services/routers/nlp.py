"""
FormSaathi AI Services — NLP Requirement Extraction Router

Extracts structured requirements from plain text using rule-based
NLP patterns. Covers Indian government schemes, scholarships,
employment programmes, and public-service applications.

All results carry a confidence score and review_status so the UI
never presents uncertain extraction as verified eligibility.
"""
import re

from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter(prefix="/nlp", tags=["nlp"])


class TextInput(BaseModel):
    text: str
    source_page: int | None = None


# ---------------------------------------------------------------------------
# Income limit patterns (Indian context — scholarships, BPL schemes, etc.)
# ---------------------------------------------------------------------------
_INCOME_PATTERNS = [
    (re.compile(
        r"(?:annual|family|household|total)?\s*income\s*"
        r"(?:should\s*)?(?:not\s*)?(?:exceed|more\s*than|above|below|"
        r"less\s*than|up\s*to|limit|ceiling|cap)?\s*"
        r"(?:Rs\.?|INR|₹)?\s*([\d,]+(?:\.\d+)?)\s*"
        r"(?:lakh|lakhs|lac|crore|thousand|per\s*annum|p\.?a\.?)?",
        re.I,
    ), "income_limit"),
    (re.compile(
        r"(?:BPL|Below\s*Poverty\s*Line|APL|Above\s*Poverty\s*Line|बीपीएल|गरीबी\s*रेखा)",
        re.I,
    ), "poverty_line_status"),
    (re.compile(
        r"(?:वार्षिक|पारिवारिक|कुल)\s*आय\s*(?:अधिकतम|कम\s*से\s*कम|सीमा)?\s*"
        r"(?:रु\.?|रुपये|INR|₹)?\s*([\d,]+(?:\.\d+)?)\s*(?:लाख|हजार|करोड़)?",
        re.I,
    ), "income_limit"),
]

# ---------------------------------------------------------------------------
# Academic percentage / CGPA thresholds
# ---------------------------------------------------------------------------
_PERCENTAGE_PATTERNS = [
    (re.compile(
        r"(?:minimum|at\s*least|not\s*less\s*than|scored?|obtained?)?\s*"
        r"(\d{2,3}(?:\.\d+)?)\s*%\s*"
        r"(?:marks?|aggregate|in\s*(?:class|grade|standard)?\s*"
        r"(?:10th|12th|X|XII|graduation|post[\s-]?graduation))?",
        re.I,
    ), "percentage_threshold"),
    (re.compile(
        r"(?:CGPA|GPA)\s*(?:of\s*)?(?:at\s*least\s*)?(\d+(?:\.\d+)?)\s*"
        r"(?:out\s*of\s*10)?",
        re.I,
    ), "cgpa_threshold"),
    (re.compile(
        r"(?:न्यूनतम|कम\s*से\s*कम)\s*(\d{2,3}(?:\.\d+)?)\s*(?:%|प्रतिशत)\s*(?:अंक)?",
        re.I,
    ), "percentage_threshold"),
]

# ---------------------------------------------------------------------------
# Caste / category / reservation
# ---------------------------------------------------------------------------
_CASTE_PATTERNS = [
    (re.compile(
        r"\b(SC|ST|OBC|EWS|General|GEN|Scheduled\s+Caste|Scheduled\s+Tribe|"
        r"Other\s+Backward|Economically\s+Weaker|DNT|De-notified|"
        r"Vimukt\s+Jati|NT|Nomadic\s+Tribe)\b",
        re.I,
    ), "caste_category"),
    (re.compile(
        r"(अनुसूचित\s+जाति|अनुसूचित\s+जनजाति|अन्य\s+पिछड़ा\s+वर्ग|आर्थिक\s+रूप\s+से\s+कमजोर|सामान्य\s+वर्ग)",
        re.I,
    ), "caste_category"),
]

# ---------------------------------------------------------------------------
# Document types required
# ---------------------------------------------------------------------------
_DOCUMENT_PATTERNS = [
    (re.compile(
        r"\b(Aadhaar(?:\s+Card)?|income\s+certificate|caste\s+certificate|"
        r"mark\s*sheet|admit\s+card|bonafide|domicile(?:\s+certificate)?|"
        r"bank\s+passbook|fee\s+receipt|ITR|"
        r"disability\s+certificate|ration\s+card|voter\s+ID|PAN\s*(?:card)?|"
        r"passport(?:\s+copy)?|BPL\s+card|"
        r"birth\s+certificate|death\s+certificate|"
        r"transfer\s+certificate|character\s+certificate|"
        r"employment\s+registration|NREGA\s+job\s+card|"
        r"self[\s-]*declaration|affidavit|NOC|"
        r"medical\s+certificate|fitness\s+certificate|"
        r"experience\s+certificate|driving\s+licen[sc]e)\b",
        re.I,
    ), "document_required"),
    (re.compile(
        r"(आधार\s*कार्ड|आय\s*प्रमाण\s*पत्र|जाति\s*प्रमाण\s*पत्र|निवास\s*प्रमाण\s*पत्र|"
        r"अंकतालिका|मार्कशीट|बैंक\s*पासबुक|राशन\s*कार्ड|जन्म\s*प्रमाण\s*पत्र|दिव्यांग\s*प्रमाण\s*पत्र)",
        re.I,
    ), "document_required"),
]

# ---------------------------------------------------------------------------
# Age limits
# ---------------------------------------------------------------------------
_AGE_PATTERNS = [
    (re.compile(
        r"(?:age|aged?)\s*(?:should\s*be\s*)?(?:not\s*)?"
        r"(?:more\s*than|less\s*than|above|below|between|exceeding|"
        r"at\s*least|minimum|maximum)?\s*"
        r"(\d{1,3})\s*(?:years?)?",
        re.I,
    ), "age_limit"),
    (re.compile(
        r"(?:आयु|उम्र)\s*(?:सीमा|कम\s*से\s*कम|अधिकतम)?\s*(\d{1,3})\s*वर्ष",
        re.I,
    ), "age_limit"),
]

# ---------------------------------------------------------------------------
# Opening & Closing Deadline / date patterns
# ---------------------------------------------------------------------------
_OPENING_DATE_PATTERNS = [
    (re.compile(
        r"(?:portal\s+opens?|opening\s+date|start\s+date|commencement\s+date|"
        r"application\s+starts?|applications?\s+open(?:ing)?(?:\s+from)?|"
        r"आवेदन\s+प्रारंभ(?:\s+तिथि)?|शुरुआती\s+तिथि)\s*:?\s*"
        r"(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{1,2}\s+"
        r"(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})",
        re.I,
    ), "opening_date"),
]

_DEADLINE_PATTERNS = [
    (re.compile(
        r"(?:last\s+date|deadline|closing\s+date|"
        r"last\s+day|end\s+date|due\s+date|apply\s+before|"
        r"on\s+or\s+before|अंतिम\s+तिथि|अंतिम\s+दिनांक)\s*(?:for\s+[\w\s]+\s*)?\s*:?\s*"
        r"(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{1,2}\s+"
        r"(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})",
        re.I,
    ), "deadline"),
]

# ---------------------------------------------------------------------------
# Exceptions, relaxations, and important instructions
# ---------------------------------------------------------------------------
_EXCEPTION_PATTERNS = [
    (re.compile(
        r"([^.\n।]*(?:relaxation|exempt(?:ed|ion)?|exception|concession|unless|provided\s+that|"
        r"आयु\s+में\s+छूट|शुल्क\s+में\s+छूट|छूट\s+दी\s+जाएगी)[^.\n।]*)",
        re.I,
    ), "exception_or_relaxation"),
]

# ---------------------------------------------------------------------------
# Residence / domicile
# ---------------------------------------------------------------------------
_RESIDENCE_PATTERNS = [
    (re.compile(
        r"(?:permanent\s+resident|domicile|native)\s+(?:of\s+)?"
        r"(Andhra\s+Pradesh|Arunachal\s+Pradesh|Assam|Bihar|Chhattisgarh|"
        r"Goa|Gujarat|Haryana|Himachal\s+Pradesh|Jharkhand|Karnataka|"
        r"Kerala|Madhya\s+Pradesh|Maharashtra|Manipur|Meghalaya|"
        r"Mizoram|Nagaland|Odisha|Punjab|Rajasthan|Sikkim|Tamil\s+Nadu|"
        r"Telangana|Tripura|Uttar\s+Pradesh|Uttarakhand|West\s+Bengal|"
        r"Delhi|Jammu\s+(?:and|&)\s+Kashmir|Ladakh|"
        r"Chandigarh|Puducherry|India)",
        re.I,
    ), "domicile_requirement"),
]

# ---------------------------------------------------------------------------
# Employment / occupation related (expanded scope beyond students)
# ---------------------------------------------------------------------------
_EMPLOYMENT_PATTERNS = [
    (re.compile(
        r"\b(unemployed|self[\s-]*employed|daily[\s-]*wage|farmer|"
        r"agricultural\s+labourer|unorganised\s+sector|"
        r"MSME|small\s+business|artisan|handicraft|"
        r"construction\s+worker|domestic\s+worker|"
        r"street\s+vendor|NREGA\s+worker)\b",
        re.I,
    ), "occupation_requirement"),
]


def _normalize_income(value_str: str) -> float | None:
    """Remove commas and convert to float."""
    cleaned = value_str.replace(",", "").strip()
    try:
        return float(cleaned)
    except ValueError:
        return None


def extract_requirements(text: str, source_page: int | None = None) -> list[dict]:
    """
    Extract structured requirements from plain text.
    Returns a list of requirement dicts, each with confidence and review status.
    """
    requirements = []

    # --- Income limits ---
    for pattern, req_type in _INCOME_PATTERNS:
        for match in pattern.finditer(text):
            if req_type == "poverty_line_status":
                source_text = text[max(0, match.start() - 40):match.end() + 40].strip()
                requirements.append({
                    "requirement_type": req_type,
                    "description": f"Poverty line status: {match.group(0).strip()}",
                    "operator": "=",
                    "required_value": None,
                    "unit": "status",
                    "source_text": source_text,
                    "source_page": source_page,
                    "nlp_confidence": 0.85,
                    "review_status": "NEEDS_REVIEW",
                })
                continue
            value = _normalize_income(match.group(1))
            context = text[max(0, match.start() - 60):match.end() + 60].strip()
            # Detect lakh/crore multipliers in surrounding text (English & Hindi)
            multiplier_match = re.search(r"(lakh|lakhs?|lac|लाख)\b", context, re.I)
            if multiplier_match and value and value < 1000:
                value = value * 100000
            requirements.append({
                "requirement_type": req_type,
                "description": f"Income limit: {match.group(0).strip()}",
                "operator": "<=",
                "required_value": value,
                "unit": "INR/year",
                "source_text": context,
                "source_page": source_page,
                "nlp_confidence": 0.82,
                "review_status": "NEEDS_REVIEW",
            })

    # --- Percentage thresholds ---
    for pattern, req_type in _PERCENTAGE_PATTERNS:
        for match in pattern.finditer(text):
            try:
                value = float(match.group(1))
            except (ValueError, IndexError):
                continue
            context = text[max(0, match.start() - 60):match.end() + 60].strip()
            unit = "percentage" if req_type == "percentage_threshold" else "CGPA"
            requirements.append({
                "requirement_type": req_type,
                "description": f"Academic requirement: {match.group(0).strip()}",
                "operator": ">=",
                "required_value": value,
                "unit": unit,
                "source_text": context,
                "source_page": source_page,
                "nlp_confidence": 0.78,
                "review_status": "NEEDS_REVIEW",
            })

    # --- Caste / category ---
    seen_categories = set()
    for pattern, req_type in _CASTE_PATTERNS:
        for match in pattern.finditer(text):
            cat = match.group(1).upper().replace(" ", "_")
            if cat in seen_categories:
                continue
            seen_categories.add(cat)
            context = text[max(0, match.start() - 40):match.end() + 40].strip()
            requirements.append({
                "requirement_type": req_type,
                "description": f"Category: {match.group(1)}",
                "operator": "=",
                "required_value": None,
                "unit": "category",
                "source_text": context,
                "source_page": source_page,
                "nlp_confidence": 0.90,
                "review_status": "NEEDS_REVIEW",
            })

    # --- Documents required ---
    seen_docs = set()
    for pattern, req_type in _DOCUMENT_PATTERNS:
        for match in pattern.finditer(text):
            doc = match.group(1).lower().replace(" ", "_")
            if doc in seen_docs:
                continue
            seen_docs.add(doc)
            context = text[max(0, match.start() - 40):match.end() + 40].strip()
            requirements.append({
                "requirement_type": req_type,
                "description": f"Document required: {match.group(1)}",
                "operator": "PRESENT",
                "required_value": None,
                "unit": "document",
                "source_text": context,
                "source_page": source_page,
                "nlp_confidence": 0.88,
                "review_status": "NEEDS_REVIEW",
            })

    # --- Age limits ---
    for pattern, req_type in _AGE_PATTERNS:
        for match in pattern.finditer(text):
            try:
                value = float(match.group(1))
                if not (14 <= value <= 100):
                    continue
            except (ValueError, IndexError):
                continue
            matched_str = match.group(0).strip()
            op = ">=" if re.search(r"at\s*least|minimum|above|कम\s*से\s*कम", matched_str, re.I) else "<="
            context = text[max(0, match.start() - 40):match.end() + 40].strip()
            requirements.append({
                "requirement_type": req_type,
                "description": f"Age restriction: {matched_str}",
                "operator": op,
                "required_value": value,
                "unit": "years",
                "source_text": context,
                "source_page": source_page,
                "nlp_confidence": 0.72,
                "review_status": "NEEDS_REVIEW",
            })

    # --- Opening dates ---
    for pattern, req_type in _OPENING_DATE_PATTERNS:
        for match in pattern.finditer(text):
            context = text[max(0, match.start() - 30):match.end() + 30].strip()
            requirements.append({
                "requirement_type": req_type,
                "description": f"Opening date: {match.group(1).strip()}",
                "operator": "AFTER",
                "required_value": None,
                "unit": "date",
                "source_text": context,
                "source_page": source_page,
                "nlp_confidence": 0.84,
                "review_status": "NEEDS_REVIEW",
            })

    # --- Deadlines ---
    for pattern, req_type in _DEADLINE_PATTERNS:
        for match in pattern.finditer(text):
            context = text[max(0, match.start() - 30):match.end() + 30].strip()
            requirements.append({
                "requirement_type": req_type,
                "description": f"Deadline: {match.group(1).strip()}",
                "operator": "BEFORE",
                "required_value": None,
                "unit": "date",
                "source_text": context,
                "source_page": source_page,
                "nlp_confidence": 0.85,
                "review_status": "NEEDS_REVIEW",
            })

    # --- Exceptions & relaxations ---
    seen_exceptions = set()
    for pattern, req_type in _EXCEPTION_PATTERNS:
        for match in pattern.finditer(text):
            clause = match.group(1).strip()
            if len(clause) < 15 or clause.lower() in seen_exceptions:
                continue
            seen_exceptions.add(clause.lower())
            requirements.append({
                "requirement_type": req_type,
                "description": f"Exception / Relaxation: {clause[:220]}",
                "operator": None,
                "required_value": None,
                "unit": "exception",
                "source_text": clause[:500],
                "source_page": source_page,
                "nlp_confidence": 0.74,
                "review_status": "NEEDS_REVIEW",
            })

    # --- Domicile / residence ---
    for pattern, req_type in _RESIDENCE_PATTERNS:
        for match in pattern.finditer(text):
            context = text[max(0, match.start() - 30):match.end() + 30].strip()
            requirements.append({
                "requirement_type": req_type,
                "description": f"Domicile: {match.group(1).strip()}",
                "operator": "=",
                "required_value": None,
                "unit": "state",
                "source_text": context,
                "source_page": source_page,
                "nlp_confidence": 0.88,
                "review_status": "NEEDS_REVIEW",
            })

    # --- Employment / occupation ---
    seen_occupations = set()
    for pattern, req_type in _EMPLOYMENT_PATTERNS:
        for match in pattern.finditer(text):
            occ = match.group(1).lower().replace(" ", "_")
            if occ in seen_occupations:
                continue
            seen_occupations.add(occ)
            context = text[max(0, match.start() - 40):match.end() + 40].strip()
            requirements.append({
                "requirement_type": req_type,
                "description": f"Occupation: {match.group(1)}",
                "operator": "=",
                "required_value": None,
                "unit": "occupation",
                "source_text": context,
                "source_page": source_page,
                "nlp_confidence": 0.75,
                "review_status": "NEEDS_REVIEW",
            })

    return requirements


@router.post("/extract-requirements")
def extract_requirements_endpoint(payload: TextInput) -> dict:
    """
    Extract structured requirements from plain text using NLP rules.
    Covers scholarships, government schemes, public-service applications,
    and employment programmes.
    """
    requirements = extract_requirements(payload.text, payload.source_page)
    return {
        "requirementCount": len(requirements),
        "requirements": requirements,
        "disclaimer": (
            "These requirements were extracted automatically from document text. "
            "All items are marked NEEDS_REVIEW and must be confirmed by a human "
            "before being used for any eligibility or application decisions."
        ),
    }
