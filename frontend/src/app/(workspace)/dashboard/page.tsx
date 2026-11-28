"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  FileCheck2,
  FileText,
  FolderOpen,
  Landmark,
  ListTodo,
  Loader2,
  Plus,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  UploadCloud,
} from "lucide-react";
import { SmartChecklist } from "@/components/checklist/smart-checklist";
import { RecommendationModal } from "@/components/recommendations/recommendation-modal";
import { EligibilityStatusBadge } from "@/components/eligibility/eligibility-status-badge";
import { ProfileOnboardingModal } from "@/components/eligibility/profile-onboarding-modal";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ApplicationStatusBadge, DocumentStatusBadge } from "@/components/status/status-badge";
import { useToast } from "@/components/ui/toaster";
import { apiRequest } from "@/lib/api";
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
  const [profile, setProfile] = useState<ApplicantProfile | null>(null);
  const [showProfilePrompt, setShowProfilePrompt] = useState(false);
  const [selectedScholarship, setSelectedScholarship] = useState<ScholarshipRecommendation | null>(null);
  const [loading, setLoading] = useState(true);
  const [generatingDossier, setGeneratingDossier] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [session, docs, apps, recs, prof] = await Promise.all([
          apiRequest<{ data: { user: SessionUser } }>("/auth/me"),
          apiRequest<{ data: { documents: DocumentItem[] } }>("/documents"),
          apiRequest<{ data: { applications: ApplicationItem[] } }>("/applications"),
          apiRequest<{ data: { recommendations: ScholarshipRecommendation[] } }>(
            "/recommendations",
          ).catch(() => ({ data: { recommendations: [] } })),
          apiRequest<{ data: { profile: ApplicantProfile | null } }>(
            "/eligibility/profile",
          ).catch(() => ({ data: { profile: null } })),
        ]);
        if (!active) return;
        setUser(session.data.user);
        setDocuments(docs.data.documents);
        setApplications(apps.data.applications);
        setRecommendations(recs.data.recommendations);
        const loadedProfile = prof.data.profile;
        setProfile(loadedProfile);

        const isIncomplete =
          !loadedProfile ||
          (loadedProfile.annual_income === null &&
            !loadedProfile.caste_category &&
            !loadedProfile.state_of_domicile &&
            loadedProfile.twelfth_percentage === null);
        const dismissed =
          typeof window !== "undefined" &&
          window.sessionStorage.getItem("formsaathi-profile-prompt-dismissed") === "1";
        if (isIncomplete && !dismissed) {
          setShowProfilePrompt(true);
        }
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

  async function refreshRecommendations() {
    try {
      const recs = await apiRequest<{ data: { recommendations: ScholarshipRecommendation[] } }>(
        "/recommendations",
      );
      setRecommendations(recs.data.recommendations);
    } catch {
      // ignore
    }
  }

  function dismissProfilePrompt() {
    setShowProfilePrompt(false);
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem("formsaathi-profile-prompt-dismissed", "1");
    }
  }

  async function handleGenerateDossier() {
    if (!user) return;
    setGeneratingDossier(true);
    try {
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

  const activeApplications = applications.filter((a) => a.status !== "CLOSED").length;
  const nextDeadline = upcoming[0] ?? null;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-7 animate-rise">
      {/* Cinematic Sovereign Command Header */}
      <section className="relative overflow-hidden rounded-2xl border border-stone-strong/40 bg-[#0d191e] text-[#f3f0e8] shadow-lift-hover">
        <div className="tricolor-rule h-[3px] w-full" aria-hidden />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-15"
          style={{
            backgroundImage: "radial-gradient(circle, rgba(250,248,243,0.35) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
        <div className="relative flex flex-col justify-between gap-6 p-6 sm:p-8 lg:flex-row lg:items-end">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#e08d44]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#3ba87a]" />
                Citizen Command Desk
              </span>
              <span className="font-mono text-xs text-[#9cb0b9]">
                {new Date().toLocaleDateString("en-IN", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#faf8f3] sm:text-4xl">
              {greeting}, {user?.username}
            </h1>
            <p className="max-w-2xl text-sm leading-6 text-[#c7c2b6]">
              Every eligibility check, enclosure audit, and statutory deadline in your workspace is
              traced directly to its primary official notice.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/documents"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#e08d44] px-4 text-sm font-semibold text-[#12181d] shadow-xs transition-colors hover:bg-[#eda463]"
            >
              <UploadCloud className="h-4 w-4 shrink-0" />
              Upload Official Notice
            </Link>
            <Link
              href="/applications"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 text-sm font-semibold text-[#faf8f3] transition-colors hover:bg-white/10"
            >
              <Plus className="h-4 w-4 shrink-0" />
              New Filing
            </Link>
            <button
              onClick={() => void handleGenerateDossier()}
              disabled={generatingDossier || loading}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-[#45a2b5]/40 bg-[#45a2b5]/10 px-4 text-sm font-semibold text-[#8ed4e2] transition-colors hover:bg-[#45a2b5]/20 disabled:opacity-50"
              title="Generate a printable official dossier of your readiness"
            >
              {generatingDossier ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
              ) : (
                <FileText className="h-4 w-4 shrink-0" />
              )}
              {generatingDossier ? "Preparing…" : "Export Dossier"}
            </button>
            <button
              type="button"
              onClick={() => setShowProfilePrompt(true)}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 text-sm font-semibold text-[#faf8f3] transition-colors hover:bg-white/10"
            >
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#e08d44]" />
              Edit Profile
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column Executive Telemetry Strip */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article className="rounded-2xl border border-stone bg-cream p-5 shadow-lift hover:border-forest/40 transition-colors">
          <div className="flex items-center justify-between text-muted">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider">Vault Integrity</span>
            <div className="rounded-lg bg-forest-soft p-2 text-forest">
              <FileCheck2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold text-ink">{counts.completed}</span>
            <span className="text-xs text-muted">of {documents.length} verified</span>
          </div>
          <p className="mt-2 text-xs text-muted">
            {counts.failed > 0
              ? `${counts.failed} document requires re-upload`
              : "All notices extracted cleanly"}
          </p>
        </article>

        <article className="rounded-2xl border border-stone bg-cream p-5 shadow-lift hover:border-forest/40 transition-colors">
          <div className="flex items-center justify-between text-muted">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider">Active Filings</span>
            <div className="rounded-lg bg-forest-soft p-2 text-forest">
              <FolderOpen className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold text-ink">{activeApplications}</span>
            <span className="text-xs text-muted">in preparation</span>
          </div>
          <p className="mt-2 text-xs text-muted">
            Tracked in your private workspace
          </p>
        </article>

        <article className="rounded-2xl border border-stone bg-cream p-5 shadow-lift hover:border-forest/40 transition-colors">
          <div className="flex items-center justify-between text-muted">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider">Pending Steps</span>
            <div className="rounded-lg bg-terracotta-soft p-2 text-terracotta">
              <ListTodo className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold text-ink">{pendingChecklist.length}</span>
            <span className="text-xs text-muted">checklists open</span>
          </div>
          <p className="mt-2 text-xs text-muted">
            {pendingChecklist.length === 0
              ? "All enclosure checklists complete"
              : "Review required enclosures below"}
          </p>
        </article>

        <article className="rounded-2xl border border-stone bg-cream p-5 shadow-lift hover:border-forest/40 transition-colors">
          <div className="flex items-center justify-between text-muted">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider">Next Cutoff</span>
            <div className="rounded-lg bg-terracotta-soft p-2 text-terracotta">
              <CalendarClock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold text-ink">
              {nextDeadline && nextDeadline.remaining !== null
                ? nextDeadline.remaining < 0
                  ? "Past"
                  : `${nextDeadline.remaining}d`
                : "—"}
            </span>
            <span className="text-xs text-muted">
              {nextDeadline ? formatDate(nextDeadline.deadline) : "No cutoff set"}
            </span>
          </div>
          <p className="mt-2 truncate text-xs text-muted">
            {nextDeadline ? nextDeadline.name : "Add a deadline in Applications"}
          </p>
        </article>
      </section>

      {/* Verified Scheme Matches */}
      <section className="rounded-2xl border border-stone bg-cream p-6 shadow-lift space-y-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-stone pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest text-[#faf8f3] shadow-xs dark:bg-[#196575]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl sm:text-2xl text-ink">Verified Scheme Matches</h2>
                <span className="rounded-full bg-forest-soft px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-forest">
                  Rule-Bound
                </span>
              </div>
              <p className="text-xs text-muted">
                Matched deterministically against your applicant profile and declared thresholds
              </p>
            </div>
          </div>

          <Link
            href="/recommendations"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:underline"
          >
            View all {recommendations.length > 0 ? `(${recommendations.length})` : ""} schemes
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recommendations.length === 0 ? (
          <EmptyState
            className="my-2"
            icon={<Sparkles className="h-6 w-6 text-forest" />}
            title="No scheme matches evaluated yet"
            description="Complete your eligibility profile to match your credentials against verified government schemes."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {recommendations.slice(0, 3).map((scholarship) => {
              const isHigh = scholarship.match_score >= 80;
              const isMed = scholarship.match_score >= 50 && scholarship.match_score < 80;
              const scoreColor = isHigh
                ? "bg-forest-soft text-forest border-forest/30"
                : isMed
                ? "bg-terracotta-soft text-terracotta border-terracotta/30"
                : "bg-danger/10 text-danger border-danger/30";

              return (
                <div
                  key={scholarship.id}
                  className="group flex flex-col justify-between rounded-xl border border-stone bg-paper p-5 hover:border-forest/40 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-muted">
                        {scholarship.code}
                      </span>
                      <div className={`flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${scoreColor}`}>
                        {scholarship.match_score}%
                      </div>
                    </div>

                    <h3 className="font-display text-base font-bold text-ink line-clamp-2 group-hover:text-forest transition-colors">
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
                      className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-muted hover:text-ink font-semibold transition-colors"
                    >
                      <Eye className="h-3.5 w-3.5 shrink-0" />
                      Audit Details
                    </button>
                    <a
                      href={scholarship.official_portal_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-forest px-3 py-1.5 text-xs font-semibold text-[#faf8f3] hover:bg-forest-hover transition-colors dark:bg-[#196575] dark:hover:bg-[#1f778a]"
                    >
                      Official Portal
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

      {/* 2-Column Section: Statutory Cutoffs & Recent Archive */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-stone bg-cream p-5 shadow-lift space-y-4">
          <div className="flex items-center justify-between border-b border-stone pb-3">
            <h2 className="font-display text-lg text-ink">Statutory Deadlines</h2>
            <Clock className="h-4 w-4 text-terracotta" />
          </div>

          {upcoming.length === 0 ? (
            <p className="text-xs text-muted py-4">
              No application deadlines recorded yet. Set a closing date on an application to monitor urgency.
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

        <div className="rounded-2xl border border-stone bg-cream p-5 shadow-lift space-y-4">
          <div className="flex items-center justify-between border-b border-stone pb-3">
            <h2 className="font-display text-lg text-ink">Document Archive</h2>
            <Link href="/documents" className="text-xs font-semibold text-forest hover:underline">
              Open vault →
            </Link>
          </div>

          {documents.length === 0 ? (
            <p className="text-xs text-muted py-4">
              No notices archived yet. Upload an official PDF or scanned circular to extract requirements.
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
      <section className="rounded-2xl border border-stone bg-cream p-5 shadow-lift space-y-4">
        <div className="flex items-center justify-between border-b border-stone pb-3">
          <div className="flex items-center gap-2.5">
            <Landmark className="h-4 w-4 text-forest" />
            <div>
              <h2 className="font-display text-lg text-ink">Official Scheme Registry</h2>
              <p className="text-xs text-muted">Primary ministry circulars and statutory portals</p>
            </div>
          </div>
          <Link href="/sources" className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline">
            Full registry <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {SOURCE_CATALOG.slice(0, 3).map((source) => (
            <article key={source.id} className="rounded-xl border border-stone bg-paper p-4 space-y-1.5 hover:border-forest/40 transition-colors">
              <span className="font-mono text-[10px] font-semibold text-terracotta">{source.id}</span>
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

      <RecommendationModal
        scholarship={selectedScholarship}
        onClose={() => setSelectedScholarship(null)}
      />

      <ProfileOnboardingModal
        open={showProfilePrompt}
        initialProfile={profile}
        onClose={dismissProfilePrompt}
        onSaved={(saved) => {
          setProfile(saved);
          setShowProfilePrompt(false);
          void refreshRecommendations();
        }}
      />
    </div>
  );
}
