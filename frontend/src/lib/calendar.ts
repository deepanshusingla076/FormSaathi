/**
 * FormSaathi — Calendar (.ics) Generation Utility
 * Generates standard iCalendar files for scholarship application deadlines.
 */
import type { ScholarshipRecommendation } from "@/lib/types";

export function exportScholarshipsToIcs(scholarships: ScholarshipRecommendation[]): void {
  const activeWithDeadlines = scholarships.filter((s) => s.deadline);
  if (activeWithDeadlines.length === 0) return;

  const now = new Date();
  const timestamp = now.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  const icsContent = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//FormSaathi//Scholarship Deadlines//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:FormSaathi Scholarship Deadlines",
  ];

  for (const item of activeWithDeadlines) {
    if (!item.deadline) continue;
    const deadlineDate = new Date(item.deadline);
    const dateStr = deadlineDate.toISOString().replace(/[-:]/g, "").split(".")[0].slice(0, 8);

    const uid = `formsaathi-${item.code}-${dateStr}@formsaathi.com`;
    const summary = `Deadline: ${item.name}`;
    const description = `Scholarship: ${item.name}\\nAuthority: ${item.authority}\\nMatch Score: ${item.match_score}%\\nOfficial Portal: ${item.official_portal_url}\\n\\nOrganized via FormSaathi.`;

    icsContent.push(
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${timestamp}`,
      `DTSTART;VALUE=DATE:${dateStr}`,
      `DTEND;VALUE=DATE:${dateStr}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${description}`,
      `URL:${item.official_portal_url}`,
      "STATUS:CONFIRMED",
      "BEGIN:VALARM",
      "TRIGGER:-P7D",
      "ACTION:DISPLAY",
      "DESCRIPTION:Scholarship deadline approaching in 7 days",
      "END:VALARM",
      "BEGIN:VALARM",
      "TRIGGER:-P2D",
      "ACTION:DISPLAY",
      "DESCRIPTION:Scholarship deadline approaching in 2 days",
      "END:VALARM",
      "END:VEVENT",
    );
  }

  icsContent.push("END:VCALENDAR");

  const blob = new Blob([icsContent.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `formsaathi-scholarship-deadlines-${new Date().toISOString().slice(0, 10)}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
