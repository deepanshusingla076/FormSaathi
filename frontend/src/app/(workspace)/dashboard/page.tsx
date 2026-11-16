"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, FileStack, ListTodo, TriangleAlert } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { ApplicationStatusBadge, DocumentStatusBadge } from "@/components/status/status-badge";
import { apiRequest } from "@/lib/api";
import { cn } from "@/lib/cn";
import { daysUntil, formatDate, formatDateTime } from "@/lib/format";
import { SOURCE_CATALOG, isHistoricalSource } from "@/lib/sources";
import type {
  ApplicationItem,
  DocumentItem,
  SessionUser,
} from "@/lib/types";

export default function DashboardPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [session, docs, apps] = await Promise.all([
          apiRequest<{ data: { user: SessionUser } }>("/auth/me"),
          apiRequest<{ data: { documents: DocumentItem[] } }>("/documents"),
          apiRequest<{ data: { applications: ApplicationItem[] } }>(
            "/applications",
          ),
        ]);
        if (!active) return;
        setUser(session.data.user);
        setDocuments(docs.data.documents);
        setApplications(apps.data.applications);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const counts = useMemo(() => {
    const completed = documents.filter((item) => item.status === "COMPLETED").length;
    const failed = documents.filter((item) => item.status === "FAILED").length;
    const processing = documents.filter(
      (item) => item.status === "PROCESSING" || item.status === "PENDING",
    ).length;
    return { completed, failed, processing };
  }, [documents]);

  const upcoming = applications
    .filter((item) => item.deadline)
    .map((item) => ({ ...item, remaining: daysUntil(item.deadline) }))
    .filter((item) => item.remaining !== null)
    .sort((a, b) => (a.remaining ?? 0) - (b.remaining ?? 0))
    .slice(0, 3);

  const pendingChecklist = applications.filter(
    (item) => Number(item.checklistCount || 0) > Number(item.checklistCompleted || 0),
  );

  const hour = new Date().getHours();
  const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full" />
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <section className="flex flex-col justify-between gap-4 border-b border-stone pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-sm text-muted">{hello}</p>
          <h1 className="mt-1 font-display text-3xl">
            {user?.username}, here is your document plan
          </h1>
          <p className="mt-2 text-sm text-muted">{user?.email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/documents" className={cn(buttonVariants())}>
            Upload PDF
          </Link>
          <Link
            href="/applications"
            className={cn(buttonVariants({ variant: "secondary" }))}
          >
            New application
          </Link>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <article className="rounded-xl border border-stone bg-cream p-5">
          <p className="text-sm text-muted">Documents extracted</p>
          <p className="mt-2 font-display text-3xl">{counts.completed}</p>
          <p className="mt-2 text-sm text-ink-soft">
            {documents.length} upload{documents.length === 1 ? "" : "s"} in total
          </p>
        </article>
        <article className="rounded-xl bg-ink p-5 text-cream">
          <p className="text-sm text-stone-strong">Open applications</p>
          <p className="mt-2 font-display text-3xl">
            {applications.filter((item) => item.status !== "CLOSED").length}
          </p>
          <p className="mt-2 text-sm text-stone-strong">
            Status is set by you, not by a portal.
          </p>
        </article>
        <article className="rounded-xl border border-stone bg-cream p-5">
          <p className="text-sm text-muted">Needs attention</p>
          <p className="mt-2 font-display text-3xl">
            {counts.failed + pendingChecklist.length}
          </p>
          <p className="mt-2 text-sm text-ink-soft">
            Failed uploads plus checklists still incomplete
          </p>
        </article>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-xl border border-stone bg-cream p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl">Recently updated documents</h2>
            <Link href="/documents" className="text-sm text-forest">
              Open workspace
            </Link>
          </div>
          {documents.length === 0 ? (
            <EmptyState
              className="mt-5"
              icon={<FileStack className="h-6 w-6" />}
              title="No PDFs yet"
              description="Upload an official notification or supporting PDF. Extraction stores page text only when the file has selectable text."
            />
          ) : (
            <ul className="mt-4 divide-y divide-stone">
              {documents.slice(0, 5).map((document) => (
                <li key={document.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-medium">{document.originalName}</p>
                    <p className="text-xs text-muted">
                      {formatDateTime(document.createdAt)}
                      {document.pageCount
                        ? ` · ${document.pageCount} page${Number(document.pageCount) === 1 ? "" : "s"}`
                        : ""}
                    </p>
                  </div>
                  <DocumentStatusBadge status={document.status} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-stone bg-cream p-5">
            <h2 className="font-display text-2xl">Pending actions</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {counts.failed > 0 ? (
                <li className="flex gap-2 text-danger">
                  <TriangleAlert className="h-4 w-4" />
                  {counts.failed} upload{counts.failed === 1 ? "" : "s"} failed. Retry from Documents.
                </li>
              ) : null}
              {counts.processing > 0 ? (
                <li className="text-warning">
                  {counts.processing} file{counts.processing === 1 ? "" : "s"} still processing.
                </li>
              ) : null}
              {pendingChecklist.length > 0 ? (
                <li className="flex gap-2">
                  <ListTodo className="h-4 w-4 text-forest" />
                  {pendingChecklist.length} application
                  {pendingChecklist.length === 1 ? " has" : "s have"} unfinished checklist items.
                </li>
              ) : null}
              {counts.failed === 0 &&
              counts.processing === 0 &&
              pendingChecklist.length === 0 ? (
                <li className="text-muted">Nothing waiting. Upload a notice or add a task.</li>
              ) : null}
            </ul>
          </div>
          <div className="rounded-xl border border-stone bg-cream p-5">
            <h2 className="font-display text-2xl">Deadlines you recorded</h2>
            {upcoming.length === 0 ? (
              <p className="mt-3 text-sm text-muted">
                No application deadlines stored yet. Add one when you create an
                application. Dates are yours, not scraped from NSP.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {upcoming.map((item) => (
                  <li key={item.id} className="text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{item.name}</span>
                      <ApplicationStatusBadge status={item.status} />
                    </div>
                    <p className="text-muted">
                      {formatDate(item.deadline)}
                      {item.remaining !== null
                        ? item.remaining < 0
                          ? " · passed"
                          : ` · ${item.remaining} day${item.remaining === 1 ? "" : "s"}`
                        : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {applications[0] ? (
        <section className="rounded-xl border border-stone bg-cream p-5">
          <h2 className="font-display text-2xl">Application progress</h2>
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {applications.slice(0, 2).map((application) => {
              const total = Number(application.checklistCount || 0);
              const done = Number(application.checklistCompleted || 0);
              const value = total === 0 ? 0 : (done / total) * 100;
              return (
                <div key={application.id}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium">{application.name}</p>
                    <ApplicationStatusBadge status={application.status} />
                  </div>
                  <Progress
                    className="mt-3"
                    value={value}
                    label={total ? `${done} of ${total} tasks` : "No checklist yet"}
                  />
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      <section>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl">Official sources to review</h2>
          <Link href="/sources" className="inline-flex items-center gap-1 text-sm text-forest">
            Full catalog <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {SOURCE_CATALOG.slice(0, 3).map((source) => (
            <article key={source.id} className="rounded-xl border border-stone bg-cream p-4">
              <p className="font-mono text-xs text-muted">{source.id}</p>
              <h3 className="mt-2 text-sm font-semibold leading-6">{source.title}</h3>
              <p className="mt-2 text-xs leading-5 text-muted">
                {isHistoricalSource(source)
                  ? "Historical test file. Confirm the current notice on the authority site."
                  : source.status_note}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
