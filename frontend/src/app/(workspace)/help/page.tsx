"use client";

import { useEffect, useState } from "react";
import { BookOpen, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api";
import type { TerminologyItem } from "@/lib/types";

export default function HelpAndTerminologyPage() {
  const [terms, setTerms] = useState<TerminologyItem[]>([]);
  const [query, setQuery] = useState("");
  const [lang, setLang] = useState<"both" | "en" | "hi">("both");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : "";
      apiRequest<{ data: { terms: TerminologyItem[] } }>(`/terminology${qs}`)
        .then((res) => {
          if (active) setTerms(res.data.terms);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl">Terminology & Help</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Plain-language explanations of official government and scholarship terms in English and Hindi (हिंदी).
          </p>
        </div>
        <div className="flex gap-1 rounded-lg border border-stone bg-cream p-1 text-xs">
          {(["both", "en", "hi"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setLang(mode)}
              className={`rounded-md px-2.5 py-1 font-medium ${
                lang === mode ? "bg-forest text-cream" : "text-ink-soft hover:bg-paper"
              }`}
            >
              {mode === "both" ? "English + हिंदी" : mode === "en" ? "English" : "हिंदी"}
            </button>
          ))}
        </div>
      </header>

      <label className="relative block max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search terms (e.g., Tehsildar, NCL, Bonafide, NPCI)..."
          className="pl-9"
        />
      </label>

      {loading ? (
        <Skeleton className="h-48" />
      ) : terms.length === 0 ? (
        <div className="rounded-xl border border-stone bg-cream p-8 text-center text-sm text-muted">
          No matching terminology found for &quot;{query}&quot;.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {terms.map((item) => (
            <article key={item.term} className="rounded-xl border border-stone bg-cream p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 shrink-0 text-forest" />
                  <h2 className="font-semibold text-ink">{item.term}</h2>
                </div>
                <span className="rounded-full bg-paper px-2 py-0.5 text-[11px] text-muted">
                  {item.category}
                </span>
              </div>
              {lang !== "hi" ? (
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{item.en}</p>
              ) : null}
              {lang !== "en" ? (
                <p className="mt-2 text-sm leading-relaxed text-ink">{item.hi}</p>
              ) : null}
              <p className="mt-3 rounded-lg bg-paper p-2.5 text-xs text-muted">
                <strong>Practical Tip:</strong> {item.tip}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
