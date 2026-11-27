const express = require("express");
const { z } = require("zod");
const { getPool } = require("../config/db");
const { requireAuth } = require("../middleware/auth");
const { logAudit } = require("../utils/audit");

const router = express.Router();
router.use(requireAuth);

const profileSchema = z.object({
  annual_income: z.number().min(0).max(100000000).nullable().optional(),
  caste_category: z.enum(["GENERAL", "OBC", "SC", "ST", "EWS"]).nullable().optional(),
  disability_status: z.boolean().optional(),
  tenth_percentage: z.number().min(0).max(100).nullable().optional(),
  twelfth_percentage: z.number().min(0).max(100).nullable().optional(),
  graduation_cgpa: z.number().min(0).max(10).nullable().optional(),
  institution_type: z.enum(["GOVERNMENT", "PRIVATE_AIDED", "PRIVATE_UNAIDED"]).nullable().optional(),
  state_of_domicile: z.string().max(60).nullable().optional(),
  date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  course: z.string().max(100).nullable().optional(),
  academic_year: z.string().max(50).nullable().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).nullable().optional(),
});

router.get("/profile", async (request, response, next) => {
  try {
    const [rows] = await getPool().execute(
      "SELECT * FROM applicant_profiles WHERE user_id = ? LIMIT 1",
      [request.user.id],
    );
    response.json({ success: true, data: { profile: rows[0] || null } });
  } catch (error) { next(error); }
});

router.put("/profile", async (request, response, next) => {
  try {
    const payload = profileSchema.parse(request.body);
    const pool = getPool();
    const [existing] = await pool.execute(
      "SELECT id FROM applicant_profiles WHERE user_id = ? LIMIT 1",
      [request.user.id],
    );
    const values = [
      payload.annual_income ?? null,
      payload.caste_category ?? null,
      payload.disability_status ?? false,
      payload.tenth_percentage ?? null,
      payload.twelfth_percentage ?? null,
      payload.graduation_cgpa ?? null,
      payload.institution_type ?? null,
      payload.state_of_domicile ?? null,
      payload.date_of_birth ?? null,
      payload.course ?? null,
      payload.academic_year ?? null,
      payload.gender ?? null,
    ];
    if (existing.length > 0) {
      await pool.execute(
        `UPDATE applicant_profiles SET annual_income=?, caste_category=?,
         disability_status=?, tenth_percentage=?, twelfth_percentage=?,
         graduation_cgpa=?, institution_type=?, state_of_domicile=?,
         date_of_birth=?, course=?, academic_year=?, gender=? WHERE user_id=?`,
        [...values, request.user.id],
      );
    } else {
      await pool.execute(
        `INSERT INTO applicant_profiles (user_id, annual_income, caste_category,
         disability_status, tenth_percentage, twelfth_percentage, graduation_cgpa,
         institution_type, state_of_domicile, date_of_birth, course, academic_year, gender) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [request.user.id, ...values],
      );
    }
    const [updated] = await pool.execute(
      "SELECT * FROM applicant_profiles WHERE user_id = ? LIMIT 1",
      [request.user.id],
    );
    response.json({ success: true, data: { profile: updated[0] } });
  } catch (error) { next(error); }
});

router.get("/requirements", async (request, response, next) => {
  try {
    const [requirements] = await getPool().execute(
      `SELECT er.*, d.original_name AS documentName
       FROM extracted_requirements er
       JOIN documents d ON d.id = er.document_id
       WHERE d.user_id = ?
       ORDER BY er.nlp_confidence DESC, er.created_at DESC`,
      [request.user.id],
    );
    response.json({ success: true, data: { requirements } });
  } catch (error) { next(error); }
});

router.patch("/requirements/:id", async (request, response, next) => {
  try {
    const { review_status } = z.object({
      review_status: z.enum(["CONFIRMED", "NEEDS_REVIEW", "REJECTED"]),
    }).parse(request.body);
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT er.id FROM extracted_requirements er
       JOIN documents d ON d.id = er.document_id
       WHERE er.id = ? AND d.user_id = ? LIMIT 1`,
      [request.params.id, request.user.id],
    );
    if (!rows[0]) {
      return response.status(404).json({ success: false, message: "Requirement not found", errorCode: "REQUIREMENT_NOT_FOUND" });
    }
    await pool.execute("UPDATE extracted_requirements SET review_status = ? WHERE id = ?", [review_status, request.params.id]);
    response.json({ success: true });
  } catch (error) { next(error); }
});

router.post("/evaluate/:applicationId", async (request, response, next) => {
  try {
    const pool = getPool();
    const [apps] = await pool.execute("SELECT id FROM applications WHERE id = ? AND user_id = ? LIMIT 1", [request.params.applicationId, request.user.id]);
    if (!apps[0]) return response.status(404).json({ success: false, message: "Application not found", errorCode: "APPLICATION_NOT_FOUND" });

    const [profiles] = await pool.execute("SELECT * FROM applicant_profiles WHERE user_id = ? LIMIT 1", [request.user.id]);
    if (!profiles[0]) return response.status(400).json({ success: false, message: "Complete your eligibility profile first", errorCode: "PROFILE_INCOMPLETE" });

    const [linkedDocs] = await pool.execute(
      `SELECT ad.document_id
       FROM application_documents ad
       JOIN documents d ON d.id = ad.document_id
       WHERE ad.application_id = ? AND d.user_id = ? AND ad.document_role = 'SOURCE_NOTICE'`,
      [request.params.applicationId, request.user.id],
    );

    let requirements = [];
    if (linkedDocs.length > 0) {
      const docIds = linkedDocs.map((d) => d.document_id);
      const [rows] = await pool.execute(
        `SELECT er.* FROM extracted_requirements er
         JOIN documents d ON d.id = er.document_id
         WHERE d.user_id = ? AND er.document_id IN (${docIds.map(() => "?").join(",")})
           AND er.review_status != 'REJECTED'
         ORDER BY er.nlp_confidence DESC LIMIT 50`,
        [request.user.id, ...docIds],
      );
      requirements = rows;
    } else {
      const [rows] = await pool.execute(
        `SELECT er.* FROM extracted_requirements er JOIN documents d ON d.id = er.document_id
         WHERE d.user_id = ? AND er.review_status != 'REJECTED' ORDER BY er.nlp_confidence DESC LIMIT 50`,
        [request.user.id],
      );
      requirements = rows;
    }

    if (requirements.length === 0) {
      return response.json({ success: true, data: { overall_status: "INCOMPLETE_DATA", message: "No requirements found. Upload an official PDF first.", requirement_results: [], summary: { meets: 0, fails: 0, needs_review: 0, total: 0 }, disclaimer: "Upload a scheme or scholarship PDF to extract requirements." } });
    }

    const profile = profiles[0];
    const age = profile.date_of_birth ? Math.floor((Date.now() - new Date(profile.date_of_birth).getTime()) / (365.25 * 24 * 3600000)) : null;
    const aiPayload = {
      requirements: requirements.map((r) => ({
        requirement_type: r.requirement_type,
        operator: r.operator,
        required_value: r.required_value ? parseFloat(r.required_value) : null,
        required_text: r.description || null,
        unit: r.unit,
        source_page: r.page_number,
        source_text: r.source_text,
      })),
      profile: {
        annual_income: profile.annual_income ? parseFloat(profile.annual_income) : null,
        caste_category: profile.caste_category,
        disability_status: Boolean(profile.disability_status),
        tenth_percentage: profile.tenth_percentage ? parseFloat(profile.tenth_percentage) : null,
        twelfth_percentage: profile.twelfth_percentage ? parseFloat(profile.twelfth_percentage) : null,
        graduation_cgpa: profile.graduation_cgpa ? parseFloat(profile.graduation_cgpa) : null,
        age,
        state_of_domicile: profile.state_of_domicile,
        course: profile.course || null,
        academic_year: profile.academic_year || null,
        gender: profile.gender || null,
      },
    };

    const aiResponse = await fetch(`${process.env.AI_SERVICE_URL || "http://localhost:8000"}/eligibility/evaluate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(aiPayload) });
    if (!aiResponse.ok) { const error = new Error("Eligibility service unavailable"); error.statusCode = 503; throw error; }
    const evaluation = await aiResponse.json();

    // Persist evaluation result and per-requirement outcomes
    try {
      const [insertResult] = await pool.execute(
        `INSERT INTO eligibility_results (user_id, application_id, overall_status)
         VALUES (?, ?, ?)`,
        [request.user.id, request.params.applicationId, evaluation.overall_status || "NEEDS_REVIEW"],
      );
      const evaluationId = insertResult.insertId;
      const resultsList = Array.isArray(evaluation.requirement_results)
        ? evaluation.requirement_results
        : [];
      for (let i = 0; i < resultsList.length && i < requirements.length; i++) {
        const reqResult = resultsList[i];
        const sourceReq = requirements[i];
        await pool.execute(
          `INSERT INTO eligibility_requirement_results
           (eligibility_result_id, requirement_id, status, user_value, threshold, evidence_page, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            evaluationId,
            sourceReq.id,
            reqResult.status || "NEEDS_REVIEW",
            reqResult.user_value !== undefined && reqResult.user_value !== null ? String(reqResult.user_value) : null,
            reqResult.threshold !== undefined && reqResult.threshold !== null ? String(reqResult.threshold) : null,
            reqResult.evidence_page ?? sourceReq.page_number ?? null,
            reqResult.notes || null,
          ],
        );
      }
      evaluation.evaluation_id = evaluationId;
      void logAudit({
        userId: request.user.id,
        action: "ELIGIBILITY_EVALUATE",
        resourceType: "application",
        resourceId: Number(request.params.applicationId),
        request,
        metadata: { overall_status: evaluation.overall_status },
      });
    } catch (persistError) {
      console.error("Failed to persist eligibility result:", persistError.message);
    }

    response.json({ success: true, data: evaluation });
  } catch (error) { next(error); }
});

router.get("/evaluate/:applicationId/history", async (request, response, next) => {
  try {
    const pool = getPool();
    const [apps] = await pool.execute(
      "SELECT id FROM applications WHERE id = ? AND user_id = ? LIMIT 1",
      [request.params.applicationId, request.user.id],
    );
    if (!apps[0]) {
      return response.status(404).json({
        success: false,
        message: "Application not found",
        errorCode: "APPLICATION_NOT_FOUND",
      });
    }
    const [history] = await pool.execute(
      `SELECT id, overall_status AS overallStatus, evaluated_at AS evaluatedAt
       FROM eligibility_results
       WHERE application_id = ? AND user_id = ?
       ORDER BY evaluated_at DESC
       LIMIT 20`,
      [request.params.applicationId, request.user.id],
    );
    response.json({ success: true, data: { history } });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
