import fitz
from fastapi import FastAPI, File, HTTPException, UploadFile

app = FastAPI(title="FormSaathi AI Services")


@app.get("/health")
def health() -> dict[str, str]:
    return {
        "service": "formsaathi-ai-services",
        "status": "running",
    }


@app.post("/extract-text")
async def extract_text(file: UploadFile = File(...)) -> dict:
    filename = file.filename or ""

    if not filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported",
        )

    contents = await file.read()

    try:
        document = fitz.open(stream=contents, filetype="pdf")
    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is not a readable PDF",
        ) from error

    pages = []
    try:
        for page_number, page in enumerate(document, start=1):
            pages.append(
                {
                    "page": page_number,
                    "text": page.get_text("text"),
                }
            )
    finally:
        document.close()

    return {
        "filename": filename,
        "pageCount": len(pages),
        "pages": pages,
    }
