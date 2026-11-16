"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  FileCheck2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toaster";
import { apiRequest } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import type { ApplicationItem, ChecklistItem } from "@/lib/types";

type FilterMode = "ALL" | "PENDING" | "UPLOADED";

interface SmartChecklistProps {
  applications: ApplicationItem[];
  onUpdate?: () => void;
  className?: string;
  initialApplicationId?: number;
}

export function SmartChecklist({
  applications,
  onUpdate,
  className,
  initialApplicationId,
}: SmartChecklistProps) {
  const { push } = useToast();
  const [selectedAppIdOverride, setSelectedAppIdOverride] = useState<number | null>(
    initialApplicationId ?? null,
  );

  const selectedAppId = selectedAppIdOverride ?? applications[0]?.id ?? null;

  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [filter, setFilter] = useState<FilterMode>("ALL");
  const [togglingId, setTogglingId] = useState<number | null>(null);

  // Load checklist items for selected application
  useEffect(() => {
    if (!selectedAppId) return;
    let active = true;
    async function fetchItems() {
      setLoading(true);
      try {
        const res = await apiRequest<{
          data: { application: { checklist: ChecklistItem[] } };
        }>(`/applications/${selectedAppId}`);
        if (active) {
          setChecklist(res.data.application.checklist || []);
        }
      } catch {
        if (active) setChecklist([]);
      } finally {
        if (active) setLoading(false);
      }
    }
    void fetchItems();
    return () => {
      active = false;
    };
  }, [selectedAppId]);

  const selectedApp = useMemo(
    () => applications.find((a) => a.id === selectedAppId),
    [applications, selectedAppId],
  );

  const stats = useMemo(() => {
    const total = checklist.length;
    const uploaded = checklist.filter((i) => i.completed).length;
    const pending = total - uploaded;
    const percentage = total === 0 ? 0 : Math.round((uploaded / total) * 100);
    return { total, uploaded, pending, percentage };
  }, [checklist]);

  const filteredItems = useMemo(() => {
    if (filter === "PENDING") {
      return checklist.filter((i) => !i.completed);
    }
    if (filter === "UPLOADED") {
      return checklist.filter((i) => i.completed);
    }
    return checklist;
  }, [checklist, filter]);

  // Generate Smart Checklist via AI
  async function handleGenerate() {
    setGenerating(true);
    try {
      const endpoint = selectedAppId
        ? `/applications/${selectedAppId}/generate-checklist`
        : "/applications/smart-checklist/generate";

      const res = await apiRequest<{
        message?: string;
        data: {
          applicationId: number;
          generatedCount: number;
          totalCount: number;
          checklist: ChecklistItem[];
        };
      }>(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      if (!selectedAppId && res.data.applicationId) {
        setSelectedAppIdOverride(res.data.applicationId);
      }
      setChecklist(res.data.checklist || []);
      push({
        title: "Smart Checklist Ready",
        description:
          res.message ||
          `Generated ${res.data.generatedCount} document checklist items.`,
        tone: "success",
      });
      if (onUpdate) onUpdate();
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

  // Toggle item status between Uploaded and Pending
  async function handleToggle(item: ChecklistItem) {
    if (!selectedAppId || togglingId !== null) return;
    const nextCompleted = !item.completed;
    setTogglingId(item.id);

    // Optimistic update
    setChecklist((prev) =>
      prev.map((i) =>
        i.id === item.id ? { ...i, completed: nextCompleted } : i,
      ),
    );

    try {
      await apiRequest(
        `/applications/${selectedAppId}/checklist/${item.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ completed: nextCompleted }),
        },
      );
      push({
        title: nextCompleted ? "Document Uploaded" : "Document Pending",
        description: `"${item.title}" marked as ${
          nextCompleted ? "uploaded" : "pending"
        }.`,
        tone: nextCompleted ? "success" : "default",
      });
      if (onUpdate) onUpdate();
    } catch (err) {
      // Revert optimistic update
      setChecklist((prev) =>
        prev.map((i) =>
          i.id === item.id ? { ...i, completed: item.completed } : i,
        ),
      );
      push({
        title: "Update failed",
        description: err instanceof Error ? err.message : undefined,
        tone: "danger",
      });
    } finally {
      setTogglingId(null);
    }
  }

  // Add custom item
  async function handleAdd(event: FormEvent) {
    event.preventDefault();
    if (!selectedAppId || !newTitle.trim()) return;
    try {
      const res = await apiRequest<{ data: { item: ChecklistItem } }>(
        `/applications/${selectedAppId}/checklist`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: newTitle.trim() }),
        },
      );
      setChecklist((prev) => [...prev, res.data.item]);
      setNewTitle("");
      push({
        title: "Document Added",
        description: `Added "${newTitle.trim()}" to checklist.`,
        tone: "success",
      });
      if (onUpdate) onUpdate();
    } catch (err) {
      push({
        title: "Could not add document",
        description: err instanceof Error ? err.message : undefined,
        tone: "danger",
      });
    }
  }

  // Delete item
  async function handleDelete(itemId: number, title: string) {
    if (!selectedAppId) return;
    try {
      await apiRequest(`/applications/${selectedAppId}/checklist/${itemId}`, {
        method: "DELETE",
      });
      setChecklist((prev) => prev.filter((i) => i.id !== itemId));
      push({
        title: "Document Removed",
        description: `Removed "${title}" from checklist.`,
        tone: "default",
      });
      if (onUpdate) onUpdate();
    } catch (err) {
      push({
        title: "Could not remove item",
        description: err instanceof Error ? err.message : undefined,
        tone: "danger",
      });
    }
  }

  return (
    <section
      className={cn(
        "rounded-xl border border-stone bg-cream p-5 shadow-sm",
        className,
      )}
    >
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-stone pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-forest-soft text-forest">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl text-ink">
                Smart Document Checklist
              </h2>
              <span className="rounded-full bg-forest-soft px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-forest">
                AI Powered
              </span>
            </div>
            <p className="mt-1 text-sm text-ink-soft">
              Mandatory documents identified from scholarship circulars and
              tailored to your applicant profile.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {applications.length > 1 ? (
            <select
              value={selectedAppId ?? ""}
              onChange={(e) => setSelectedAppIdOverride(Number(e.target.value))}
              aria-label="Select scholarship application"
              className="h-9 rounded-lg border border-stone-strong bg-cream px-3 text-xs font-medium text-ink transition-colors focus:border-forest focus:outline-none"
            >
              {applications.map((app) => (
                <option key={app.id} value={app.id}>
                  {app.name}
                </option>
              ))}
            </select>
          ) : null}

          <Button
            size="sm"
            onClick={handleGenerate}
            disabled={generating}
            className="gap-1.5"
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
      </div>

      {/* Progress & Summary Bar */}
      {selectedApp && (
        <div className="mt-5 rounded-lg border border-stone bg-paper p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium text-muted">
                Application:{" "}
                <span className="font-semibold text-ink">
                  {selectedApp.name}
                </span>
              </p>
              <p className="mt-0.5 text-sm font-semibold text-ink">
                {stats.total === 0
                  ? "Checklist not generated yet"
                  : `${stats.uploaded} of ${stats.total} documents uploaded (${stats.percentage}%)`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="forest" className="gap-1 px-2.5 py-1 text-xs">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {stats.uploaded} Uploaded
              </Badge>
              <Badge tone="terracotta" className="gap-1 px-2.5 py-1 text-xs">
                <Clock className="h-3.5 w-3.5" />
                {stats.pending} Pending
              </Badge>
            </div>
          </div>
          <Progress
            className="mt-3"
            value={stats.percentage}
            label={
              stats.total > 0
                ? `${stats.uploaded} of ${stats.total} complete`
                : undefined
            }
          />
        </div>
      )}

      {/* Filter Tabs */}
      {checklist.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-stone pb-3">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setFilter("ALL")}
              className={cn(
                "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                filter === "ALL"
                  ? "bg-ink text-cream"
                  : "bg-paper text-ink-soft hover:bg-stone",
              )}
            >
              All ({stats.total})
            </button>
            <button
              type="button"
              onClick={() => setFilter("PENDING")}
              className={cn(
                "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                filter === "PENDING"
                  ? "bg-terracotta text-cream"
                  : "bg-paper text-ink-soft hover:bg-stone",
              )}
            >
              Pending ({stats.pending})
            </button>
            <button
              type="button"
              onClick={() => setFilter("UPLOADED")}
              className={cn(
                "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                filter === "UPLOADED"
                  ? "bg-forest text-cream"
                  : "bg-paper text-ink-soft hover:bg-stone",
              )}
            >
              Uploaded ({stats.uploaded})
            </button>
          </div>
          <span className="text-xs text-muted">
            Click status pill to mark uploaded or pending
          </span>
        </div>
      )}

      {/* Items List / Loading / Empty */}
      <div className="mt-4">
        {loading ? (
          <div className="space-y-2 py-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : checklist.length === 0 ? (
          <EmptyState
            className="my-3 py-8"
            icon={<FileCheck2 className="h-8 w-8 text-forest" />}
            title="No checklist generated yet"
            description="Use our AI requirement extraction system to automatically analyze your uploaded scholarship PDFs and profile, creating a personalized list of required documents."
            action={
              <Button
                onClick={handleGenerate}
                disabled={generating}
                className="gap-2"
              >
                <Sparkles className="h-4 w-4" />
                {generating
                  ? "Analyzing requirements..."
                  : "Generate Smart Checklist"}
              </Button>
            }
          />
        ) : filteredItems.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">
            No {filter.toLowerCase()} documents found.
          </p>
        ) : (
          <ul className="divide-y divide-stone">
            {filteredItems.map((item) => {
              const isToggling = togglingId === item.id;
              return (
                <li
                  key={item.id}
                  className="group flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => void handleToggle(item)}
                      disabled={isToggling}
                      title={
                        item.completed
                          ? "Mark as pending"
                          : "Mark as uploaded"
                      }
                      className={cn(
                        "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors",
                        item.completed
                          ? "border-forest bg-forest text-cream"
                          : "border-stone-strong bg-cream text-transparent hover:border-forest",
                      )}
                    >
                      <CheckCircle2
                        className={cn(
                          "h-4 w-4",
                          item.completed ? "opacity-100" : "opacity-0",
                        )}
                      />
                    </button>
                    <div>
                      <p
                        className={cn(
                          "text-sm font-medium transition-colors",
                          item.completed
                            ? "text-muted line-through"
                            : "text-ink",
                        )}
                      >
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        Recorded {formatDateTime(item.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button
                      type="button"
                      onClick={() => void handleToggle(item)}
                      disabled={isToggling}
                      className="cursor-pointer transition-transform active:scale-95"
                    >
                      {item.completed ? (
                        <Badge
                          tone="forest"
                          className="gap-1 border border-forest/30 font-medium hover:bg-forest/20"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Uploaded
                        </Badge>
                      ) : (
                        <Badge
                          tone="terracotta"
                          className="gap-1 border border-terracotta/30 font-medium hover:bg-terracotta/20"
                        >
                          <Clock className="h-3 w-3" />
                          Pending
                        </Badge>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDelete(item.id, item.title)}
                      title="Remove document"
                      className="rounded p-1 text-muted opacity-60 transition-opacity hover:text-danger group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Add Custom Document Form */}
      {selectedApp && (
        <form
          onSubmit={handleAdd}
          className="mt-5 flex gap-2 border-t border-stone pt-4"
        >
          <div className="flex-1">
            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Add another required document (e.g. Hostel Fee Receipt, Gap Certificate)..."
              className="h-10 text-sm"
            />
          </div>
          <Button type="submit" size="sm" className="gap-1.5 shrink-0">
            <Plus className="h-4 w-4" />
            Add Document
          </Button>
        </form>
      )}
    </section>
  );
}
