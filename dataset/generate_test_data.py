"""
FormSaathi Test Dataset Generator
Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.

Generates synthetic PDFs for NLP testing. These are entirely
synthetic documents — not real government forms. No real personal
data is included.
"""
import os
import fitz  # PyMuPDF

DATASET_DIR = os.path.dirname(os.path.abspath(__file__))
PDF_TEXT_DIR = os.path.join(DATASET_DIR, "FormSaathi_Test_Dataset_v1", "pdf-text")
SCANNED_DIR = os.path.join(DATASET_DIR, "FormSaathi_Test_Dataset_v1", "pdf-scanned")
os.makedirs(PDF_TEXT_DIR, exist_ok=True)
os.makedirs(SCANNED_DIR, exist_ok=True)


def create_pdf(filepath: str, pages: list[str], title: str):
    doc = fitz.open()
    for page_text in pages:
        page = doc.new_page(width=595, height=842)
        page.draw_rect(fitz.Rect(0, 0, 595, 60),
                       color=(0.12, 0.30, 0.23), fill=(0.12, 0.30, 0.23))
        page.insert_text((30, 38), "FormSaathi Test Document — Synthetic",
                         fontsize=11, color=(1, 1, 1))
        rect = fitz.Rect(40, 80, 555, 800)
        page.insert_textbox(rect, page_text, fontsize=11, lineheight=1.4)
    doc.save(filepath)
    doc.close()
    print(f"  Created: {os.path.basename(filepath)} ({len(pages)} pages)")


# ---- NSP Central Scholarship (Synthetic) ----
NSP_PAGES = [
    (
        "NATIONAL SCHOLARSHIP PORTAL\n"
        "Central Sector Scholarship Scheme — 2026-27\n"
        "Ministry of Education, Government of India\n\n"
        "GUIDELINES FOR APPLICANTS (SYNTHETIC — FOR TESTING ONLY)\n\n"
        "1. INTRODUCTION\n"
        "The Central Sector Scholarship Scheme provides financial assistance to "
        "meritorious students and youth from low-income families to meet their "
        "day-to-day expenses while pursuing higher education.\n"
    ),
    (
        "2. ELIGIBILITY CRITERIA\n\n"
        "2.1 Academic Qualification\n"
        "Students who have passed Class XII with not less than 80% marks from "
        "a recognized board are eligible to apply.\n\n"
        "2.2 Family Income\n"
        "Annual family income from all sources should not exceed Rs. 8 lakh "
        "(Rupees Eight Lakh only). Income certificate from competent "
        "authority is mandatory.\n\n"
        "2.3 Category\n"
        "The scheme is open to SC/ST/OBC/General category applicants. "
        "50% of scholarships are reserved for girl students.\n\n"
        "2.4 Age\n"
        "Applicants must be below 35 years of age as on 1st August 2026.\n"
    ),
    (
        "3. REQUIRED DOCUMENTS\n\n"
        "Applicants must upload self-attested copies of:\n"
        "a) Aadhaar Card (mandatory for identity verification)\n"
        "b) Income certificate issued by competent authority\n"
        "c) Caste certificate (for SC/ST/OBC applicants)\n"
        "d) Marksheet of Class 12th\n"
        "e) Bank passbook (account must be in applicant's name)\n"
        "f) Bonafide certificate from current institution\n"
        "g) Fee receipt of current year\n\n"
        "Documents not in English must be accompanied by a translation.\n"
    ),
    (
        "4. IMPORTANT DATES\n\n"
        "Portal opens: 01/08/2026\n"
        "Last date for application: 30/09/2026\n"
        "Verification deadline: 15/10/2026\n\n"
        "5. CONTACT\n"
        "Helpline: 0120-6619540\n"
        "Email: helpdesk@nsp.gov.in\n"
        "Portal: scholarships.gov.in\n"
    ),
]

# ---- Haryana State Scholarship (Synthetic) ----
HARYANA_PAGES = [
    (
        "HARYANA SCBC DEPARTMENT\n"
        "Dr. Ambedkar Medhavi Chatarvriti Yojana — 2026\n"
        "State Scholarship Scheme (SYNTHETIC — FOR TESTING ONLY)\n\n"
        "GUIDELINES AND APPLICATION INSTRUCTIONS\n\n"
        "This scheme provides merit-based scholarships to SC/BC students and "
        "youth pursuing higher education in Haryana.\n"
    ),
    (
        "ELIGIBILITY CONDITIONS:\n\n"
        "1. The applicant must be a permanent resident of Haryana state.\n\n"
        "2. Family income limit: Annual income from all sources should be "
        "below Rs. 4 lakh per annum for SC category.\n\n"
        "3. The applicant must have scored minimum 60% marks in the "
        "qualifying examination.\n\n"
        "4. Age limit: Below 30 years for general courses; below 35 years "
        "for postgraduate and professional courses.\n"
    ),
    (
        "REQUIRED DOCUMENTS LIST:\n\n"
        "1. Aadhaar card of applicant\n"
        "2. Income certificate from Tehsildar or above rank officer\n"
        "3. Caste certificate (SC/BC) from competent authority\n"
        "4. Domicile certificate of Haryana\n"
        "5. Mark sheet of last qualifying examination\n"
        "6. Bank passbook (nationalized bank, single account)\n"
        "7. Fee receipt from institution for current academic year\n"
        "8. Admission proof / bonafide certificate\n\n"
        "Contact: haryanascbc.gov.in | Phone: 0172-2560349\n"
        "Last date for application: 31/08/2026\n"
    ),
]

# ---- PM Awas Yojana (Government Scheme — Public, not students) ----
PMAY_PAGES = [
    (
        "PRADHAN MANTRI AWAS YOJANA — URBAN\n"
        "Ministry of Housing and Urban Affairs\n"
        "Government of India\n"
        "(SYNTHETIC DOCUMENT — FOR TESTING ONLY)\n\n"
        "1. OBJECTIVE\n"
        "To provide affordable housing to economically weaker sections "
        "and low-income groups in urban areas by 2026.\n"
    ),
    (
        "2. ELIGIBILITY CRITERIA\n\n"
        "2.1 Applicants should belong to BPL (Below Poverty Line) families "
        "or EWS/LIG category.\n\n"
        "2.2 Annual family income must not exceed Rs. 3 lakh for EWS and "
        "Rs. 6 lakh for LIG category.\n\n"
        "2.3 The applicant or family should not own a pucca house.\n\n"
        "2.4 Applicant must be a permanent resident of India.\n\n"
        "2.5 Self-employed artisans, construction workers, daily wage "
        "labourers, street vendors, and unemployed youth are given "
        "preference.\n"
    ),
    (
        "3. DOCUMENTS REQUIRED\n\n"
        "a) Aadhaar Card\n"
        "b) Ration card or BPL card\n"
        "c) Income certificate\n"
        "d) Bank passbook\n"
        "e) Voter ID or domicile certificate\n"
        "f) Self-declaration (affidavit) of not owning pucca house\n"
        "g) Passport-size photographs\n\n"
        "4. HOW TO APPLY\n"
        "Visit your nearest Common Service Centre or apply online at "
        "pmaymis.gov.in\n\n"
        "Last date for application: 31/12/2026\n"
    ),
]

# ---- Skill Development Programme (Employment, not academic) ----
SKILL_PAGES = [
    (
        "PRADHAN MANTRI KAUSHAL VIKAS YOJANA (PMKVY)\n"
        "Ministry of Skill Development and Entrepreneurship\n"
        "(SYNTHETIC DOCUMENT — FOR TESTING ONLY)\n\n"
        "1. ABOUT THE SCHEME\n"
        "PMKVY is a flagship scheme for skill development of Indian youth "
        "and the unemployed population. It aims to enable youth to take up "
        "industry-relevant skill training.\n"
    ),
    (
        "2. ELIGIBILITY\n\n"
        "2.1 Any Indian citizen aged between 15 and 45 years.\n\n"
        "2.2 Candidates who are unemployed or school/college dropouts.\n\n"
        "2.3 No minimum educational qualification for short-term training.\n\n"
        "2.4 Open to all categories — SC/ST/OBC/General/EWS.\n\n"
        "2.5 Candidates from NREGA job card holder families are given "
        "preference.\n\n"
        "2.6 Self-employed artisans and daily wage workers are also eligible "
        "for Recognition of Prior Learning (RPL).\n"
    ),
    (
        "3. REQUIRED DOCUMENTS\n\n"
        "a) Aadhaar Card\n"
        "b) Bank passbook\n"
        "c) Voter ID or any government-issued ID\n"
        "d) Passport-size photographs\n"
        "e) NREGA job card (if applicable)\n\n"
        "4. REGISTRATION\n"
        "Register at your nearest PMKVY Training Centre or visit "
        "pmkvyofficial.org\n\n"
        "Training is free of cost for all eligible candidates.\n"
    ),
]


def create_scanned_image(filepath: str, lines: list[str], title: str):
    doc = fitz.open()
    page = doc.new_page(width=595, height=420)
    page.draw_rect(fitz.Rect(20, 20, 575, 400), color=(0.2, 0.2, 0.2), width=1.5)
    page.insert_text((35, 50), title, fontsize=13, color=(0.12, 0.30, 0.23))
    y = 85
    for line in lines:
        page.insert_text((35, y), line, fontsize=11, color=(0.1, 0.1, 0.1))
        y += 24
    pix = page.get_pixmap(dpi=150)
    pix.save(filepath)
    doc.close()
    print(f"  Created image: {os.path.basename(filepath)}")


print("FormSaathi Test Dataset Generator")
print("=" * 50)
print()

create_pdf(os.path.join(PDF_TEXT_DIR, "nsp_central_2026_synthetic.pdf"),
           NSP_PAGES, "NSP Central Scholarship 2026")

create_pdf(os.path.join(PDF_TEXT_DIR, "haryana_scbc_2026_synthetic.pdf"),
           HARYANA_PAGES, "Haryana SCBC Scholarship 2026")

create_pdf(os.path.join(PDF_TEXT_DIR, "pmay_urban_2026_synthetic.pdf"),
           PMAY_PAGES, "PM Awas Yojana Urban 2026")

create_pdf(os.path.join(PDF_TEXT_DIR, "pmkvy_skill_2026_synthetic.pdf"),
           SKILL_PAGES, "PMKVY Skill Development 2026")

create_scanned_image(
    os.path.join(SCANNED_DIR, "synthetic_income_certificate.png"),
    [
        "OFFICE OF THE TEHSILDAR (SYNTHETIC SAMPLE)",
        "Certificate No: SYN-INC-2026-0042",
        "Applicant Name: Aarav Kumar Sharma",
        "Date of Birth: 15/06/2004",
        "Annual Family Income: Rs. 2,40,000",
        "Valid Until: 31/03/2027",
    ],
    "INCOME CERTIFICATE — SYNTHETIC TEST SAMPLE",
)

create_scanned_image(
    os.path.join(SCANNED_DIR, "synthetic_bonafide_certificate.png"),
    [
        "NATIONAL INSTITUTE OF TECHNOLOGY (SYNTHETIC SAMPLE)",
        "Reference: SYN-BON-2026-118",
        "Student Name: Aarav Kumar Sharma",
        "Date of Birth: 15/06/2004",
        "Course: B.Tech Computer Science (3rd Year)",
        "Academic Session: 2026-27",
    ],
    "BONAFIDE STUDENT CERTIFICATE — SYNTHETIC TEST SAMPLE",
)

print()
print(f"All synthetic PDFs created in: {PDF_TEXT_DIR}")
print(f"All synthetic images created in: {SCANNED_DIR}")
print("These are SYNTHETIC documents — not real government forms.")
