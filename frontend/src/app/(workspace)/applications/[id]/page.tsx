"use client";

import Link from "next/link";
import { FormEvent, use, useEffect, useMemo, useState } from "react";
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
        <h2 className="font-display text-2xl">Document checklist</h2>
        <Progress
          className="mt-4"
          value={progress}
          label={
            application.checklist.length
              ? `${done} of ${application.checklist.length} complete`
              : "Add the first task"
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
              placeholder="Income certificate, 2025–26"
            />
          </div>
          <Button type="submit">Add</Button>
        </form>
        {application.checklist.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            Requirements extraction is not enabled. Add items you confirmed in
            the uploaded notice.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-stone">
            {application.checklist.map((item) => (
              <li key={item.id} className="flex items-start gap-3 py-3">
                <input
                  type="checkbox"
                  checked={Boolean(item.completed)}
                  onChange={() => void toggle(item.id, Boolean(item.completed))}
                  className="mt-1 h-4 w-4 accent-forest"
                />
                <div>
                  <p className={item.completed ? "text-muted line-through" : ""}>
                    {item.title}
                  </p>
                  <p className="text-xs text-muted">
                    Added {formatDateTime(item.createdAt)}
                  </p>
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
