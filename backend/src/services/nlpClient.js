/**
 * FormSaathi — NLP Client Service
 * Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
 * All rights reserved.
 *
 * Calls the AI service to extract structured requirements from page text.
 * Non-blocking: NLP failures never prevent document upload from completing.
 */

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:8000";

/**
 * Extract requirements from page text using the NLP service.
 * @param {string} text
 * @param {number} pageNumber
 * @returns {Promise<Array>}
 */
async function extractRequirements(text, pageNumber) {
  try {
    const response = await fetch(`${AI_SERVICE_URL}/nlp/extract-requirements`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, source_page: pageNumber }),
    });
    if (!response.ok) return [];
    const data = await response.json();
    return data.requirements || [];
  } catch {
    return [];
  }
}

module.exports = { extractRequirements };
