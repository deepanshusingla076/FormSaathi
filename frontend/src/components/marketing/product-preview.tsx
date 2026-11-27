"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, FileText, ShieldCheck, Sparkles, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";

type TabId = "summary" | "gaps" | "eligibility";

const tabs: { id: TabId; label: string }[] = [
  { id: "summary", label: "AI Summary" },
  { id: "gaps", label: "Gap Check" },
  { id: "eligibility", label: "Eligibility" },
];

export function ProductPreview() {
  const [activeTab, setActiveTab] = useState<TabId>("summary");

  return (
    <div className="relative">
      {/* Subtle ambient glow behind preview */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-tr from-forest/15 via-transparent to-terracotta/15 blur-2xl"
      />
      <div className="overflow-hidden rounded-2xl border border-stone bg-cream shadow-lift-hover">
        {/* Browser chrome */}
        <div className="flex items-center justify-between border-b border-stone bg-paper px-4 py-3">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-danger/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-warning/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-success/70" />
          </div>
          <span className="rounded-md border border-stone bg-cream px-3 py-0.5 font-mono text-[11px] text-muted">
            formsaathi.app/workspace
          </span>
          <Badge tone="forest">● Grounded</Badge>
        </div>

        {/* Interactive tab switcher */}
        <div className="flex items-center gap-1 border-b border-stone bg-paper/60 px-4 py-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                activeTab === tab.id
                  ? "bg-forest text-cream shadow-sm"
                  : "text-muted hover:bg-stone/70 hover:text-ink",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content area */}
        <div className="p-5">
          {activeTab === "summary" && (
            <div className="animate-rise space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                    Official Notice · 4 pages
                  </p>
                  <h3 className="mt-0.5 font-display text-lg font-semibold">
                    Central Sector Scholarship 2026-27
                  </h3>
                </div>
                <Badge tone="forest">PDF + OCR</Badge>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "Extracted rules", value: "9" },
                  { label: "Docs needed", value: "6" },
                  { label: "Readiness", value: "84%" },
                ].map(({ label, value }) => (
                  <div key={label} className="rounded-xl border border-stone bg-paper p-2.5 text-center">
                    <p className="font-display text-lg font-bold text-forest">{value}</p>
                    <p className="text-[11px] text-muted">{label}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-forest/25 bg-forest-soft p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-forest">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Gemini AI Explanation · Cited</span>
                </div>
                <p className="mt-1.5 text-xs leading-5 text-ink-soft">
                  &ldquo;Annual family income must not exceed{" "}
                  <span className="font-semibold text-ink">₹4.5 lakh</span>{" "}
                  <span className="rounded bg-cream px-1 py-0.5 font-mono text-[10px] text-forest">[Page 2]</span>.
                  Minimum 80th percentile in Class XII is required{" "}
                  <span className="rounded bg-cream px-1 py-0.5 font-mono text-[10px] text-forest">[Page 1]</span>.&rdquo;
                </p>
              </div>
            </div>
          )}

          {activeTab === "gaps" && (
            <div className="animate-rise space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-ink">Supporting Document Gaps</p>
                <span className="font-mono text-[11px] text-muted">3 of 4 matched</span>
              </div>
              {[
                { name: "Aadhaar Card", status: "AVAILABLE", page: "Page 3", icon: CheckCircle2, tone: "text-success bg-terracotta-soft" },
                { name: "Income Certificate", status: "EXPIRED", page: "Page 2", icon: AlertTriangle, tone: "text-warning bg-amber-50 dark:bg-amber-950/40" },
                { name: "Bonafide Certificate", status: "MISSING", page: "Page 3", icon: XCircle, tone: "text-danger bg-red-50 dark:bg-red-950/40" },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.name} className="flex items-center justify-between rounded-xl border border-stone bg-paper px-3.5 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <FileText className="h-4 w-4 text-muted" />
                      <div>
                        <p className="text-xs font-semibold text-ink">{item.name}</p>
                        <p className="text-[11px] text-muted">Required on {item.page}</p>
                      </div>
                    </div>
                    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold", item.tone)}>
                      <Icon className="h-3 w-3" />
                      {item.status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === "eligibility" && (
            <div className="animate-rise space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-forest" />
                  <p className="text-xs font-semibold text-ink">Rule-Based Profile Match</p>
                </div>
                <Badge tone="forest">Likely Eligible</Badge>
              </div>
              {[
                { rule: "Family Income ≤ ₹4.5L", user: "₹2.2L declared", ok: true, page: "[Page 2]" },
                { rule: "Class XII Marks ≥ 80%", user: "86.4% verified", ok: true, page: "[Page 1]" },
                { rule: "Deadline: 31 Dec 2026", user: "34 days left", ok: true, page: "[Page 4]" },
              ].map((row) => (
                <div key={row.rule} className="flex items-center justify-between rounded-xl border border-stone bg-paper px-3.5 py-2.5">
                  <div>
                    <p className="text-xs font-semibold text-ink">{row.rule}</p>
                    <p className="text-[11px] text-muted">{row.user} · <span className="font-mono text-forest">{row.page}</span></p>
                  </div>
                  <span className="rounded-full bg-terracotta-soft px-2.5 py-0.5 text-[10px] font-bold text-terracotta">
                    PASS
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
