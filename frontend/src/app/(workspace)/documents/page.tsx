"use client";

import { useEffect, useMemo, useState } from "react";
import { ExternalLink, FileText, Search, SlidersHorizontal, Sparkles, Trash2 } from "lucide-react";
import { UploadDropzone } from "@/components/documents/upload-dropzone";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toaster";
import { DocumentStatusBadge } from "@/components/status/status-badge";
import { apiRequest } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type {
  ConsistencyCheckPayload,
  DocumentDetail,
  DocumentExplanation,
  DocumentItem,
  DocumentStatus,
  NoticeAnalysisPayload,
  NoticeComparisonPayload,
} from "@/lib/types";

const filters: Array<"ALL" | DocumentStatus> = [
  "ALL",
  "COMPLETED",
  "PROCESSING",
  "PENDING",
  "FAILED",
];

export default function DocumentsPage() {
  const { push } = useToast();
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [filter, setFilter] = useState<(typeof filters)[number]>("ALL");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<DocumentDetail | null>(null);
  const [noticeAnalysis, setNoticeAnalysis] = useState<NoticeAnalysisPayload["analysis"] | null>(null);
  const [previewError, setPreviewError] = useState("");
  const [savingMetadata, setSavingMetadata] = useState(false);
  const [consistency, setConsistency] = useState<ConsistencyCheckPayload | null>(null);
  const [checkingConsistency, setCheckingConsistency] = useState(false);
  const [compareDoc1, setCompareDoc1] = useState("");
  const [compareDoc2, setCompareDoc2] = useState("");
  const [comparison, setComparison] = useState<NoticeComparisonPayload | null>(null);
  const [comparing, setComparing] = useState(false);
  const [explanation, setExplanation] = useState<DocumentExplanation | null>(null);
  const [explaining, setExplaining] = useState(false);
  const [explainQuestion, setExplainQuestion] = useState("");
  const [explainLang, setExplainLang] = useState<"en" | "hi">("en");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  async function loadDocuments() {
    const result = await apiRequest<{ data: { documents: DocumentItem[] } }>(
      "/documents",
    );
    setDocuments(result.data.documents);
  }

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        const result = await apiRequest<{
          data: { documents: DocumentItem[] };
        }>("/documents");
        if (active) setDocuments(result.data.documents);
      } catch {
        /* App shell redirects unauthenticated users. */
      } finally {
        if (active) setLoading(false);
      }
    }
    void initialize();
    return () => {
      active = false;
    };
  }, []);

  async function upload(file: File) {
    setBusy(true);
    const body = new FormData();
    body.append("file", file);
    try {
      await apiRequest("/documents", { method: "POST", body });
      push({
        title: "Document processed",
        description: file.name,
        tone: "success",
      });
      await loadDocuments();
    } catch (error) {
      push({
        title: "Upload failed",
        description:
          error instanceof Error ? error.message : "The PDF could not be processed",
        tone: "danger",
      });
    } finally {
      setBusy(false);
    }
  }

  async function openDocument(id: number) {
    setPreviewError("");
    setNoticeAnalysis(null);
    setExplanation(null);
    setExplainQuestion("");
    try {
      const [result, analysisResult] = await Promise.all([
        apiRequest<{ data: { document: DocumentDetail } }>(`/documents/${id}`),
        apiRequest<{ data: NoticeAnalysisPayload }>(`/documents/${id}/notice-analysis`).catch(() => null),
      ]);
      setSelected(result.data.document);
      if (analysisResult?.data?.analysis) {
        setNoticeAnalysis(analysisResult.data.analysis);
      }
    } catch (error) {
      setPreviewError(
        error instanceof Error ? error.message : "Unable to open this document",
      );
    }
  }

  async function runExplain(docId: number, question?: string) {
    setExplaining(true);
    try {
      const result = await apiRequest<{ data: { explanation: DocumentExplanation } }>(
        `/documents/${docId}/explain`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: question?.trim() || undefined,
            language: explainLang,
          }),
        },
      );
      setExplanation(result.data.explanation);
    } catch (error) {
      push({
        title: "Explanation failed",
        description: error instanceof Error ? error.message : undefined,
        tone: "danger",
      });
    } finally {
      setExplaining(false);
    }
  }

  async function deleteDocument(docId: number) {
    setDeletingId(docId);
    try {
      await apiRequest(`/documents/${docId}`, { method: "DELETE" });
      if (selected?.id === docId) {
        setSelected(null);
        setNoticeAnalysis(null);
        setExplanation(null);
      }
      await loadDocuments();
      push({ title: "Document deleted", tone: "success" });
    } catch (error) {
      push({
        title: "Could not delete document",
        description: error instanceof Error ? error.message : undefined,
        tone: "danger",
      });
    } finally {
      setDeletingId(null);
    }
  }

  async function runConsistencyCheck() {
    setCheckingConsistency(true);
    try {
      const result = await apiRequest<{ data: ConsistencyCheckPayload }>(
        "/documents/consistency-check",
      );
      setConsistency(result.data);
    } catch (error) {
      push({
        title: "Consistency check failed",
        description: error instanceof Error ? error.message : undefined,
        tone: "danger",
      });
    } finally {
      setCheckingConsistency(false);
    }
  }

  async function runNoticeComparison() {
    if (!compareDoc1 || !compareDoc2) return;
    setComparing(true);
    try {
      const result = await apiRequest<{ data: NoticeComparisonPayload }>(
        `/documents/compare?doc1=${compareDoc1}&doc2=${compareDoc2}`,
      );
      setComparison(result.data);
    } catch (error) {
      push({
        title: "Comparison failed",
        description: error instanceof Error ? error.message : undefined,
        tone: "danger",
      });
    } finally {
      setComparing(false);
    }
  }

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return documents
      .filter((item) => filter === "ALL" || item.status === filter)
      .filter((item) => !needle || item.originalName.toLowerCase().includes(needle))
      .sort((a, b) => {
        const difference =
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        return sort === "newest" ? -difference : difference;
      });
  }, [documents, filter, query, sort]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <h1 className="font-display text-3xl">Documents</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          This is a private inventory of PDFs you uploaded. Add a document type
          and expiry date so FormSaathi can compare your supporting documents
          with application requirements.
        </p>
      </header>

      <UploadDropzone busy={busy} onFile={upload} />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-stone bg-cream p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg">Document Consistency Check</h2>
              <p className="text-xs text-muted">
                Cross-check names, dates of birth, expiry dates, and OCR quality across your uploaded documents.
              </p>
            </div>
            <button
              type="button"
              disabled={checkingConsistency}
              onClick={() => void runConsistencyCheck()}
              className="rounded-md bg-ink px-3 py-1.5 text-xs font-medium text-cream disabled:opacity-50"
            >
              {checkingConsistency ? "Checking..." : "Run Consistency Check"}
            </button>
          </div>
          {consistency ? (
            <div className="mt-3 space-y-2 text-xs">
              <p className={consistency.consistent ? "font-medium text-forest" : "font-medium text-danger"}>
                Checked {consistency.checkedDocuments} document(s) ·{" "}
                {consistency.issues.length === 0
                  ? "No mismatches or quality warnings detected."
                  : `${consistency.issues.length} issue(s) flagged`}
              </p>
              {consistency.issues.map((issue, idx) => (
                <div
                  key={idx}
                  className={`rounded-lg p-2.5 ${
                    issue.severity === "HIGH" ? "bg-danger/10 text-danger" : "bg-warning/10 text-ink"
                  }`}
                >
                  <strong>{issue.type.replace(/_/g, " ")}:</strong> {issue.message}
                </div>
              ))}
              <p className="text-[11px] text-muted">{consistency.disclaimer}</p>
            </div>
          ) : null}
        </section>

        <section className="rounded-xl border border-stone bg-cream p-4">
          <h2 className="font-display text-lg">Smart Notice Comparison</h2>
          <p className="text-xs text-muted">
            Compare two completed notices to spot added, removed, or modified requirements.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <select
              value={compareDoc1}
              onChange={(e) => setCompareDoc1(e.target.value)}
              className="rounded-md border border-stone bg-paper px-2.5 py-1.5 text-xs text-ink"
            >
              <option value="">First notice</option>
              {documents.filter((d) => d.status === "COMPLETED").map((d) => (
                <option key={d.id} value={d.id}>{d.originalName}</option>
              ))}
            </select>
            <select
              value={compareDoc2}
              onChange={(e) => setCompareDoc2(e.target.value)}
              className="rounded-md border border-stone bg-paper px-2.5 py-1.5 text-xs text-ink"
            >
              <option value="">Second notice</option>
              {documents.filter((d) => d.status === "COMPLETED").map((d) => (
                <option key={d.id} value={d.id}>{d.originalName}</option>
              ))}
            </select>
            <button
              type="button"
              disabled={!compareDoc1 || !compareDoc2 || comparing}
              onClick={() => void runNoticeComparison()}
              className="rounded-md bg-ink px-3 py-1.5 text-xs font-medium text-cream disabled:opacity-50"
            >
              {comparing ? "Comparing..." : "Compare Notices"}
            </button>
          </div>
          {comparison ? (
            <div className="mt-3 space-y-2 text-xs">
              <p className="font-medium text-ink">
                +{comparison.summary.added} added · -{comparison.summary.removed} removed · ~{comparison.summary.changed} modified · {comparison.summary.unchanged} unchanged
              </p>
              {comparison.differences.addedInSecondNotice.slice(0, 4).map((item, idx) => (
                <div key={`add-${idx}`} className="rounded bg-forest-soft/60 p-2 text-forest">
                  + Added: {item.description} (Page {item.pageNumber})
                </div>
              ))}
              {comparison.differences.removedFromFirstNotice.slice(0, 4).map((item, idx) => (
                <div key={`rem-${idx}`} className="rounded bg-danger/10 p-2 text-danger">
                  - Removed: {item.description} (Page {item.pageNumber})
                </div>
              ))}
              {comparison.differences.modifiedThresholds.slice(0, 4).map((pair, idx) => (
                <div key={`mod-${idx}`} className="rounded bg-warning/10 p-2 text-ink">
                  ~ Modified: {pair.base.description} ({pair.base.requiredValue ?? "N/A"} → {pair.updated.requiredValue ?? "N/A"})
                </div>
              ))}
            </div>
          ) : null}
        </section>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <label className="relative min-w-0 flex-1 lg:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search uploaded files"
            aria-label="Search uploaded files"
            className="pl-9"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
        {filters.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={`rounded-md px-3 py-1.5 text-sm ${
              filter === item
                ? "bg-ink text-cream"
                : "bg-cream text-ink-soft hover:bg-stone"
            }`}
          >
            {item === "ALL" ? "All" : item.toLowerCase()}
          </button>
        ))}
          <label className="inline-flex items-center gap-2 rounded-md border border-stone bg-cream px-3 py-1.5 text-sm text-ink-soft">
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only">Sort documents</span>
            <select
              value={sort}
              onChange={(event) =>
                setSort(event.target.value as "newest" | "oldest")
              }
              className="bg-transparent outline-none"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </label>
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-48" />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title={documents.length === 0 ? "Upload the first notice" : "No files in this filter"}
          description="Drop a PDF here. Selectable text is extracted directly and scanned pages use OCR when Tesseract is available."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-stone bg-cream">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone bg-paper text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">File</th>
                <th className="px-4 py-3 font-medium">Pages</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Uploaded</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((document) => (
                <tr
                  key={document.id}
                  className="cursor-pointer border-b border-stone last:border-0 hover:bg-paper"
                  onClick={() => void openDocument(document.id)}
                >
                  <td className="px-4 py-3 font-medium">{document.originalName}</td>
                  <td className="px-4 py-3 text-muted">
                    {Number(document.pageCount || 0)}
                  </td>
                  <td className="px-4 py-3">
                    <DocumentStatusBadge status={document.status} />
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {formatDateTime(document.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {previewError ? <p className="text-sm text-danger">{previewError}</p> : null}

      {selected ? (
        <section className="rounded-xl border border-stone bg-cream p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl">{selected.originalName}</h2>
              <p className="mt-1 text-sm text-muted">
                {Number(selected.pageCount || selected.pages.length)} extracted
                page{Number(selected.pageCount || selected.pages.length) === 1 ? "" : "s"}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <DocumentStatusBadge status={selected.status} />
              <a
                href={`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"}/documents/${selected.id}/file`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-stone bg-paper px-2.5 py-1 text-xs font-medium text-ink hover:bg-stone/50"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                View Original
              </a>
              <button
                type="button"
                disabled={deletingId === selected.id}
                onClick={() => void deleteDocument(selected.id)}
                className="inline-flex items-center gap-1.5 rounded-md border border-danger/30 bg-danger/10 px-2.5 py-1 text-xs font-medium text-danger hover:bg-danger/20 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deletingId === selected.id ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
          <form
            className="mt-5 grid gap-3 rounded-lg bg-paper p-4 md:grid-cols-4"
            onSubmit={async (event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              setSavingMetadata(true);
              try {
                const result = await apiRequest<{ data: { document: DocumentDetail } }>(
                  `/documents/${selected.id}`,
                  {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      document_type: data.get("document_type") || null,
                      issue_date: data.get("issue_date") || null,
                      expiry_date: data.get("expiry_date") || null,
                    }),
                  },
                );
                setSelected((current) => current ? { ...current, ...result.data.document } : current);
                await loadDocuments();
                push({ title: "Document details saved", tone: "success" });
              } catch (error) {
                push({
                  title: "Could not save document details",
                  description: error instanceof Error ? error.message : undefined,
                  tone: "danger",
                });
              } finally {
                setSavingMetadata(false);
              }
            }}
          >
            <label className="text-sm text-muted">
              Document type
              <Input
                name="document_type"
                defaultValue={selected.documentType || ""}
                placeholder="Income certificate"
                className="mt-1"
              />
            </label>
            <label className="text-sm text-muted">
              Issue date
              <Input name="issue_date" type="date" defaultValue={selected.issueDate || ""} className="mt-1" />
            </label>
            <label className="text-sm text-muted">
              Expiry date
              <Input name="expiry_date" type="date" defaultValue={selected.expiryDate || ""} className="mt-1" />
            </label>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={savingMetadata}
                className="rounded-md bg-ink px-3 py-2 text-sm text-cream disabled:opacity-50"
              >
                {savingMetadata ? "Saving..." : "Save details"}
              </button>
            </div>
          </form>
          <div className="mt-5 rounded-xl border border-stone bg-paper p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 font-display text-lg">
                  <Sparkles className="h-4 w-4 text-forest" />
                  AI Plain-Language Explainer & Q&A
                </h3>
                <p className="text-xs text-muted">
                  Understand this document in simple words or ask a specific question, grounded strictly in its pages.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={explainLang}
                  onChange={(e) => setExplainLang(e.target.value as "en" | "hi")}
                  className="rounded-md border border-stone bg-cream px-2 py-1 text-xs text-ink"
                >
                  <option value="en">English</option>
                  <option value="hi">हिंदी (Hindi)</option>
                </select>
                <button
                  type="button"
                  disabled={explaining || selected.pages.length === 0}
                  onClick={() => void runExplain(selected.id)}
                  className="rounded-md bg-forest px-3 py-1.5 text-xs font-medium text-cream disabled:opacity-50"
                >
                  {explaining ? "Explaining..." : "Explain Document"}
                </button>
              </div>
            </div>

            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void runExplain(selected.id, explainQuestion);
              }}
            >
              <Input
                value={explainQuestion}
                onChange={(e) => setExplainQuestion(e.target.value)}
                placeholder="Ask about this document (e.g., What is the income limit or last date?)"
                className="text-xs"
              />
              <button
                type="submit"
                disabled={explaining || !explainQuestion.trim() || selected.pages.length === 0}
                className="shrink-0 rounded-md bg-ink px-3 py-1.5 text-xs font-medium text-cream disabled:opacity-50"
              >
                Ask
              </button>
            </form>

            {explanation ? (
              <div className="mt-4 space-y-3 rounded-lg border border-stone bg-cream p-3.5 text-xs">
                {explanation.answer ? (
                  <div className="rounded-md bg-forest-soft/60 p-2.5 text-ink">
                    <strong className="text-forest">Answer:</strong> {explanation.answer}
                  </div>
                ) : null}
                <div>
                  <p className="font-semibold uppercase tracking-wide text-muted">Simple Summary</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink">{explanation.plain_summary}</p>
                </div>
                {explanation.key_takeaways.length > 0 ? (
                  <div>
                    <p className="font-semibold uppercase tracking-wide text-muted">Key Takeaways</p>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-ink-soft">
                      {explanation.key_takeaways.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {explanation.exceptions_and_warnings.length > 0 ? (
                  <div>
                    <p className="font-semibold uppercase tracking-wide text-muted">Exceptions & Important Warnings</p>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-ink-soft">
                      {explanation.exceptions_and_warnings.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                <p className="text-[11px] text-muted">
                  {explanation.ai_note} · {explanation.disclaimer}
                </p>
              </div>
            ) : null}
          </div>

          {noticeAnalysis ? (
            <div className="mt-5 space-y-4 rounded-xl border border-stone bg-paper p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg">Structured Notice Analysis</h3>
                <span className="text-xs text-muted">Evidence-backed extraction</span>
              </div>

              {noticeAnalysis.qualityCheck.hasWarnings ? (
                <div className="rounded-lg border border-warning/40 bg-warning/10 p-3 text-xs text-ink">
                  <strong>Document Quality Notice:</strong> {noticeAnalysis.qualityCheck.message}
                </div>
              ) : null}

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-stone bg-cream p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Purpose {noticeAnalysis.purpose.sourcePage ? `(Page ${noticeAnalysis.purpose.sourcePage})` : ""}
                  </p>
                  <p className="mt-1 text-sm text-ink">{noticeAnalysis.purpose.summary}</p>
                </div>

                <div className="rounded-lg border border-stone bg-cream p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Important Dates & Deadlines
                  </p>
                  {noticeAnalysis.importantDates.length > 0 ? (
                    <ul className="mt-1 space-y-1 text-sm">
                      {noticeAnalysis.importantDates.map((item) => (
                        <li key={item.id}>
                          {item.description} <span className="text-xs text-muted">(Page {item.pageNumber})</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-sm text-muted">Not explicitly detected in extracted text.</p>
                  )}
                </div>

                <div className="rounded-lg border border-stone bg-cream p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Eligibility Criteria ({noticeAnalysis.eligibilityCriteria.length})
                  </p>
                  {noticeAnalysis.eligibilityCriteria.length > 0 ? (
                    <ul className="mt-1 space-y-1.5 text-sm">
                      {noticeAnalysis.eligibilityCriteria.map((item) => (
                        <li key={item.id} className="border-b border-stone/60 pb-1 last:border-0">
                          <span>{item.description}</span>
                          <span className="ml-1 text-xs text-muted">(Page {item.pageNumber})</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-sm text-muted">No eligibility thresholds detected.</p>
                  )}
                </div>

                <div className="rounded-lg border border-stone bg-cream p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Required Documents ({noticeAnalysis.requiredDocuments.length})
                  </p>
                  {noticeAnalysis.requiredDocuments.length > 0 ? (
                    <ul className="mt-1 space-y-1.5 text-sm">
                      {noticeAnalysis.requiredDocuments.map((item) => (
                        <li key={item.id} className="border-b border-stone/60 pb-1 last:border-0">
                          <span>{item.description}</span>
                          <span className="ml-1 text-xs text-muted">(Page {item.pageNumber})</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-sm text-muted">No required documents detected.</p>
                  )}
                </div>
              </div>

              {noticeAnalysis.feesAndBenefits.length > 0 ? (
                <div className="rounded-lg border border-stone bg-cream p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Fees, Stipends & Financial Mentions
                  </p>
                  <ul className="mt-1 space-y-1 text-xs text-ink-soft">
                    {noticeAnalysis.feesAndBenefits.map((item, idx) => (
                      <li key={idx}>
                        • {item.text} <span className="text-muted">(Page {item.sourcePage})</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {noticeAnalysis.importantInstructions.length > 0 ? (
                <div className="rounded-lg border border-stone bg-cream p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Important Instructions & Conditions
                  </p>
                  <ul className="mt-1 space-y-1 text-xs text-ink-soft">
                    {noticeAnalysis.importantInstructions.map((item, idx) => (
                      <li key={idx}>
                        • {item.text} <span className="text-muted">(Page {item.sourcePage})</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <p className="text-xs text-muted">{noticeAnalysis.disclaimer}</p>
            </div>
          ) : null}
          {selected.pages.length === 0 ? (
            <p className="mt-4 text-sm text-muted">
              No page text is stored. This can happen for failed jobs or
              image-only PDFs.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {selected.pages.map((page) => (
                <article key={page.pageNumber} className="rounded-lg bg-paper p-4">
                  <p className="font-mono text-xs text-terracotta">
                    Page {page.pageNumber}
                    <span className="ml-2 text-muted">
                      {page.extractionMethod === "OCR"
                        ? `OCR${page.ocrConfidence === null ? "" : ` · ${Math.round(page.ocrConfidence * 100)}% confidence`}`
                        : "Selectable text"}
                    </span>
                  </p>
                  <p className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap font-mono text-xs leading-5 text-ink-soft">
                    {page.extractedText || "No selectable text on this page."}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
