USE formsaathi;

ALTER TABLE document_pages
    ADD COLUMN extraction_method ENUM('TEXT', 'OCR') NOT NULL DEFAULT 'TEXT'
        AFTER extracted_text,
    ADD COLUMN ocr_confidence DECIMAL(5, 3) NULL
        AFTER extraction_method;
