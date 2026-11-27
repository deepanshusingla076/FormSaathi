"use client";

import Link from "next/link";
import { FormEvent, use, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toaster";
import { ApplicationStatusBadge } from "@/components/status/status-badge";
import { apiRequest } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/format";
import type {
  ApplicationDetail,
  ApplicationGap,
  ApplicationStatus,
  DocumentItem,
} from "@/lib/types";

type ReadinessPayload = {
  overallScore: number;
  status: string;
  breakdown: Array<{ label: string; weight: string; score: number; detail: string }>;
  deadline: { date: string | null; daysRemaining: number | null; urgency: string };
  disclaimer: string;
};

const statuses: ApplicationStatus[] = [
  "NOT_STARTED",
  "DRAFT",
  "IN_PROGRESS",
  "DOCUMENTS_PENDING",
  "READY_TO_APPLY",
  "SUBMITTED",
  "COMPLETED",
  "CLOSED",
];

export default function ApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { push } = useToast();
  const [application, setApplication] = useState<ApplicationDetail | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [task, setTask] = useState("");
  const [generating, setGenerating] = useState(false);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [gaps, setGaps] = useState<ApplicationGap[]>([]);
  const [sourceDocumentId, setSourceDocumentId] = useState("");
  const [supportingDocumentId, setSupportingDocumentId] = useState("");
  const [analyzingGaps, setAnalyzingGaps] = useState(false);
  const [notesDraft, setNotesDraft] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);
  const [readiness, setReadiness] = useState<ReadinessPayload | null>(null);

  async function load() {
    const result = await apiRequest<{ data: { application: ApplicationDetail } }>(
      `/applications/${id}`,
    );
    setApplication(result.data.application);
  }

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        const [result, documentsResult, gapsResult, readinessResult] = await Promise.all([
          apiRequest<{ data: { application: ApplicationDetail } }>(`/applications/${id}`),
          apiRequest<{ data: { documents: DocumentItem[] } }>("/documents"),
          apiRequest<{ data: { gaps: ApplicationGap[] } }>(`/applications/${id}/gaps`),
          apiRequest<{ data: ReadinessPayload }>(`/applications/${id}/readiness`).catch(() => null),
        ]);
        if (active) {
          setApplication(result.data.application);
          setNotesDraft(result.data.application.notes || "");
        }
        if (active) {
          setDocuments(documentsResult.data.documents.filter((document) => document.status === "COMPLETED"));
          setGaps(gapsResult.data.gaps);
          if (readinessResult?.data) setReadiness(readinessResult.data);
        }
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Application not found",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void initialize();
    return () => {
      active = false;
    };
  }, [id]);

  const progress = useMemo(() => {
    if (!application || application.checklist.length === 0) return 0;
    const done = application.checklist.filter((item) => item.completed).length;
    return (done / application.checklist.length) * 100;
  }, [application]);

  async function addTask(event: FormEvent) {
    event.preventDefault();
    if (!task.trim()) return;
    try {
      await apiRequest(`/applications/${id}/checklist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: task.trim() }),
      });
      setTask("");
      await load();
    } catch (requestError) {
      push({
        title: "Could not add the task",
        description:
          requestError instanceof Error ? requestError.message : undefined,
        tone: "danger",
      });
    }
  }

  async function toggle(itemId: number, completed: boolean) {
    await apiRequest(`/applications/${id}/checklist/${itemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed: !completed }),
    });
    await load();
  }

  async function updateStatus(status: ApplicationStatus) {
    await apiRequest(`/applications/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await load();
  }

  async function saveNotes() {
    setSavingNotes(true);
    try {
      await apiRequest(`/applications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: notesDraft }),
      });
      await load();
      push({ title: "Personal notes saved", tone: "success" });
    } catch (err) {
      push({
        title: "Could not save notes",
        description: err instanceof Error ? err.message : undefined,
        tone: "danger",
      });
    } finally {
      setSavingNotes(false);
    }
  }

  async function generateChecklist() {
    setGenerating(true);
    try {
      const res = await apiRequest<{
        message?: string;
        data: { generatedCount: number };
      }>(`/applications/${id}/generate-checklist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      await load();
      push({
        title: "Smart Checklist Ready",
        description:
          res.message ||
          `Generated ${res.data.generatedCount} document checklist items.`,
        tone: "success",
      });
    } catch (err) {
      push({
        title: "Checklist Generation Failed",
        description:
          err instanceof Error
            ? err.message
            : "Could not generate smart checklist.",
        tone: "danger",
      });
    } finally {
      setGenerating(false);
    }
  }

  async function deleteTask(itemId: number, title: string) {
    try {
      await apiRequest(`/applications/${id}/checklist/${itemId}`, {
        method: "DELETE",
      });
      await load();
      push({
        title: "Document removed",
        description: `Removed "${title}" from checklist.`,
        tone: "default",
      });
    } catch (err) {
      push({
        title: "Could not remove item",
        description: err instanceof Error ? err.message : undefined,
        tone: "danger",
      });
    }
  }

  async function attachDocument(documentId: string, role: "source-document" | "supporting-document") {
    if (!documentId) return;
    await apiRequest(`/applications/${id}/${role}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ document_id: Number(documentId) }),
    });
    push({ title: "Document linked", tone: "success" });
  }

  async function analyzeGaps() {
    setAnalyzingGaps(true);
    try {
      const result = await apiRequest<{ data: { gaps: ApplicationGap[] } }>(
        `/applications/${id}/analyze-gaps`,
        { method: "POST" },
      );
      setGaps(result.data.gaps);
      push({ title: "Document gaps analyzed", tone: "success" });
    } catch (requestError) {
      push({
        title: "Could not analyze document gaps",
        description: requestError instanceof Error ? requestError.message : undefined,
        tone: "danger",
      });
    } finally {
      setAnalyzingGaps(false);
    }
  }

  if (loading) return <Skeleton className="h-64" />;
  if (error || !application) {
    return (
      <EmptyState
        title="Application not found"
        description={error || "This record does not belong to your account."}
        action={
          <Link href="/applications" className="text-sm text-forest">
            Back to applications
          </Link>
        }
      />
    );
  }

  const done = application.checklist.filter((item) => item.completed).length;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/applications" className="text-sm text-muted hover:text-ink">
        ← Applications
      </Link>
      <header className="flex flex-col justify-between gap-4 border-b border-stone pb-6 md:flex-row md:items-start">
        <div>
          <h1 className="font-display text-3xl">{application.name}</h1>
          <p className="mt-2 text-sm text-muted">
            Created {formatDateTime(application.createdAt)}
            {application.deadline
              ? ` · recorded deadline ${formatDate(application.deadline)}`
              : " · no deadline recorded"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {readiness ? (
            <span className={`rounded-full px-3 py-1 text-sm font-semibold ${
              readiness.overallScore >= 80 ? "bg-forest-soft text-forest"
                : readiness.overallScore >= 50 ? "bg-warning/20 text-warning"
                  : "bg-danger/20 text-danger"
            }`}>
              {readiness.overallScore}% Ready
            </span>
          ) : null}
          <ApplicationStatusBadge status={application.status} />
        </div>
      </header>

      {readiness ? (
        <section className="rounded-xl border border-stone bg-cream p-5">
          <h2 className="font-display text-2xl">Application Readiness Score</h2>
          <p className="mt-1 text-sm text-muted">
            Weighted assessment based on your checklist, documents, and eligibility evaluation.
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {readiness.breakdown.map((item) => (
              <div key={item.label} className="rounded-lg bg-paper p-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">{item.label}</p>
                  <span className="text-xs text-muted">{item.weight}</span>
                </div>
                <p className="mt-1 text-2xl font-bold text-ink">{item.score}%</p>
                <p className="mt-0.5 text-xs text-muted">{item.detail}</p>
              </div>
            ))}
          </div>
          {readiness.deadline.urgency !== "NONE" && readiness.deadline.urgency !== "LOW" ? (
            <div className={`mt-3 rounded-lg p-3 text-sm ${
              readiness.deadline.urgency === "PAST_DUE" || readiness.deadline.urgency === "CRITICAL"
                ? "bg-danger/10 text-danger"
                : "bg-warning/10 text-warning"
            }`}>
              ⏰ {readiness.deadline.urgency === "PAST_DUE"
                ? `Deadline passed ${Math.abs(readiness.deadline.daysRemaining!)} day(s) ago`
                : `${readiness.deadline.daysRemaining} day(s) remaining — ${readiness.deadline.urgency.toLowerCase()} urgency`}
            </div>
          ) : null}
          <p className="mt-3 text-xs text-muted">{readiness.disclaimer}</p>
        </section>
      ) : null}

      <section className="rounded-xl border border-stone bg-cream p-5">
        <h2 className="font-display text-2xl">Status</h2>
        <p className="mt-1 text-sm text-muted">
          Move this only after you have actually done the work on the official
          portal. FormSaathi cannot see NSP or college dashboards.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {statuses.map((status) => (
            <Button
              key={status}
              size="sm"
              variant={application.status === status ? "primary" : "secondary"}
              onClick={() => void updateStatus(status)}
            >
              {status.replace("_", " ")}
            </Button>
          ))}
        </div>
        <ol className="mt-6 grid gap-2 text-sm md:grid-cols-4">
          {statuses.map((status, index) => (
            <li
              key={status}
              className={`rounded-lg px-3 py-2 ${
                statuses.indexOf(application.status) >= index
                  ? "bg-forest-soft text-forest"
                  : "bg-paper text-muted"
              }`}
            >
              {index + 1}. {status.replace("_", " ")}
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-xl border border-stone bg-cream p-5">
        <h2 className="font-display text-2xl">Document gap analysis</h2>
        <p className="mt-1 text-sm text-muted">
          Link the official notice and your supporting documents. FormSaathi
          will compare reviewed document requirements and flag missing or
          expired items.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <label className="text-sm text-muted">
            Source notice
            <select
              value={sourceDocumentId}
              onChange={(event) => setSourceDocumentId(event.target.value)}
              className="mt-1 block w-full rounded-md border border-stone bg-paper px-3 py-2 text-sm text-ink"
            >
              <option value="">Select a notice</option>
              {documents.map((document) => (
                <option key={document.id} value={document.id}>
                  {document.originalName}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <Button
              type="button"
              variant="secondary"
              disabled={!sourceDocumentId}
              onClick={() => void attachDocument(sourceDocumentId, "source-document")}
              className="w-full"
            >
              Link source notice
            </Button>
          </div>
          <label className="text-sm text-muted">
            Supporting document
            <select
              value={supportingDocumentId}
              onChange={(event) => setSupportingDocumentId(event.target.value)}
              className="mt-1 block w-full rounded-md border border-stone bg-paper px-3 py-2 text-sm text-ink"
            >
              <option value="">Select a document</option>
              {documents.map((document) => (
                <option key={document.id} value={document.id}>
                  {document.documentType
                    ? `${document.documentType} — ${document.originalName}`
                    : document.originalName}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={!supportingDocumentId}
            onClick={() => void attachDocument(supportingDocumentId, "supporting-document")}
          >
            Add supporting document
          </Button>
          <Button type="button" disabled={analyzingGaps} onClick={() => void analyzeGaps()}>
            {analyzingGaps ? "Analyzing..." : "Analyze gaps"}
          </Button>
        </div>
        {gaps.length > 0 ? (
          <div className="mt-5 space-y-2">
            {gaps.map((gap) => (
              <article key={gap.id} className="rounded-lg bg-paper p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">{gap.title}</p>
                  <span className={
                    gap.status === "AVAILABLE"
                      ? "text-forest"
                      : gap.status === "EXPIRED"
                        ? "text-warning"
                        : "text-danger"
                  }>
                    {gap.status.replace("_", " ")}
                  </span>
                </div>
                {gap.matchedDocumentName ? (
                  <p className="mt-1 text-xs text-muted">Matched: {gap.matchedDocumentName}</p>
                ) : null}
                {gap.source_page ? (
                  <p className="mt-1 text-xs text-muted">Source page: {gap.source_page}</p>
                ) : null}
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted">
            No gap analysis has been run for this application yet.
          </p>
        )}
      </section>

      <section className="rounded-xl border border-stone bg-cream p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-2xl">Document checklist</h2>
              <span className="rounded-full bg-forest-soft px-2 py-0.5 text-xs font-semibold text-forest">
                Smart Checklist
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted">
              Mark documents as uploaded or pending. Status is saved
              automatically.
            </p>
          </div>
          <Button
            size="sm"
            onClick={generateChecklist}
            disabled={generating}
            className="gap-1.5 self-start sm:self-auto"
          >
            {generating ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                Analyzing PDFs...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Generate Smart Checklist
              </>
            )}
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-paper p-3">
          <div className="flex items-center gap-2">
            <Badge tone="forest" className="gap-1 text-xs">
              <CheckCircle2 className="h-3 w-3" />
              {done} Uploaded
            </Badge>
            <Badge tone="terracotta" className="gap-1 text-xs">
              <Clock className="h-3 w-3" />
              {application.checklist.length - done} Pending
            </Badge>
          </div>
          <span className="text-xs font-medium text-muted">
            {application.checklist.length
              ? `${Math.round(progress)}% Complete`
              : "0%"}
          </span>
        </div>
        <Progress
          className="mt-3"
          value={progress}
          label={
            application.checklist.length
              ? `${done} of ${application.checklist.length} complete`
              : "Generate or add a document"
          }
        />

        <form onSubmit={addTask} className="mt-4 flex gap-2">
          <div className="flex-1">
            <Label htmlFor="task" className="sr-only">
              Checklist item
            </Label>
            <Input
              id="task"
              value={task}
              onChange={(event) => setTask(event.target.value)}
              placeholder="Income certificate, Marksheet, Bonafide..."
            />
          </div>
          <Button type="submit">Add</Button>
        </form>

        {application.checklist.length === 0 ? (
          <div className="mt-5 rounded-lg border border-dashed border-stone-strong p-6 text-center">
            <Sparkles className="mx-auto h-6 w-6 text-forest" />
            <p className="mt-2 text-sm font-medium text-ink">
              No checklist items yet
            </p>
            <p className="mt-1 text-xs text-muted">
              Click &quot;Generate Smart Checklist&quot; above to identify
              mandatory documents from your uploaded scholarship PDFs and
              profile.
            </p>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-stone">
            {application.checklist.map((item) => (
              <li
                key={item.id}
                className="group flex items-center justify-between gap-3 py-3"
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={Boolean(item.completed)}
                    onChange={() =>
                      void toggle(item.id, Boolean(item.completed))
                    }
                    className="mt-1 h-4 w-4 accent-forest cursor-pointer"
                  />
                  <div>
                    <p
                      className={
                        item.completed ? "text-muted line-through" : "text-ink"
                      }
                    >
                      {item.title}
                    </p>
                    <p className="text-xs text-muted">
                      Added {formatDateTime(item.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void toggle(item.id, Boolean(item.completed))
                    }
                    className="cursor-pointer"
                  >
                    {item.completed ? (
                      <Badge tone="forest" className="gap-1 text-xs">
                        <CheckCircle2 className="h-3 w-3" />
                        Uploaded
                      </Badge>
                    ) : (
                      <Badge tone="terracotta" className="gap-1 text-xs">
                        <Clock className="h-3 w-3" />
                        Pending
                      </Badge>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteTask(item.id, item.title)}
                    title="Remove document"
                    className="rounded p-1 text-muted opacity-60 hover:text-danger group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-stone bg-cream p-5">
        <h2 className="font-display text-2xl">Personal Notes</h2>
        <p className="mt-1 text-sm text-muted">
          Record portal login reminders, reference numbers, or verification dates for this application.
        </p>
        <textarea
          value={notesDraft}
          onChange={(event) => setNotesDraft(event.target.value)}
          rows={4}
          maxLength={5000}
          placeholder="e.g., NSP OTR ID, Tehsildar receipt number, pending college signature..."
          className="mt-3 w-full rounded-lg border border-stone bg-paper p-3 text-sm text-ink outline-none focus:border-forest"
        />
        <div className="mt-3 flex justify-end">
          <Button type="button" size="sm" disabled={savingNotes} onClick={() => void saveNotes()}>
            {savingNotes ? "Saving..." : "Save notes"}
          </Button>
        </div>
      </section>

      <section className="rounded-xl border border-stone bg-cream p-5">
        <h2 className="font-display text-2xl">Timeline</h2>
        <ol className="mt-4 space-y-3 text-sm">
          <li>
            <span className="font-medium">Created</span>
            <span className="text-muted"> · {formatDateTime(application.createdAt)}</span>
          </li>
          <li>
            <span className="font-medium">Current status</span>
            <span className="text-muted"> · {application.status.replace("_", " ")}</span>
          </li>
          <li>
            <span className="font-medium">Checklist</span>
            <span className="text-muted">
              {" "}
              · {done} complete, {application.checklist.length - done} open
            </span>
          </li>
        </ol>
      </section>
    </div>
  );
}
