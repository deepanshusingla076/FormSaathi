const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:8000";

// Calls AI service to extract structured requirements from page text.
// NLP failures are silenced — never block document upload.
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
