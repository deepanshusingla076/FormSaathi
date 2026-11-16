"use client";

import { useEffect, useMemo, useState } from "react";
import { FileText, Search, SlidersHorizontal } from "lucide-react";
import { UploadDropzone } from "@/components/documents/upload-dropzone";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toaster";
import { DocumentStatusBadge } from "@/components/status/status-badge";
import { apiRequest } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { DocumentDetail, DocumentItem, DocumentStatus } from "@/lib/types";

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
  const [previewError, setPreviewError] = useState("");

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
    try {
      const result = await apiRequest<{ data: { document: DocumentDetail } }>(
        `/documents/${id}`,
      );
      setSelected(result.data.document);
    } catch (error) {
      setPreviewError(
        error instanceof Error ? error.message : "Unable to open this document",
      );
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
          This is a private inventory of PDFs you uploaded. FormSaathi does not
          fetch issued certificates from DigiLocker. Failed files can be
          uploaded again; the previous failed row remains for an audit trail.
        </p>
      </header>

      <UploadDropzone busy={busy} onFile={upload} />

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
          description="Drop a digitally generated PDF here. Image-only scans will be stored if valid, but page text extraction may be empty until OCR ships."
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
            <DocumentStatusBadge status={selected.status} />
          </div>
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
