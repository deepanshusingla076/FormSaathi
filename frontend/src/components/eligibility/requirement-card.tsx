/*
 * FormSaathi — Requirement Card Component
 * Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
 */
"use client";

import { CheckCircle2, XCircle, AlertCircle, HelpCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import type { RequirementResult, ExtractedRequirement } from "@/lib/types";

type Props = {
  requirement: ExtractedRequirement;
  result?: RequirementResult;
  onReview?: (id: number, status: "CONFIRMED" | "REJECTED") => void;
};

const statusIcons = {
  MEETS: <CheckCircle2 className="h-4 w-4 text-success" />,
  FAILS: <XCircle className="h-4 w-4 text-danger" />,
  NEEDS_REVIEW: <AlertCircle className="h-4 w-4 text-warning" />,
  NOT_CHECKED: <HelpCircle className="h-4 w-4 text-muted" />,
};

const typeLabels: Record<string, string> = {
  income_limit: "Income Limit",
  percentage_threshold: "Academic %",
  cgpa_threshold: "CGPA",
  caste_category: "Category",
  document_required: "Document",
  age_limit: "Age Limit",
  deadline: "Deadline",
  domicile_requirement: "Domicile",
  poverty_line_status: "BPL/APL",
  occupation_requirement: "Occupation",
};

export function RequirementCard({ requirement, result, onReview }: Props) {
  const confidence = Math.round(requirement.nlp_confidence * 100);
  const isNeedsReview = requirement.review_status === "NEEDS_REVIEW";

  return (
    <article
      className={cn(
        "rounded-xl border p-4 transition-shadow hover:shadow-lift",
        result?.status === "MEETS" && "border-success/30 bg-forest-soft/30",
        result?.status === "FAILS" && "border-danger/30 bg-terracotta-soft/30",
        !result && "border-stone bg-cream",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2 min-w-0">
          {result
            ? statusIcons[result.status]
            : <HelpCircle className="h-4 w-4 text-muted mt-0.5 shrink-0" />}
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">
              {typeLabels[requirement.requirement_type] ?? requirement.requirement_type}
            </p>
            <p className="mt-0.5 text-sm text-ink font-medium">
              {requirement.description}
            </p>
          </div>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-xs font-mono",
            confidence >= 85
              ? "bg-forest-soft text-success"
              : "bg-terracotta-soft text-warning",
          )}
        >
          {confidence}%
        </span>
      </div>

      <blockquote className="mt-3 border-l-2 border-stone-strong pl-3 font-mono text-xs leading-5 text-muted line-clamp-2">
        {requirement.source_text}
      </blockquote>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted">
          Page {requirement.page_number} · {requirement.documentName}
        </p>

        {isNeedsReview && onReview && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onReview(requirement.id, "CONFIRMED")}
              className="rounded-md bg-forest-soft px-2.5 py-1 text-xs font-medium text-success hover:bg-forest-soft/70 transition-colors"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => onReview(requirement.id, "REJECTED")}
              className="rounded-md bg-terracotta-soft px-2.5 py-1 text-xs font-medium text-danger hover:bg-terracotta-soft/70 transition-colors"
            >
              Reject
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
