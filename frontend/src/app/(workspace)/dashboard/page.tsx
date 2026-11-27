"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  FileCheck2,
  FileText,
  FolderOpen,
  ListTodo,
  Loader2,
  Plus,
  Sparkles,
  TriangleAlert,
  UploadCloud,
} from "lucide-react";
import { SmartChecklist } from "@/components/checklist/smart-checklist";
import { RecommendationModal } from "@/components/recommendations/recommendation-modal";
import { EligibilityStatusBadge } from "@/components/eligibility/eligibility-status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { ApplicationStatusBadge, DocumentStatusBadge } from "@/components/status/status-badge";
import { useToast } from "@/components/ui/toaster";
import { apiRequest } from "@/lib/api";
import { cn } from "@/lib/cn";
import { generateAndPrintDossier } from "@/lib/dossier";
import { daysUntil, formatDate, formatDateTime } from "@/lib/format";
import { SOURCE_CATALOG, isHistoricalSource } from "@/lib/sources";
import type {
  ApplicantProfile,
  ApplicationDetail,
  ApplicationItem,
  DocumentItem,
  ScholarshipRecommendation,
  SessionUser,
} from "@/lib/types";

export default function DashboardPage() {
  const { push } = useToast();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [recommendations, setRecommendations] = useState<ScholarshipRecommendation[]>([]);
  const [selectedScholarship, setSelectedScholarship] = useState<ScholarshipRecommendation | null>(null);
  const [loading, setLoading] = useState(true);
  const [generatingDossier, setGeneratingDossier] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [session, docs, apps, recs] = await Promise.all([
          apiRequest<{ data: { user: SessionUser } }>("/auth/me"),
          apiRequest<{ data: { documents: DocumentItem[] } }>("/documents"),
          apiRequest<{ data: { applications: ApplicationItem[] } }>("/applications"),
          apiRequest<{ data: { recommendations: ScholarshipRecommendation[] } }>(
            "/recommendations",
          ).catch(() => ({ data: { recommendations: [] } })),
        ]);
        if (!active) return;
        setUser(session.data.user);
        setDocuments(docs.data.documents);
        setApplications(apps.data.applications);
        setRecommendations(recs.data.recommendations);
      } catch (error) {
        if (active) {
          push({
            title: "Could not load dashboard data",
            description: error instanceof Error ? error.message : "Check that the backend and database are running.",
            tone: "danger",
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [push]);

  async function refreshApplications() {
    try {
      const apps = await apiRequest<{ data: { applications: ApplicationItem[] } }>(
        "/applications",
      );
      setApplications(apps.data.applications);
    } catch {
      // ignore
    }
  }

  async function handleGenerateDossier() {
    if (!user) return;
    setGeneratingDossier(true);
    try {
      // Fetch profile and full application details (with checklists) in parallel
      const [profileRes, appsRes] = await Promise.allSettled([
        apiRequest<{ data: { profile: ApplicantProfile | null } }>("/eligibility/profile"),
        Promise.all(
          applications.map((app) =>
            apiRequest<{ data: { application: ApplicationDetail } }>(`/applications/${app.id}`).then(
              (r) => r.data.application,
            ),
          ),
        ),
      ]);

      const profile =
        profileRes.status === "fulfilled" ? profileRes.value.data.profile : null;
      const fullApplications: ApplicationDetail[] =
        appsRes.status === "fulfilled" ? appsRes.value : [];

      generateAndPrintDossier({
        user,
        profile,
        recommendations,
        applications: fullApplications,
        documents,
      });
    } catch {
      push({
        title: "Dossier generation failed",
        description: "Could not load all profile data. Please try again.",
        tone: "danger",
      });
    } finally {
      setGeneratingDossier(false);
    }
  }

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
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 animate-rise">
      {/* SaaS Hero Section */}
      <section className="relative overflow-hidden rounded-2xl border border-stone bg-gradient-to-br from-cream via-cream to-forest-soft/30 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-soft px-3 py-1 text-xs font-semibold text-forest">
                <span className="h-2 w-2 rounded-full bg-forest animate-pulse" />
                Student Workspace
              </span>
              <span className="text-xs text-muted">
                {new Date().toLocaleDateString("en-IN", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl tracking-tight text-ink">
              {greeting}, {user?.username}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-ink-soft">
              Track your scholarship applications, organize official PDFs, check deterministic eligibility,
              and manage document checklists in one private workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/documents"
              className={cn(
                buttonVariants({ size: "md" }),
                "gap-2 shadow-sm font-semibold",
              )}
            >
              <UploadCloud className="h-4 w-4 shrink-0" />
              Upload Notice PDF
            </Link>
            <Link
              href="/applications"
              className={cn(
                buttonVariants({ variant: "secondary", size: "md" }),
                "gap-2",
              )}
            >
              <Plus className="h-4 w-4 shrink-0" />
              New Application
            </Link>
            <button
              onClick={() => void handleGenerateDossier()}
              disabled={generatingDossier || loading}
              className={cn(
                buttonVariants({ variant: "ghost", size: "md" }),
                "gap-2 border border-forest/40 text-forest hover:bg-forest-soft",
              )}
              title="Generate a printable PDF summary of your scholarship readiness"
            >
              {generatingDossier ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
              ) : (
                <FileText className="h-4 w-4 shrink-0" />
              )}
              {generatingDossier ? "Generating…" : "Print Dossier"}
            </button>
          </div>
        </div>
      </section>

      {/* KPI Metric Cards */}
      <section className="grid gap-4 sm:grid-cols-3">
        <article className="rounded-2xl border border-stone bg-cream p-5 shadow-sm hover:border-forest/40 transition-all">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-semibold uppercase tracking-wider">PDFs Processed</span>
            <div className="rounded-xl bg-forest-soft p-2 text-forest">
              <FileCheck2 className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold text-ink">{counts.completed}</span>
            <span className="text-xs text-muted">of {documents.length} total</span>
          </div>
          <p className="mt-2 text-xs text-muted">
            {counts.failed > 0
              ? `${counts.failed} failed upload requires attention`
              : "All documents extracted cleanly"}
          </p>
        </article>

        <article className="rounded-2xl border border-stone bg-cream p-5 shadow-sm hover:border-forest/40 transition-all">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Applications</span>
            <div className="rounded-xl bg-forest-soft p-2 text-forest">
              <FolderOpen className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold text-ink">
              {applications.filter((a) => a.status !== "CLOSED").length}
            </span>
            <span className="text-xs text-muted">in progress</span>
          </div>
          <p className="mt-2 text-xs text-muted">
            Tracked in your private plan
          </p>
        </article>

        <article className="rounded-2xl border border-stone bg-cream p-5 shadow-sm hover:border-forest/40 transition-all">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-semibold uppercase tracking-wider">Pending Tasks</span>
            <div className="rounded-xl bg-amber-100 p-2 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
              <ListTodo className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold text-ink">
              {pendingChecklist.length}
            </span>
            <span className="text-xs text-muted">checklists waiting</span>
          </div>
          <p className="mt-2 text-xs text-muted">
            {pendingChecklist.length === 0
              ? "All checklists up to date"
              : "Review required documents below"}
          </p>
        </article>
      </section>

      {/* AI Scholarship Recommendations Section */}
      <section className="rounded-2xl border border-stone bg-cream p-6 shadow-sm space-y-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-stone/60 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest text-cream shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-2xl text-ink">AI Scholarship Matches</h2>
                <span className="rounded-full bg-forest-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-forest">
                  Verified Rules
                </span>
              </div>
              <p className="text-xs text-muted">
                Personalized against your academic and demographic profile
              </p>
            </div>
          </div>

          <Link
            href="/recommendations"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:text-forest-hover transition-colors"
          >
            Explore all {recommendations.length > 0 ? `(${recommendations.length})` : ""} schemes
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recommendations.length === 0 ? (
          <EmptyState
            className="my-2"
            icon={<Sparkles className="h-6 w-6 text-forest" />}
            title="No scholarship matches found"
            description="Complete your eligibility profile to receive personalized government scholarship recommendations."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {recommendations.slice(0, 3).map((scholarship) => {
              const isHigh = scholarship.match_score >= 80;
              const isMed = scholarship.match_score >= 50 && scholarship.match_score < 80;
              const scoreColor = isHigh
                ? "bg-forest-soft text-forest border-forest/30"
                : isMed
                ? "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/30 dark:text-amber-300"
                : "bg-danger/10 text-danger border-danger/30";

              return (
                <div
                  key={scholarship.id}
                  className="group flex flex-col justify-between rounded-xl border border-stone bg-paper p-5 shadow-sm hover:border-forest/40 hover:shadow-md transition-all duration-150"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-muted">
                        {scholarship.code}
                      </span>
                      <div className={`flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${scoreColor}`}>
                        <Sparkles className="h-3 w-3 shrink-0" />
                        {scholarship.match_score}%
                      </div>
                    </div>

                    <h3 className="font-display text-base font-semibold text-ink line-clamp-2 group-hover:text-forest transition-colors">
                      {scholarship.name}
                    </h3>
                    <p className="text-xs text-muted line-clamp-1">{scholarship.authority}</p>

                    <div className="pt-0.5">
                      <EligibilityStatusBadge status={scholarship.overall_status} />
                    </div>

                    {scholarship.reasons.length > 0 ? (
                      <p className="text-xs text-forest line-clamp-1 flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3 shrink-0" />
                        {scholarship.reasons[0]}
                      </p>
                    ) : scholarship.failed_conditions.length > 0 ? (
                      <p className="text-xs text-danger line-clamp-1 flex items-center gap-1">
                        <TriangleAlert className="h-3 w-3 shrink-0" />
                        {scholarship.failed_conditions[0]}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-5 pt-3.5 border-t border-stone flex items-center justify-between gap-2">
                    <button
                      onClick={() => setSelectedScholarship(scholarship)}
                      className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink font-semibold transition-colors"
                    >
                      <Eye className="h-3.5 w-3.5 shrink-0" />
                      View Audit
                    </button>
                    <a
                      href={scholarship.official_portal_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-forest px-3 py-1.5 text-xs font-semibold text-cream hover:bg-forest/90 transition-colors"
                    >
                      Apply Now
                      <ArrowUpRight className="h-3 w-3 shrink-0" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Smart Checklist Section */}
      <SmartChecklist
        applications={applications}
        onUpdate={refreshApplications}
      />

      {/* 2-Column Section: Deadlines & Documents */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Deadlines */}
        <div className="rounded-2xl border border-stone bg-cream p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl text-ink">Upcoming Deadlines</h2>
            <Clock className="h-4 w-4 text-muted" />
          </div>

          {upcoming.length === 0 ? (
            <p className="text-xs text-muted py-4">
              No application deadlines recorded yet. Add an application deadline to track your schedule.
            </p>
          ) : (
            <ul className="divide-y divide-stone">
              {upcoming.map((item) => (
                <li key={item.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-ink">{item.name}</p>
                    <p className="text-xs text-muted flex items-center gap-1 mt-0.5">
                      <Calendar className="h-3 w-3 shrink-0" />
                      {formatDate(item.deadline)}
                      {item.remaining !== null
                        ? item.remaining < 0
                          ? " · Expired"
                          : ` · ${item.remaining} day${item.remaining === 1 ? "" : "s"} remaining`
                        : ""}
                    </p>
                  </div>
                  <ApplicationStatusBadge status={item.status} />
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recently Extracted Documents */}
        <div className="rounded-2xl border border-stone bg-cream p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl text-ink">Recent Documents</h2>
            <Link href="/documents" className="text-xs font-semibold text-forest hover:underline">
              View workspace →
            </Link>
          </div>

          {documents.length === 0 ? (
            <p className="text-xs text-muted py-4">
              No documents uploaded yet. Upload an official scheme or scholarship PDF to extract requirements.
            </p>
          ) : (
            <ul className="divide-y divide-stone">
              {documents.slice(0, 4).map((doc) => (
                <li key={doc.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{doc.originalName}</p>
                    <p className="text-xs text-muted mt-0.5">
                      {formatDateTime(doc.createdAt)}
                      {doc.pageCount ? ` · ${doc.pageCount} page${Number(doc.pageCount) === 1 ? "" : "s"}` : ""}
                    </p>
                  </div>
                  <DocumentStatusBadge status={doc.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Official Directory Preview */}
      <section className="rounded-2xl border border-stone bg-cream p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl text-ink">Official Scheme Directory</h2>
            <p className="text-xs text-muted">Verified government notices and guidelines</p>
          </div>
          <Link href="/sources" className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline">
            Full directory <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {SOURCE_CATALOG.slice(0, 3).map((source) => (
            <article key={source.id} className="rounded-xl border border-stone bg-paper p-4 space-y-1.5 hover:border-forest/40 transition-colors">
              <span className="font-mono text-[10px] font-semibold text-muted">{source.id}</span>
              <h3 className="text-xs font-semibold text-ink line-clamp-1">{source.title}</h3>
              <p className="text-[11px] text-muted line-clamp-2">
                {isHistoricalSource(source)
                  ? "Historical guideline reference. Verify current notification on official portal."
                  : source.status_note}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Details Audit Modal */}
      <RecommendationModal
        scholarship={selectedScholarship}
        onClose={() => setSelectedScholarship(null)}
      />
    </div>
  );
}
