import sourceManifest from "@/data/source-manifest.json";
import type { SourceRecord } from "@/lib/types";

export const SOURCE_CATALOG = sourceManifest as SourceRecord[];

export const SOURCE_CATEGORIES = [
  "All",
  "Haryana",
  "National Scholarship Portal",
  "Central ministries",
  "AICTE",
  "Web directories",
] as const;

export type SourceCategory = (typeof SOURCE_CATEGORIES)[number];

export function isHistoricalSource(source: SourceRecord) {
  return /historical|older faq|not current/i.test(source.status_note);
}

export function isWebDirectory(source: SourceRecord) {
  return source.suggested_folder === "sources";
}

export function sourceCategory(source: SourceRecord): Exclude<SourceCategory, "All"> {
  if (isWebDirectory(source) && /National Scholarship Portal/i.test(source.authority)) {
    return "National Scholarship Portal";
  }
  if (isWebDirectory(source)) {
    return "Web directories";
  }
  if (/AICTE|All India Council/i.test(source.authority)) {
    return "AICTE";
  }
  if (/Haryana/i.test(source.authority)) {
    return "Haryana";
  }
  if (/National Scholarship Portal/i.test(source.authority)) {
    return "National Scholarship Portal";
  }
  return "Central ministries";
}

export function filterSources(
  query: string,
  category: SourceCategory,
): SourceRecord[] {
  const needle = query.trim().toLowerCase();
  return SOURCE_CATALOG.filter((source) => {
    const matchesCategory =
      category === "All" || sourceCategory(source) === category;
    if (!matchesCategory) return false;
    if (!needle) return true;
    return [source.title, source.authority, source.id, source.use]
      .join(" ")
      .toLowerCase()
      .includes(needle);
  });
}
