"use client";

import { useEffect } from "react";
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  FileText,
  HelpCircle,
  Info,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { EligibilityStatusBadge } from "@/components/eligibility/eligibility-status-badge";
import { formatDate } from "@/lib/format";
import type { ScholarshipRecommendation } from "@/lib/types";

interface RecommendationModalProps {
  scholarship: ScholarshipRecommendation | null;
  onClose: () => void;
  onTrack?: (scholarship: ScholarshipRecommendation) => void;
  isTracked?: boolean;
  isTracking?: boolean;
}

export function RecommendationModal({
  scholarship,
  onClose,
  onTrack,
  isTracked = false,
  isTracking = false,
}: RecommendationModalProps) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  if (!scholarship) return null;

  const scoreColor =
    scholarship.match_score >= 80
      ? "text-forest border-forest bg-forest-soft/30"
      : scholarship.match_score >= 50
      ? "text-amber-700 border-amber-300 bg-amber-50 dark:bg-amber-950/20"
      : "text-danger border-danger/30 bg-danger/10";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative flex flex-col w-full max-w-3xl max-h-[90vh] bg-paper border border-stone rounded-2xl shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between p-6 border-b border-stone bg-cream/50">
          <div className="space-y-1 pr-6">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-muted uppercase tracking-wider">
                {scholarship.code}
              </span>
              <EligibilityStatusBadge status={scholarship.overall_status} />
            </div>
            <h2 className="font-display text-2xl leading-tight text-ink">
              {scholarship.name}
            </h2>
            <p className="text-xs text-muted">{scholarship.authority}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-muted hover:text-ink rounded-lg hover:bg-stone transition-colors"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Content Scroll Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Match Score & Key Summary Bar */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className={`p-4 rounded-xl border flex flex-col justify-between ${scoreColor}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider">Match Score</span>
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="font-display text-3xl font-bold">{scholarship.match_score}%</span>
                <span className="text-xs text-muted">compatibility</span>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-stone bg-cream/40 flex flex-col justify-between">
              <div className="flex items-center justify-between text-muted">
                <span className="text-xs font-medium uppercase tracking-wider">Deadline</span>
                <Clock className="h-4 w-4" />
              </div>
              <div className="mt-2">
                <p className="text-sm font-semibold text-ink">
                  {formatDate(scholarship.deadline)}
                </p>
                <p className="text-xs text-muted">
                  {scholarship.days_remaining !== null
                    ? scholarship.days_remaining < 0
                      ? "Deadline closed"
                      : scholarship.days_remaining === 0
                      ? "Closing today"
                      : `${scholarship.days_remaining} days remaining`
                    : "No deadline specified"}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-stone bg-cream/40 flex flex-col justify-between">
              <div className="flex items-center justify-between text-muted">
                <span className="text-xs font-medium uppercase tracking-wider">Eligible Stream</span>
                <FileCheck2 className="h-4 w-4" />
              </div>
              <div className="mt-2">
                <p className="text-xs font-medium line-clamp-2 text-ink">
                  {scholarship.eligible_courses || "All recognised disciplines"}
                </p>
              </div>
            </div>
          </div>

          {/* Scheme Benefits */}
          <div className="rounded-xl border border-stone bg-forest-soft/20 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-forest">
              Scholarship Financial Benefits
            </h3>
            <p className="mt-1 text-sm text-ink-soft leading-relaxed">
              {scholarship.benefits}
            </p>
          </div>

          {/* Failed Conditions Callout (if any) */}
          {scholarship.failed_conditions.length > 0 && (
            <div className="rounded-xl border border-danger/40 bg-danger/10 p-4 space-y-2">
              <div className="flex items-center gap-2 text-danger font-medium text-sm">
                <XCircle className="h-4 w-4" />
                <span>Eligibility Disqualifications ({scholarship.failed_conditions.length})</span>
              </div>
              <ul className="list-disc list-inside text-xs text-danger space-y-1 pl-1">
                {scholarship.failed_conditions.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Missing Info Callout (if any) */}
          {scholarship.missing_info.length > 0 && (
            <div className="rounded-xl border border-amber-300 bg-amber-50/60 dark:bg-amber-950/20 p-4 space-y-2">
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-400 font-medium text-sm">
                <AlertTriangle className="h-4 w-4" />
                <span>Information Needed to Confirm Eligibility</span>
              </div>
              <ul className="list-disc list-inside text-xs text-amber-900 dark:text-amber-300 space-y-1 pl-1">
                {scholarship.missing_info.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Criterion-by-Criterion Evaluation Audit Table */}
          <div className="space-y-3">
            <h3 className="font-display text-lg">Criterion Breakdown & Verification</h3>
            <div className="border border-stone rounded-xl overflow-hidden divide-y divide-stone bg-paper text-sm">
              {scholarship.criteria.map((criterion) => {
                let statusBadge = (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-stone text-muted">
                    <HelpCircle className="h-3 w-3" /> Not Checked
                  </span>
                );
                if (criterion.status === "MEETS") {
                  statusBadge = (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-forest-soft text-forest">
                      <CheckCircle2 className="h-3 w-3" /> Satisfied
                    </span>
                  );
                } else if (criterion.status === "FAILS") {
                  statusBadge = (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-danger/10 text-danger">
                      <XCircle className="h-3 w-3" /> Failed
                    </span>
                  );
                } else if (criterion.status === "NEEDS_REVIEW") {
                  statusBadge = (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                      <AlertTriangle className="h-3 w-3" /> Needs Review
                    </span>
                  );
                }

                return (
                  <div key={criterion.id} className="p-3.5 space-y-1 hover:bg-cream/40 transition-colors">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium text-ink text-sm">{criterion.description}</p>
                      {statusBadge}
                    </div>
                    <p className="text-xs text-muted">{criterion.notes}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mandatory Documents Checklist */}
          {scholarship.required_documents.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-display text-lg">Required Application Documents</h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {scholarship.required_documents.map((doc, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2.5 p-3 rounded-lg border border-stone bg-cream/30 text-xs font-medium"
                  >
                    <FileText className="h-4 w-4 text-forest shrink-0" />
                    <span className="truncate">{doc}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Legal Safety Disclaimer */}
          <div className="p-4 rounded-xl border border-stone bg-cream text-xs text-muted flex gap-2.5 leading-relaxed">
            <Info className="h-4 w-4 text-muted shrink-0 mt-0.5" />
            <p>
              <strong>FormSaathi Advisory Notice:</strong> Match scores and eligibility determinations are
              automated decision aids based on scheme rules and student-provided data. They do NOT guarantee
              scholarship sanction or approval. Final selection and disbursement are governed by the respective
              competent authorities upon official document verification.
            </p>
          </div>
        </div>

        {/* Modal Footer with Actions */}
        <div className="flex items-center justify-between p-4 border-t border-stone bg-cream/30">
          {scholarship.guidelines_url ? (
            <a
              href={scholarship.guidelines_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-forest transition-colors"
            >
              <FileText className="h-3.5 w-3.5" />
              Download Official Guidelines PDF
            </a>
          ) : (
            <span />
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
            {onTrack ? (
              <Button
                variant={isTracked ? "ghost" : "secondary"}
                size="sm"
                disabled={isTracked || isTracking}
                className={`gap-1.5 text-xs ${
                  isTracked
                    ? "border-forest/40 bg-forest-soft text-forest"
                    : "border-stone hover:bg-stone/60"
                }`}
                onClick={() => onTrack(scholarship)}
              >
                {isTracked ? (
                  <>
                    <BookmarkCheck className="h-3.5 w-3.5 text-forest" />
                    Tracked in Applications
                  </>
                ) : (
                  <>
                    <Bookmark className="h-3.5 w-3.5" />
                    {isTracking ? "Adding..." : "Track in Applications"}
                  </>
                )}
              </Button>
            ) : null}
            <a
              href={scholarship.official_portal_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-forest px-4 py-2 text-sm font-medium text-cream hover:bg-forest/90 transition-colors"
            >
              Apply on Official Portal
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
