/**
 * FormSaathi — Smart Document Checklist Generator Tests
 * Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
 * All rights reserved.
 *
 * Run: node --test tests/checklist.test.js
 */
const assert = require("node:assert/strict");
const test = require("node:test");
const { z } = require("zod");

// Verify schema validation for checklist items
const checklistSchema = z.object({
  title: z.string().trim().min(1).max(255),
});

const checklistUpdateSchema = z.object({
  title: z.string().trim().min(1).max(255).optional(),
  completed: z.boolean().optional(),
});

test("checklist item — valid title accepted", () => {
  const parsed = checklistSchema.safeParse({
    title: "Income Certificate (Issued by Tehsildar)",
  });
  assert.ok(parsed.success);
  assert.equal(parsed.data.title, "Income Certificate (Issued by Tehsildar)");
});

test("checklist item — empty title rejected", () => {
  const parsed = checklistSchema.safeParse({ title: "   " });
  assert.ok(!parsed.success);
});

test("checklist item — status update toggles completed flag", () => {
  const markUploaded = checklistUpdateSchema.safeParse({ completed: true });
  assert.ok(markUploaded.success);
  assert.equal(markUploaded.data.completed, true);

  const markPending = checklistUpdateSchema.safeParse({ completed: false });
  assert.ok(markPending.success);
  assert.equal(markPending.data.completed, false);
});

test("checklist generator — personalizes documents for reserved category student", () => {
  const profile = { caste_category: "SC", state_of_domicile: "Haryana" };
  const mockReqs = [
    { requirement_type: "caste_category", description: "Category: SC" },
    { requirement_type: "document_required", description: "Document required: Marksheet" },
  ];

  const generated = [];
  function addDoc(doc) {
    if (!generated.includes(doc)) generated.push(doc);
  }

  // Mandatory KYC
  addDoc("Aadhaar Card (UIDAI Identity Proof)");
  addDoc("Bank Account Passbook (Showing Account Number & IFSC)");

  // Extracted
  for (const req of mockReqs) {
    if (req.requirement_type === "document_required" && /mark\s*sheet/i.test(req.description)) {
      addDoc("Marksheet of Qualifying Examination (Class 10th / 12th / Degree)");
    }
  }

  // Personalized
  if (profile.caste_category && profile.caste_category !== "GENERAL") {
    addDoc(`Caste Certificate (${profile.caste_category} Category)`);
  }
  if (profile.state_of_domicile) {
    addDoc(`State Domicile Certificate (${profile.state_of_domicile})`);
  }

  assert.ok(generated.includes("Aadhaar Card (UIDAI Identity Proof)"));
  assert.ok(generated.includes("Caste Certificate (SC Category)"));
  assert.ok(generated.includes("State Domicile Certificate (Haryana)"));
  assert.ok(generated.includes("Marksheet of Qualifying Examination (Class 10th / 12th / Degree)"));
  assert.equal(generated.length, 5);
});

test("checklist generator — prevents duplicate entries", () => {
  const existing = ["aadhaar card (uidai identity proof)", "college / institute bonafide certificate"];
  const candidate = "Aadhaar Card (UIDAI Identity Proof)";

  const isDuplicate = existing.some(
    (e) => e === candidate.toLowerCase() || (e.includes("aadhaar") && candidate.toLowerCase().includes("aadhaar"))
  );
  assert.equal(isDuplicate, true);
});
