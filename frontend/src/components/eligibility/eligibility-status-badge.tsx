/*
 * FormSaathi — Eligibility Status Badge
 * Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
 */
import { cn } from "@/lib/cn";
import type { EligibilityStatus } from "@/lib/types";

const config: Record<EligibilityStatus, { label: string; className: string }> = {
  LIKELY_ELIGIBLE: {
    label: "Likely Eligible",
    className: "bg-forest-soft text-success border border-success/25",
  },
  LIKELY_INELIGIBLE: {
    label: "Likely Ineligible",
    className: "bg-terracotta-soft text-danger border border-danger/25",
  },
  NEEDS_REVIEW: {
    label: "Needs Review",
    className: "bg-terracotta-soft/50 text-warning border border-warning/25",
  },
  INCOMPLETE_DATA: {
    label: "Incomplete Data",
    className: "bg-stone text-muted border border-stone-strong",
  },
};

export function EligibilityStatusBadge({ status }: { status: EligibilityStatus }) {
  const { label, className } = config[status] ?? config.INCOMPLETE_DATA;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        className,
      )}
    >
      {label}
    </span>
  );
}
