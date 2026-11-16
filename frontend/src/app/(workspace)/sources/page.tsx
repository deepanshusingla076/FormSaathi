"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import {
  SOURCE_CATEGORIES,
  filterSources,
  isHistoricalSource,
  isWebDirectory,
  type SourceCategory,
} from "@/lib/sources";

export default function SourcesPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<SourceCategory>("All");
  const sources = useMemo(
    () => filterSources(query, category),
    [query, category],
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="max-w-2xl">
        <h1 className="font-display text-3xl">Official sources</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          This catalog is the FormSaathi test source manifest: real authority
          titles and URLs used to build extraction. It is not a live
          scholarship search, and it does not list award amounts, income
          ceilings, or closing dates.
        </p>
      </header>

      <div className="flex flex-col gap-3 lg:flex-row">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search title, authority, or ID"
            className="pl-9"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {SOURCE_CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={`rounded-md px-3 py-2 text-sm ${
                category === item
                  ? "bg-ink text-cream"
                  : "bg-cream text-ink-soft hover:bg-stone"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {sources.length === 0 ? (
        <EmptyState
          title="No matching sources"
          description="Try another authority name or clear the search. New schemes appear here only when they are added to the verified manifest."
        />
      ) : (
        <div className="grid gap-4">
          {sources.map((source) => (
            <article
              key={source.id}
              className="grid gap-4 rounded-xl border border-stone bg-cream p-5 lg:grid-cols-[1fr_16rem]"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-muted">{source.id}</span>
                  <Badge tone={source.priority === "P1" ? "forest" : "neutral"}>
                    {source.priority}
                  </Badge>
                  {isHistoricalSource(source) ? (
                    <Badge tone="warning">Historical / verify</Badge>
                  ) : null}
                  {isWebDirectory(source) ? (
                    <Badge tone="terracotta">Web directory</Badge>
                  ) : (
                    <Badge>PDF guideline</Badge>
                  )}
                </div>
                <h2 className="mt-3 font-display text-2xl leading-snug">
                  {source.title}
                </h2>
                <p className="mt-2 text-sm text-ink-soft">{source.authority}</p>
                <p className="mt-3 text-sm leading-6 text-muted">{source.use}</p>
                <p className="mt-2 text-sm leading-6 text-ink-soft">
                  {source.status_note}
                </p>
              </div>
              <div className="flex flex-col justify-between gap-3 rounded-lg bg-paper p-4">
                <p className="text-xs text-muted">
                  Language recorded: {source.language}
                </p>
                <div className="space-y-2 text-sm">
                  <a
                    href={source.source_page}
                    target="_blank"
                    rel="noreferrer"
                    className="block font-medium text-forest hover:underline"
                  >
                    Official source page
                  </a>
                  <a
                    href={source.document_url}
                    target="_blank"
                    rel="noreferrer"
                    className="block text-ink-soft hover:underline"
                  >
                    Direct document or directory URL
                  </a>
                </div>
                <p className="text-xs leading-5 text-muted">
                  Download on the authority site, then upload the PDF in
                  Documents if you want page-level extraction.
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
