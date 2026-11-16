"use client";

import {
  AlertTriangle,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Sparkles,
  XCircle,
} from "lucide-react";
import { EligibilityStatusBadge } from "@/components/eligibility/eligibility-status-badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import type { ScholarshipRecommendation } from "@/lib/types";

interface ScholarshipCardProps {
  scholarship: ScholarshipRecommendation;
  onViewDetails: (scholarship: ScholarshipRecommendation) => void;
  onTrack?: (scholarship: ScholarshipRecommendation) => void;
  isTracked?: boolean;
  isTracking?: boolean;
}

export function ScholarshipCard({
  scholarship,
  onViewDetails,
  onTrack,
  isTracked = false,
  isTracking = false,
}: ScholarshipCardProps) {
  const isHighMatch = scholarship.match_score >= 80;
  const isMedMatch = scholarship.match_score >= 50 && scholarship.match_score < 80;

  const scoreBadgeStyle = isHighMatch
    ? "border-forest/40 bg-forest-soft text-forest"
    : isMedMatch
    ? "border-amber-300 bg-amber-50 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
    : "border-danger/30 bg-danger/10 text-danger";

  // Deadline status display
  let deadlineText = "No deadline";
  let deadlineStyle = "text-muted border-stone bg-paper";
  if (scholarship.deadline) {
    if (scholarship.days_remaining !== null) {
      if (scholarship.days_remaining < 0) {
        deadlineText = "Deadline passed";
        deadlineStyle = "text-muted border-stone bg-paper line-through";
      } else if (scholarship.days_remaining === 0) {
        deadlineText = "Closing today";
        deadlineStyle = "text-danger border-danger/40 bg-danger/10 font-medium";
      } else if (scholarship.days_remaining <= 10) {
        deadlineText = `Closing in ${scholarship.days_remaining}d`;
        deadlineStyle = "text-danger border-danger/40 bg-danger/10 font-medium";
      } else {
        deadlineText = `${scholarship.days_remaining} days left`;
        deadlineStyle = "text-forest border-forest/30 bg-forest-soft font-medium";
      }
    } else {
      deadlineText = formatDate(scholarship.deadline);
    }
  }

  return (
    <article className="flex flex-col justify-between rounded-xl border border-stone bg-paper p-5 shadow-sm hover:border-forest/50 transition-all">
      {/* Top Header: Code, Badges & Match Score */}
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="font-mono text-xs text-muted uppercase tracking-wider">
              {scholarship.code}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <EligibilityStatusBadge status={scholarship.overall_status} />
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs ${deadlineStyle}`}
              >
                <Clock className="h-3 w-3" />
                {deadlineText}
              </span>
            </div>
          </div>

          {/* Match Gauge */}
          <div
            className={`flex flex-col items-center justify-center rounded-xl border px-3 py-1.5 shrink-0 ${scoreBadgeStyle}`}
            title="Automated match score based on your profile and official criteria"
          >
            <div className="flex items-center gap-1">
              <Sparkles className="h-3 w-3" />
              <span className="font-display text-lg font-bold">
                {scholarship.match_score}%
              </span>
            </div>
            <span className="text-[10px] uppercase tracking-wider font-semibold opacity-80">
              Match
            </span>
          </div>
        </div>

        {/* Scheme Name & Authority */}
        <h3 className="mt-3 font-display text-xl leading-snug text-ink line-clamp-2">
          {scholarship.name}
        </h3>
        <p className="mt-1 text-xs text-muted line-clamp-1">{scholarship.authority}</p>

        {/* Benefits Pill */}
        <div className="mt-3 rounded-lg border border-stone bg-cream/50 p-2.5 text-xs text-ink-soft line-clamp-2">
          <strong className="text-ink font-semibold">Benefits: </strong>
          {scholarship.benefits}
        </div>

        {/* Key Matching Reasons & Failed Conditions */}
        <div className="mt-3.5 space-y-1.5">
          {scholarship.failed_conditions.length > 0 ? (
            <div className="space-y-1">
              {scholarship.failed_conditions.slice(0, 2).map((fail, i) => (
                <div key={i} className="flex items-start gap-1.5 text-xs text-danger">
                  <XCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                  <span className="line-clamp-1">{fail}</span>
                </div>
              ))}
            </div>
          ) : scholarship.reasons.length > 0 ? (
            <div className="space-y-1">
              {scholarship.reasons.slice(0, 2).map((reason, i) => (
                <div key={i} className="flex items-start gap-1.5 text-xs text-forest">
                  <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                  <span className="line-clamp-1">{reason}</span>
                </div>
              ))}
            </div>
          ) : scholarship.missing_info.length > 0 ? (
            <div className="flex items-start gap-1.5 text-xs text-amber-700 dark:text-amber-400">
              <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
              <span className="line-clamp-1">{scholarship.missing_info[0]}</span>
            </div>
          ) : null}
        </div>

        {/* Missing Documents Preview (if any) */}
        {scholarship.required_documents.length > 0 && (
          <div className="mt-3 flex items-center gap-1 text-[11px] text-muted">
            <FileText className="h-3.5 w-3.5 shrink-0 text-muted" />
            <span className="truncate">
              Requires {scholarship.required_documents.slice(0, 2).join(", ")}
              {scholarship.required_documents.length > 2
                ? ` +${scholarship.required_documents.length - 2} more`
                : ""}
            </span>
          </div>
        )}
      </div>

      {/* Card Actions */}
      <div className="mt-5 pt-3.5 border-t border-stone flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          className="gap-1.5 text-xs flex-1 min-w-[100px]"
          onClick={() => onViewDetails(scholarship)}
        >
          <Eye className="h-3.5 w-3.5" />
          View Details
        </Button>

        {onTrack ? (
          <Button
            variant={isTracked ? "ghost" : "secondary"}
            size="sm"
            disabled={isTracked || isTracking}
            className={`gap-1.5 text-xs flex-1 min-w-[110px] ${
              isTracked
                ? "border-forest/40 bg-forest-soft/50 text-forest"
                : "border-stone hover:bg-stone/60"
            }`}
            onClick={() => onTrack(scholarship)}
          >
            {isTracked ? (
              <>
                <BookmarkCheck className="h-3.5 w-3.5 text-forest" />
                Tracked
              </>
            ) : (
              <>
                <Bookmark className="h-3.5 w-3.5" />
                {isTracking ? "Adding..." : "Track"}
              </>
            )}
          </Button>
        ) : null}

        <a
          href={scholarship.official_portal_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1 rounded-lg bg-forest px-3 py-1.5 text-xs font-medium text-cream hover:bg-forest/90 transition-colors flex-1 min-w-[100px] text-center"
        >
          Apply Now
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </article>
  );
}
