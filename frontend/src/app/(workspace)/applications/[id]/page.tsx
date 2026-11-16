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
import type { ApplicationDetail, ApplicationStatus } from "@/lib/types";

const statuses: ApplicationStatus[] = [
  "DRAFT",
  "IN_PROGRESS",
  "SUBMITTED",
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
        const result = await apiRequest<{
          data: { application: ApplicationDetail };
        }>(`/applications/${id}`);
        if (active) setApplication(result.data.application);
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
        <ApplicationStatusBadge status={application.status} />
      </header>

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
