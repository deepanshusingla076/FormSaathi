/*
 * FormSaathi — Confidence Indicator
 * Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
 */
import { cn } from "@/lib/cn";

export function ConfidenceIndicator({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-24 rounded-full bg-stone overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500",
            pct >= 85 ? "bg-success" : pct >= 65 ? "bg-warning" : "bg-danger",
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="font-mono text-xs text-muted">{pct}%</span>
    </div>
  );
}
