"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, Bell, CalendarClock, Check, CheckCircle2 } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ApplicationStatusBadge } from "@/components/status/status-badge";
import { apiRequest } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/format";
import type { DeadlineRiskItem, NotificationItem } from "@/lib/types";

export default function DeadlinesPage() {
  const [risks, setRisks] = useState<DeadlineRiskItem[]>([]);
  const [summary, setSummary] = useState({ total: 0, critical: 0, high: 0, moderate: 0 });
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  async function loadNotifications() {
    const res = await apiRequest<{
      data: { notifications: NotificationItem[]; unreadCount: number };
    }>("/notifications");
    setNotifications(res.data.notifications);
    setUnreadCount(res.data.unreadCount);
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest<{
        data: {
          risks: DeadlineRiskItem[];
          summary: { total: number; critical: number; high: number; moderate: number };
        };
      }>("/applications/deadline-risks"),
      apiRequest<{
        data: { notifications: NotificationItem[]; unreadCount: number };
      }>("/notifications").catch(() => ({ data: { notifications: [], unreadCount: 0 } })),
    ])
      .then(([riskRes, notifRes]) => {
        if (active) {
          setRisks(riskRes.data.risks);
          setSummary(riskRes.data.summary);
          setNotifications(notifRes.data.notifications);
          setUnreadCount(notifRes.data.unreadCount);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function markRead(id: number) {
    await apiRequest(`/notifications/${id}/read`, { method: "PATCH" });
    await loadNotifications();
  }

  async function markAllRead() {
    await apiRequest("/notifications/read-all", { method: "POST" });
    await loadNotifications();
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <h1 className="font-display text-3xl">Deadlines & Risk Monitor</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Track upcoming application deadlines alongside unresolved checklist items. Submitted, completed, and closed applications are excluded automatically.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-stone bg-cream p-4">
          <p className="text-xs uppercase tracking-wide text-muted">Tracked Risks</p>
          <p className="mt-1 text-2xl font-bold">{summary.total}</p>
        </div>
        <div className="rounded-xl border border-stone bg-cream p-4">
          <p className="text-xs uppercase tracking-wide text-danger">Critical / Past Due</p>
          <p className="mt-1 text-2xl font-bold text-danger">{summary.critical}</p>
        </div>
        <div className="rounded-xl border border-stone bg-cream p-4">
          <p className="text-xs uppercase tracking-wide text-warning">High Risk (≤ 7d)</p>
          <p className="mt-1 text-2xl font-bold text-warning">{summary.high}</p>
        </div>
        <div className="rounded-xl border border-stone bg-cream p-4">
          <p className="text-xs uppercase tracking-wide text-muted">Moderate (≤ 14d)</p>
          <p className="mt-1 text-2xl font-bold">{summary.moderate}</p>
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-48" />
      ) : risks.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="h-6 w-6 text-forest" />}
          title="No urgent deadline risks"
          description="You have no active applications with approaching deadlines or pending tasks."
        />
      ) : (
        <div className="space-y-3">
          {risks.map((risk) => (
            <Link
              key={risk.applicationId}
              href={`/applications/${risk.applicationId}`}
              className="block rounded-xl border border-stone bg-cream p-4 transition-colors hover:bg-paper"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {risk.riskLevel === "CRITICAL" || risk.riskLevel === "PAST_DUE" ? (
                    <AlertTriangle className="h-4 w-4 text-danger" />
                  ) : (
                    <CalendarClock className="h-4 w-4 text-warning" />
                  )}
                  <h2 className="font-semibold text-ink">{risk.applicationName}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      risk.riskLevel === "PAST_DUE" || risk.riskLevel === "CRITICAL"
                        ? "bg-danger/15 text-danger"
                        : risk.riskLevel === "HIGH"
                          ? "bg-warning/15 text-warning"
                          : "bg-stone text-ink-soft"
                    }`}
                  >
                    {risk.riskLevel.replace("_", " ")}
                  </span>
                  <ApplicationStatusBadge status={risk.status} />
                </div>
              </div>
              <p className="mt-2 text-sm text-ink-soft">{risk.message}</p>
              <p className="mt-1 text-xs text-muted">
                Recorded deadline: {formatDate(risk.deadline)} · {risk.totalTasks - risk.pendingTasks}/{risk.totalTasks} checklist tasks done
              </p>
            </Link>
          ))}
        </div>
      )}

      <section className="space-y-3 rounded-xl border border-stone bg-cream p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-forest" />
            <h2 className="font-display text-xl">
              Reminders & Notifications {unreadCount > 0 ? `(${unreadCount} unread)` : ""}
            </h2>
          </div>
          {unreadCount > 0 ? (
            <button
              type="button"
              onClick={() => void markAllRead()}
              className="rounded-md border border-stone bg-paper px-2.5 py-1 text-xs font-medium text-ink hover:bg-stone/50"
            >
              Mark all read
            </button>
          ) : null}
        </div>
        {notifications.length === 0 ? (
          <p className="text-sm text-muted">
            No deadline reminders generated yet. Reminders appear automatically when an active application is within 7 days of its deadline.
          </p>
        ) : (
          <div className="space-y-2">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`flex flex-wrap items-start justify-between gap-3 rounded-lg border p-3 text-sm ${
                  n.isRead ? "border-stone bg-paper/60 text-muted" : "border-forest/30 bg-paper text-ink"
                }`}
              >
                <div>
                  <p className="font-medium">{n.title}</p>
                  <p className="mt-0.5 text-xs">{n.message}</p>
                  <p className="mt-1 text-[11px] text-muted">{formatDateTime(n.createdAt)}</p>
                </div>
                {!n.isRead ? (
                  <button
                    type="button"
                    onClick={() => void markRead(n.id)}
                    className="inline-flex items-center gap-1 rounded-md bg-forest/10 px-2 py-1 text-xs font-medium text-forest hover:bg-forest/20"
                  >
                    <Check className="h-3 w-3" />
                    Mark read
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
