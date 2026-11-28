"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, FileText, ShieldCheck, Sparkles, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";

type TabId = "summary" | "gaps" | "eligibility";

const tabs: { id: TabId; label: string }[] = [
  { id: "summary", label: "Clause Summary" },
  { id: "gaps", label: "Document Audit" },
  { id: "eligibility", label: "Rule Match" },
];

export function ProductPreview() {
  const [activeTab, setActiveTab] = useState<TabId>("summary");

  return (
    <div className="relative">
      <div className="overflow-hidden rounded-2xl border border-stone-strong bg-cream shadow-lift-hover">
        <div className="tricolor-rule h-[2px] w-full" aria-hidden />
        {/* Archival window bar */}
        <div className="flex items-center justify-between border-b border-stone bg-paper px-4 py-3">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-stone-strong" />
            <span className="h-2.5 w-2.5 rounded-full bg-stone-strong" />
            <span className="h-2.5 w-2.5 rounded-full bg-stone-strong" />
          </div>
          <span className="rounded-md border border-stone bg-cream px-3 py-0.5 font-mono text-[11px] text-muted">
            desk.formsaathi.in / dossier-04
          </span>
          <Badge tone="forest">Cited</Badge>
        </div>

        {/* Interactive tab switcher */}
        <div className="flex items-center gap-1 border-b border-stone bg-paper/70 px-4 py-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                activeTab === tab.id
                  ? "bg-forest text-[#faf8f3] shadow-xs dark:bg-[#196575]"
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
                  <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
                    Primary Gazette · 4 Pages
                  </p>
                  <h3 className="mt-0.5 font-display text-lg font-bold text-ink">
                    Central Sector Scholarship 2026-27
                  </h3>
                </div>
                <Badge tone="forest">Verified Text</Badge>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "Clauses found", value: "9" },
                  { label: "Enclosures", value: "6" },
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
                  <span>Grounded Clause Explanation</span>
                </div>
                <p className="mt-1.5 text-xs leading-5 text-ink-soft">
                  &ldquo;Parental income from all sources shall not exceed{" "}
                  <span className="font-semibold text-ink">₹4.5 lakh per annum</span>{" "}
                  <span className="rounded bg-cream px-1 py-0.5 font-mono text-[10px] text-forest">[Page 2]</span>.
                  Applicants above the 80th percentile in Class XII qualify{" "}
                  <span className="rounded bg-cream px-1 py-0.5 font-mono text-[10px] text-forest">[Page 1]</span>.&rdquo;
                </p>
              </div>
            </div>
          )}

          {activeTab === "gaps" && (
            <div className="animate-rise space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-ink">Mandatory Enclosures Audit</p>
                <span className="font-mono text-[11px] text-muted">Clause 4.1</span>
              </div>
              {[
                { name: "Aadhaar Identity", status: "AVAILABLE", page: "Page 3", icon: CheckCircle2, tone: "text-success bg-forest-soft" },
                { name: "Income Certificate", status: "EXPIRED", page: "Page 2", icon: AlertTriangle, tone: "text-terracotta bg-terracotta-soft" },
                { name: "Bonafide Attestation", status: "MISSING", page: "Page 3", icon: XCircle, tone: "text-danger bg-danger/10" },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.name} className="flex items-center justify-between rounded-xl border border-stone bg-paper px-3.5 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <FileText className="h-4 w-4 text-muted" />
                      <div>
                        <p className="text-xs font-semibold text-ink">{item.name}</p>
                        <p className="text-[11px] text-muted">Cited on {item.page}</p>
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
                  <p className="text-xs font-semibold text-ink">Deterministic Rule Check</p>
                </div>
                <Badge tone="forest">Eligible</Badge>
              </div>
              {[
                { rule: "Family Income ≤ ₹4.5L", user: "₹2.2L declared", page: "[Page 2]" },
                { rule: "Class XII Marks ≥ 80%", user: "86.4% verified", page: "[Page 1]" },
                { rule: "Statutory Cutoff: 31 Dec", user: "34 days remaining", page: "[Page 4]" },
              ].map((row) => (
                <div key={row.rule} className="flex items-center justify-between rounded-xl border border-stone bg-paper px-3.5 py-2.5">
                  <div>
                    <p className="text-xs font-semibold text-ink">{row.rule}</p>
                    <p className="text-[11px] text-muted">{row.user} · <span className="font-mono text-forest">{row.page}</span></p>
                  </div>
                  <span className="rounded-full bg-forest-soft px-2.5 py-0.5 text-[10px] font-bold text-forest">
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
