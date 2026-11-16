# FormSaathi Official Test Dataset – v1

This is a curated source pack for building and testing FormSaathi OCR and later requirement extraction.

## Important status

The official source URLs were researched and verified as official government/authority pages during preparation. This environment could not retrieve the remote PDF binaries directly, so **the PDF files are not bundled in this ZIP**. Run `download_official_files.ps1` on your Windows machine to download the direct PDF sources into this folder. The script checks HTTP success and the PDF file signature before keeping a file.

## Folder layout

```text
FormSaathi_Test_Dataset_v1/
├── pdf-text/                 # Downloaded official PDFs (mostly text-based candidates)
├── pdf-scanned/              # Put genuine scanned PDFs here after checking them
├── images/
│   ├── english/              # JPG/PNG OCR test images
│   └── hindi/                # Hindi JPG/PNG OCR test images
├── expected-output/           # Human-verified OCR and requirement truth files
├── metadata/
│   ├── source_manifest.json
│   ├── source_manifest.csv
│   └── categories.json
├── sources/                   # Save dated HTML/source snapshots or notes here
└── download_official_files.ps1
```

## Recommended first download set

1. FS001 – Haryana POSE Scholarship Guidelines 2026–27 (current-cycle source)
2. FS002 – Haryana POSE Scholarship Guidelines 2025–26 (historical comparison)
3. FS003 – CSSS Guidelines (2024 version; historical extraction test)
4. FS005 – AICTE Pragati/Saksham FAQ (historical FAQ test)
5. FS006 – Disability scholarship guidelines (verify revision/version)

FS004 is an additional category-specific test document.

## Download on Windows

1. Extract this ZIP.
2. Open PowerShell in the extracted folder.
3. Run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\download_official_files.ps1
```

The script downloads the PDFs to `pdf-text`. It does not download application forms or private applicant documents.

## OCR test strategy

- First classify every downloaded PDF: selectable text, scanned image, or mixed.
- Keep original official PDFs unchanged in `pdf-text` or `pdf-scanned`.
- Create JPG/PNG test images by rendering selected pages from the original PDFs. Put those derived page images in `images/` and record the parent PDF and page number in a small manifest.
- Do not label a normal digitally generated PDF as a scanned PDF.
- Do not assume the official PDFs contain Hindi. Collect at least two genuine Hindi official notices from a government portal and record their official URLs and dates.
- For low-quality OCR testing, use a permitted scan that genuinely has blur/skew/low contrast. Do not artificially degrade official evidence and then confuse it with the original.
- Manually review a short passage from every test page and enter it in `expected-output`. OCR output is not its own ground truth.

## Source and licensing discipline

- Prefer official government/authority websites.
- Record authority, official URL, publication date, retrieval date, language, page count, version and licence/reuse terms.
- Public availability does not automatically mean unrestricted reuse. Check website terms and document notices before redistribution or production use.
- Historical guidelines are useful for software testing but must not be used to tell a real applicant what rules currently apply.
- Never place real Aadhaar cards, bank statements, caste certificates, disability certificates or other personal applicant documents in this test dataset.

## Current source links

See `metadata/source_manifest.csv` and `metadata/source_manifest.json`.
