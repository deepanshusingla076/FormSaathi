/**
 * FormSaathi — Printable Document Readiness Dossier
 * Generates a formatted HTML print packet with the student's full profile,
 * scholarship matches, application statuses, and document checklist.
 * Pure client-side — no backend changes required.
 */
import type {
  ApplicantProfile,
  ApplicationDetail,
  DocumentItem,
  ScholarshipRecommendation,
  SessionUser,
} from "@/lib/types";

function esc(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatProfileValue(key: string, value: unknown): string {
  if (value === null || value === undefined) return "Not provided";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (key === "annual_income") return `₹${Number(value).toLocaleString("en-IN")}`;
  if (key === "tenth_percentage" || key === "twelfth_percentage")
    return `${value}%`;
  if (key === "graduation_cgpa") return `${value} / 10.0`;
  return String(value);
}

const PROFILE_LABELS: Record<string, string> = {
  caste_category: "Caste Category",
  gender: "Gender",
  date_of_birth: "Date of Birth",
  state_of_domicile: "State of Domicile",
  annual_income: "Annual Family Income",
  disability_status: "Person with Disability",
  tenth_percentage: "10th Percentage",
  twelfth_percentage: "12th Percentage",
  graduation_cgpa: "Graduation CGPA",
  institution_type: "Institution Type",
  course: "Course / Stream",
  academic_year: "Academic Year",
};

function statusBadge(status: string): string {
  const colorMap: Record<string, string> = {
    LIKELY_ELIGIBLE: "#16a34a",
    LIKELY_INELIGIBLE: "#dc2626",
    NEEDS_REVIEW: "#d97706",
    INCOMPLETE_DATA: "#6b7280",
    DRAFT: "#6b7280",
    IN_PROGRESS: "#2563eb",
    SUBMITTED: "#16a34a",
    CLOSED: "#374151",
    COMPLETED: "#16a34a",
    PENDING: "#d97706",
    PROCESSING: "#2563eb",
    FAILED: "#dc2626",
  };
  const color = colorMap[status] ?? "#6b7280";
  return `<span style="display:inline-block;padding:2px 10px;border-radius:999px;font-size:11px;font-weight:600;background:${color}22;color:${color};border:1px solid ${color}44">${esc(status.replace(/_/g, " "))}</span>`;
}

export interface DossierData {
  user: SessionUser;
  profile: ApplicantProfile | null;
  recommendations: ScholarshipRecommendation[];
  applications: ApplicationDetail[];
  documents: DocumentItem[];
}

export function generateAndPrintDossier(data: DossierData): void {
  const { user, profile, recommendations, applications, documents } = data;
  const generatedAt = new Date().toLocaleString("en-IN", {
    dateStyle: "long",
    timeStyle: "short",
  });

  // ── Profile Section ──────────────────────────────────────────────────────
  const profileRows = profile
    ? Object.entries(PROFILE_LABELS)
        .map(([key, label]) => {
          const val = profile[key as keyof ApplicantProfile];
          return `<tr><td style="padding:7px 12px;font-weight:600;color:#374151;white-space:nowrap;width:200px">${esc(label)}</td><td style="padding:7px 12px;color:#111827">${esc(formatProfileValue(key, val))}</td></tr>`;
        })
        .join("")
    : `<tr><td colspan="2" style="padding:12px;color:#6b7280;font-style:italic">Profile not completed yet.</td></tr>`;

  // ── Scholarships Section ──────────────────────────────────────────────────
  const eligibleScholarships = recommendations.filter(
    (r) => r.overall_status === "LIKELY_ELIGIBLE",
  );
  const scholarshipRows =
    recommendations.length === 0
      ? `<tr><td colspan="4" style="padding:12px;color:#6b7280;font-style:italic">No scholarship recommendations generated yet. Complete your eligibility profile.</td></tr>`
      : recommendations
          .slice(0, 15)
          .map(
            (r) => `
        <tr style="border-top:1px solid #f3f4f6">
          <td style="padding:8px 10px;font-size:12px;font-weight:600;color:#111827">${esc(r.name)}</td>
          <td style="padding:8px 10px;font-size:12px;color:#374151">${esc(r.authority)}</td>
          <td style="padding:8px 10px;font-size:12px;text-align:center">${statusBadge(r.overall_status)}</td>
          <td style="padding:8px 10px;font-size:12px;text-align:center;font-weight:700;color:${r.match_score >= 80 ? "#16a34a" : r.match_score >= 50 ? "#d97706" : "#dc2626"}">${r.match_score}%</td>
        </tr>`,
          )
          .join("");

  // ── Applications Section ──────────────────────────────────────────────────
  const applicationRows =
    applications.length === 0
      ? `<tr><td colspan="4" style="padding:12px;color:#6b7280;font-style:italic">No applications tracked yet.</td></tr>`
      : applications
          .map((app) => {
            const done = Number(app.checklistCompleted ?? 0);
            const total = Number(app.checklistCount ?? 0);
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;
            return `
          <tr style="border-top:1px solid #f3f4f6">
            <td style="padding:8px 10px;font-size:12px;font-weight:600;color:#111827">${esc(app.name)}</td>
            <td style="padding:8px 10px;font-size:12px;color:#374151">${app.deadline ? new Date(app.deadline).toLocaleDateString("en-IN") : "—"}</td>
            <td style="padding:8px 10px;font-size:12px;text-align:center">${statusBadge(app.status)}</td>
            <td style="padding:8px 10px;font-size:12px;color:#374151">${total > 0 ? `${done}/${total} tasks (${pct}%)` : "No checklist"}</td>
          </tr>`;
          })
          .join("");

  // ── Documents Section ─────────────────────────────────────────────────────
  const documentRows =
    documents.length === 0
      ? `<tr><td colspan="3" style="padding:12px;color:#6b7280;font-style:italic">No documents uploaded yet.</td></tr>`
      : documents
          .map(
            (doc) => `
        <tr style="border-top:1px solid #f3f4f6">
          <td style="padding:8px 10px;font-size:12px;font-weight:600;color:#111827;max-width:300px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(doc.originalName)}</td>
          <td style="padding:8px 10px;font-size:12px;color:#374151;text-align:center">${doc.pageCount ?? "—"}</td>
          <td style="padding:8px 10px;font-size:12px;text-align:center">${statusBadge(doc.status)}</td>
        </tr>`,
          )
          .join("");

  // ── Full Checklists ───────────────────────────────────────────────────────
  const checklistSections = applications
    .filter((app) => app.checklist && app.checklist.length > 0)
    .map((app) => {
      const items = app.checklist
        .map(
          (item) =>
            `<li style="padding:5px 0;font-size:12px;color:${item.completed ? "#16a34a" : "#374151"};display:flex;align-items:flex-start;gap:8px">
              <span style="flex-shrink:0;margin-top:1px;font-size:14px">${item.completed ? "✅" : "⬜"}</span>
              <span>${esc(item.title)}</span>
            </li>`,
        )
        .join("");
      const done = app.checklist.filter((i) => i.completed).length;
      return `
        <div style="margin-bottom:20px;padding:16px;background:#f9fafb;border-radius:10px;border:1px solid #e5e7eb">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
            <h4 style="margin:0;font-size:14px;font-weight:700;color:#111827">${esc(app.name)}</h4>
            <span style="font-size:12px;color:#6b7280">${done}/${app.checklist.length} completed</span>
          </div>
          <ul style="list-style:none;padding:0;margin:0">${items}</ul>
        </div>`;
    })
    .join("");

  // ── HTML Template ─────────────────────────────────────────────────────────
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>FormSaathi Dossier — ${esc(user.username)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: 'Segoe UI', system-ui, sans-serif; color: #111827; background: #fff; margin: 0; padding: 0; }
    @media print {
      .no-print { display: none !important; }
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
    .page { max-width: 900px; margin: 0 auto; padding: 32px; }
    .header { display: flex; align-items: flex-start; justify-content: space-between; padding-bottom: 20px; border-bottom: 3px solid #15803d; margin-bottom: 28px; }
    .logo-block h1 { margin: 0; font-size: 26px; font-weight: 800; color: #15803d; letter-spacing: -0.5px; }
    .logo-block p { margin: 4px 0 0; font-size: 12px; color: #6b7280; }
    .meta-block { text-align: right; font-size: 11px; color: #6b7280; }
    .meta-block strong { display: block; font-size: 15px; color: #111827; font-weight: 700; }
    section { margin-bottom: 28px; }
    h2 { font-size: 16px; font-weight: 700; color: #15803d; border-bottom: 1px solid #d1fae5; padding-bottom: 6px; margin: 0 0 14px; text-transform: uppercase; letter-spacing: 0.5px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th { text-align: left; padding: 8px 10px; background: #f0fdf4; color: #15803d; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.4px; }
    .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
    .summary-card { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 10px; padding: 14px 16px; text-align: center; }
    .summary-card .num { font-size: 28px; font-weight: 800; color: #15803d; }
    .summary-card .label { font-size: 11px; color: #6b7280; margin-top: 2px; }
    .print-btn { no-print: true; display: inline-flex; align-items: center; gap: 8px; padding: 10px 24px; background: #15803d; color: #fff; border: none; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; margin-bottom: 24px; }
    .print-btn:hover { background: #166534; }
    .footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #e5e7eb; font-size: 11px; color: #9ca3af; text-align: center; }
  </style>
</head>
<body>
<div class="page">

  <div class="no-print" style="margin-bottom:16px">
    <button class="print-btn" onclick="window.print()">🖨️ Print / Save as PDF</button>
    <span style="font-size:12px;color:#6b7280;margin-left:12px">Use your browser's print dialog → "Save as PDF" for a downloadable copy.</span>
  </div>

  <div class="header">
    <div class="logo-block">
      <h1>FormSaathi</h1>
      <p>Student Scholarship Workspace — Confidential Dossier</p>
    </div>
    <div class="meta-block">
      <strong>${esc(user.username)}</strong>
      ${esc(user.email)}<br/>
      Generated: ${esc(generatedAt)}
    </div>
  </div>

  <!-- Summary Stats -->
  <div class="summary-grid">
    <div class="summary-card">
      <div class="num">${eligibleScholarships.length}</div>
      <div class="label">Eligible Scholarships</div>
    </div>
    <div class="summary-card">
      <div class="num">${applications.length}</div>
      <div class="label">Applications Tracked</div>
    </div>
    <div class="summary-card">
      <div class="num">${documents.filter((d) => d.status === "COMPLETED").length}</div>
      <div class="label">Documents Processed</div>
    </div>
    <div class="summary-card">
      <div class="num" style="color:${applications.flatMap((a) => a.checklist ?? []).filter((i) => !i.completed).length > 0 ? "#d97706" : "#16a34a"}">${applications.flatMap((a) => a.checklist ?? []).filter((i) => !i.completed).length}</div>
      <div class="label">Pending Checklist Tasks</div>
    </div>
  </div>

  <!-- Eligibility Profile -->
  <section>
    <h2>Eligibility Profile</h2>
    <table>
      <tbody>${profileRows}</tbody>
    </table>
  </section>

  <!-- Scholarship Recommendations -->
  <section>
    <h2>Scholarship Recommendations (${recommendations.length} total)</h2>
    <table>
      <thead>
        <tr>
          <th>Scheme Name</th>
          <th>Issuing Authority</th>
          <th>Status</th>
          <th style="text-align:center">Match</th>
        </tr>
      </thead>
      <tbody>${scholarshipRows}</tbody>
    </table>
  </section>

  <!-- Applications -->
  <section>
    <h2>Application Tracker (${applications.length} tracked)</h2>
    <table>
      <thead>
        <tr>
          <th>Application Name</th>
          <th>Deadline</th>
          <th>Status</th>
          <th>Checklist Progress</th>
        </tr>
      </thead>
      <tbody>${applicationRows}</tbody>
    </table>
  </section>

  ${
    checklistSections
      ? `<section>
    <h2>Document Checklists</h2>
    ${checklistSections}
  </section>`
      : ""
  }

  <!-- Documents -->
  <section>
    <h2>Uploaded Documents (${documents.length} total)</h2>
    <table>
      <thead>
        <tr>
          <th>Filename</th>
          <th style="text-align:center">Pages</th>
          <th style="text-align:center">Status</th>
        </tr>
      </thead>
      <tbody>${documentRows}</tbody>
    </table>
  </section>

  <div class="footer">
    This dossier is auto-generated from your FormSaathi private workspace on ${esc(generatedAt)}.
    It is for personal reference only. Always verify eligibility criteria on the official government portals before applying.
    FormSaathi does not guarantee accuracy of AI-generated recommendations.
  </div>

</div>
</body>
</html>`;

  // Open in a new tab and trigger print
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert(
      "Pop-up blocked! Please allow pop-ups for FormSaathi to generate the dossier.",
    );
    return;
  }
  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.focus();
}
