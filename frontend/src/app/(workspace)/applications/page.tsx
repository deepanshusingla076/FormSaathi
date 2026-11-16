"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toaster";
import { ApplicationStatusBadge } from "@/components/status/status-badge";
import { apiRequest } from "@/lib/api";
import { daysUntil, formatDate } from "@/lib/format";
import type { ApplicationItem } from "@/lib/types";

export default function ApplicationsPage() {
  const { push } = useToast();
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  async function load() {
    const result = await apiRequest<{
      data: { applications: ApplicationItem[] };
    }>("/applications");
    setApplications(result.data.applications);
  }

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        const result = await apiRequest<{
          data: { applications: ApplicationItem[] };
        }>("/applications");
        if (active) setApplications(result.data.applications);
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

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const deadline = String(data.get("deadline") || "");
    if (name.length < 3) return;
    setBusy(true);
    try {
      await apiRequest("/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, deadline: deadline || null }),
      });
      form.reset();
      push({ title: "Application created", tone: "success" });
      await load();
    } catch (error) {
      push({
        title: "Could not create application",
        description: error instanceof Error ? error.message : undefined,
        tone: "danger",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="max-w-2xl">
        <h1 className="font-display text-3xl">Applications</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          These records live in your FormSaathi database. They are not
          submissions to NSP or a state portal. Add a deadline only if you
          copied it from the current official notice.
        </p>
      </header>

      <form
        onSubmit={create}
        className="grid gap-4 rounded-xl border border-stone bg-cream p-5 md:grid-cols-[1fr_12rem_auto]"
      >
        <div>
          <Label htmlFor="name">Application name</Label>
          <Input
            id="name"
            name="name"
            required
            minLength={3}
            placeholder="POSE 2026–27 — personal file"
          />
        </div>
        <div>
          <Label htmlFor="deadline">Deadline (optional)</Label>
          <Input id="deadline" name="deadline" type="date" />
        </div>
        <div className="flex items-end">
          <Button type="submit" disabled={busy} className="w-full md:w-auto">
            {busy ? "Saving..." : "Create"}
          </Button>
        </div>
      </form>

      {loading ? (
        <Skeleton className="h-40" />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={<ListChecks className="h-6 w-6" />}
          title="No applications yet"
          description="Create a named file for each notice you are preparing. You can add checklist items on the next screen."
        />
      ) : (
        <div className="grid gap-4">
          {applications.map((application) => {
            const total = Number(application.checklistCount || 0);
            const done = Number(application.checklistCompleted || 0);
            const remaining = daysUntil(application.deadline);
            return (
              <Link
                key={application.id}
                href={`/applications/${application.id}`}
                className="block rounded-xl border border-stone bg-cream p-5 transition-shadow hover:shadow-lift"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl">{application.name}</h2>
                    <p className="mt-1 text-sm text-muted">
                      {application.deadline
                        ? `Recorded deadline ${formatDate(application.deadline)}`
                        : "No deadline recorded"}
                      {remaining !== null
                        ? remaining < 0
                          ? " · date has passed"
                          : ` · ${remaining} days remaining`
                        : ""}
                    </p>
                  </div>
                  <ApplicationStatusBadge status={application.status} />
                </div>
                <Progress
                  className="mt-4"
                  value={total ? (done / total) * 100 : 0}
                  label={
                    total
                      ? `${done} of ${total} checklist items`
                      : "Checklist empty"
                  }
                />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
