"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Filter,
  GraduationCap,
  HelpCircle,
  Info,
  RefreshCw,
  Search,
  Sparkles,
  UserCheck,
  XCircle,
} from "lucide-react";
import { ScholarshipCard } from "@/components/recommendations/scholarship-card";
import { RecommendationModal } from "@/components/recommendations/recommendation-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toaster";
import { apiRequest } from "@/lib/api";
import { exportScholarshipsToIcs } from "@/lib/calendar";
import type {
  ApplicantProfile,
  ApplicationItem,
  RecommendationSummary,
  ScholarshipRecommendation,
} from "@/lib/types";

export default function RecommendationsPage() {
  const { push } = useToast();
  const [recommendations, setRecommendations] = useState<ScholarshipRecommendation[]>([]);
  const [profile, setProfile] = useState<ApplicantProfile | null>(null);
  const [summary, setSummary] = useState<RecommendationSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedScholarship, setSelectedScholarship] = useState<ScholarshipRecommendation | null>(null);

  // Tracking state
  const [trackedCodes, setTrackedCodes] = useState<Set<string>>(new Set());
  const [trackingCode, setTrackingCode] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [stateFilter, setStateFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    let active = true;
    async function fetchInitial() {
      try {
        const [recRes, appRes] = await Promise.all([
          apiRequest<{
            data: {
              recommendations: ScholarshipRecommendation[];
              profile: ApplicantProfile | null;
              summary: RecommendationSummary;
            };
          }>("/recommendations"),
          apiRequest<{
            data: {
              applications: ApplicationItem[];
            };
          }>("/applications").catch(() => ({ data: { applications: [] } })),
        ]);

        if (!active) return;
        setRecommendations(recRes.data.recommendations);
        setProfile(recRes.data.profile);
        setSummary(recRes.data.summary);

        const codes = new Set<string>();
        for (const app of appRes.data.applications) {
          for (const rec of recRes.data.recommendations) {
            if (app.name.toLowerCase().includes(rec.code.toLowerCase()) || app.name.toLowerCase().includes(rec.name.toLowerCase())) {
              codes.add(rec.code);
            }
          }
        }
        setTrackedCodes(codes);
      } catch {
        if (!active) return;
        push({
          title: "Could not load recommendations",
          description: "Please check your network connection or try again later.",
          tone: "danger",
        });
      } finally {
        if (active) setLoading(false);
      }
    }
    void fetchInitial();
    return () => {
      active = false;
    };
  }, [push]);

  async function handleTrack(scholarship: ScholarshipRecommendation) {
    if (trackedCodes.has(scholarship.code) || trackingCode === scholarship.code) return;
    setTrackingCode(scholarship.code);
    try {
      const appResult = await apiRequest<{
        data: { application: { id: number; name: string } };
      }>("/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `${scholarship.name} (${scholarship.code})`,
          deadline: scholarship.deadline ? scholarship.deadline.split("T")[0] : null,
        }),
      });

      const newAppId = appResult.data.application.id;

      // Automatically generate personalized checklist for this application
      await apiRequest(`/applications/${newAppId}/generate-checklist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      }).catch(() => null);

      setTrackedCodes((prev) => new Set(prev).add(scholarship.code));
      push({
        title: "Added to Applications",
        description: `Tracking ${scholarship.code}. Document checklist generated.`,
        tone: "success",
      });
    } catch (err) {
      push({
        title: "Could not track scholarship",
        description: err instanceof Error ? err.message : undefined,
        tone: "danger",
      });
    } finally {
      setTrackingCode(null);
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await apiRequest("/recommendations/refresh", { method: "POST" });
      const response = await apiRequest<{
        data: {
          recommendations: ScholarshipRecommendation[];
          profile: ApplicantProfile | null;
          summary: RecommendationSummary;
        };
      }>("/recommendations");
      setRecommendations(response.data.recommendations);
      setProfile(response.data.profile);
      setSummary(response.data.summary);
      push({ title: "Recommendations updated", tone: "success" });
    } catch {
      push({ title: "Refresh failed", tone: "danger" });
    } finally {
      setRefreshing(false);
    }
  }

  // Filter recommendations client-side for instant responsive typing
  const filtered = useMemo(() => {
    return recommendations.filter((item) => {
      // Search filter
      if (search.trim()) {
        const query = search.trim().toLowerCase();
        const matchesName = item.name.toLowerCase().includes(query);
        const matchesCode = item.code.toLowerCase().includes(query);
        const matchesAuth = item.authority.toLowerCase().includes(query);
        if (!matchesName && !matchesCode && !matchesAuth) return false;
      }

      // Category filter
      if (categoryFilter !== "ALL") {
        if (item.target_categories) {
          const cats = item.target_categories.split(",").map((s) => s.trim().toUpperCase());
          if (!cats.includes(categoryFilter) && !cats.includes("GENERAL")) return false;
        }
      }

      // State filter
      if (stateFilter !== "ALL") {
        if (item.target_state && !item.target_state.toLowerCase().includes(stateFilter.toLowerCase())) {
          return false;
        }
      }

      // Status filter
      if (statusFilter !== "ALL") {
        if (item.overall_status !== statusFilter) return false;
      }

      return true;
    });
  }, [recommendations, search, categoryFilter, stateFilter, statusFilter]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <Skeleton className="h-28 w-full rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-4">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-72 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Top Header */}
      <section className="flex flex-col justify-between gap-4 border-b border-stone pb-6 md:flex-row md:items-end">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-forest-soft px-2.5 py-0.5 text-xs font-semibold text-forest">
              <Sparkles className="h-3 w-3" />
              AI Recommendation Engine
            </span>
          </div>
          <h1 className="mt-2 font-display text-3xl">Scholarship Recommendations</h1>
          <p className="mt-1 text-sm text-muted">
            Personalized matches against verified central and state government schemes evaluated
            deterministically against your profile.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              exportScholarshipsToIcs(recommendations);
              push({
                title: "Calendar exported",
                description: "Import the downloaded .ics file into Google or Apple Calendar.",
                tone: "success",
              });
            }}
            className="gap-1.5 text-xs border border-stone/60 hover:border-forest/40 hover:text-forest"
            title="Download iCalendar file with all scheme cutoffs"
          >
            <Calendar className="h-3.5 w-3.5" />
            Sync Deadlines (.ics)
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="gap-1.5 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Link
            href="/eligibility"
            className="inline-flex items-center justify-center rounded-lg bg-forest px-3.5 py-2 text-xs font-medium text-cream hover:bg-forest/90 transition-colors"
          >
            Edit Profile
          </Link>
        </div>
      </section>

      {/* Student Profile Quick Bar */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone bg-cream/50 p-4 text-xs">
        <div className="flex items-center gap-2 text-muted">
          <UserCheck className="h-4 w-4 text-forest shrink-0" />
          <span className="font-semibold text-ink">Active Profile:</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-md border border-stone bg-paper px-2.5 py-1">
            <strong>Category:</strong> {profile?.caste_category || "Not set"}
          </span>
          <span className="rounded-md border border-stone bg-paper px-2.5 py-1">
            <strong>Income:</strong>{" "}
            {profile?.annual_income ? `₹${profile.annual_income.toLocaleString("en-IN")}/yr` : "Not set"}
          </span>
          <span className="rounded-md border border-stone bg-paper px-2.5 py-1">
            <strong>Marks:</strong>{" "}
            {profile?.twelfth_percentage
              ? `${profile.twelfth_percentage}% (12th)`
              : profile?.tenth_percentage
              ? `${profile.tenth_percentage}% (10th)`
              : "Not set"}
          </span>
          <span className="rounded-md border border-stone bg-paper px-2.5 py-1">
            <strong>Domicile:</strong> {profile?.state_of_domicile || "Not set"}
          </span>
          <span className="rounded-md border border-stone bg-paper px-2.5 py-1">
            <strong>Course:</strong> {profile?.course || "Not set"}
          </span>
        </div>

        <Link href="/eligibility" className="text-forest hover:underline font-medium">
          Update info →
        </Link>
      </section>

      {/* Summary KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article className="rounded-xl border border-stone bg-cream p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted">Total Available</span>
            <GraduationCap className="h-4 w-4 text-muted" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold">{summary?.total || 0}</p>
          <p className="mt-1 text-xs text-muted">Official verified schemes</p>
        </article>

        <article className="rounded-xl border border-forest/30 bg-forest-soft/30 p-4">
          <div className="flex items-center justify-between text-forest">
            <span className="text-xs font-semibold">Likely Eligible</span>
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-forest">
            {summary?.likelyEligible || 0}
          </p>
          <p className="mt-1 text-xs text-forest/80">All criteria met</p>
        </article>

        <article className="rounded-xl border border-amber-300 bg-amber-50/50 dark:bg-amber-950/20 p-4">
          <div className="flex items-center justify-between text-amber-800 dark:text-amber-300">
            <span className="text-xs font-semibold">Needs Review</span>
            <HelpCircle className="h-4 w-4" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-amber-800 dark:text-amber-300">
            {summary?.needsReview || 0}
          </p>
          <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">Documents / check needed</p>
        </article>

        <article className="rounded-xl border border-stone bg-cream p-4">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs">Ineligible / Incomplete</span>
            <XCircle className="h-4 w-4" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold">
            {(summary?.likelyIneligible || 0) + (summary?.incompleteData || 0)}
          </p>
          <p className="mt-1 text-xs text-muted">Criteria failed or data missing</p>
        </article>
      </section>

      {/* Filter and Search Bar */}
      <section className="flex flex-col gap-3 rounded-xl border border-stone bg-paper p-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by scheme name, authority, or keywords..."
            className="pl-9 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-muted">
            <Filter className="h-3.5 w-3.5" />
            <span>Filters:</span>
          </div>

          {/* Category Dropdown */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-stone bg-paper px-2.5 py-1.5 text-xs text-ink focus:outline-none focus:ring-1 focus:ring-forest"
          >
            <option value="ALL">All Categories</option>
            <option value="GENERAL">General</option>
            <option value="OBC">OBC</option>
            <option value="SC">SC</option>
            <option value="ST">ST</option>
            <option value="EWS">EWS</option>
          </select>

          {/* State Dropdown */}
          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="rounded-lg border border-stone bg-paper px-2.5 py-1.5 text-xs text-ink focus:outline-none focus:ring-1 focus:ring-forest"
          >
            <option value="ALL">All States / Central</option>
            <option value="Haryana">Haryana</option>
          </select>

          {/* Status Dropdown */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-stone bg-paper px-2.5 py-1.5 text-xs text-ink focus:outline-none focus:ring-1 focus:ring-forest"
          >
            <option value="ALL">All Statuses</option>
            <option value="LIKELY_ELIGIBLE">Likely Eligible</option>
            <option value="NEEDS_REVIEW">Needs Review</option>
            <option value="LIKELY_INELIGIBLE">Ineligible</option>
            <option value="INCOMPLETE_DATA">Incomplete Data</option>
          </select>

          {(search || categoryFilter !== "ALL" || stateFilter !== "ALL" || statusFilter !== "ALL") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setCategoryFilter("ALL");
                setStateFilter("ALL");
                setStatusFilter("ALL");
              }}
              className="text-xs text-muted hover:text-ink"
            >
              Reset
            </Button>
          )}
        </div>
      </section>

      {/* Recommendations Cards Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<AlertCircle className="h-6 w-6" />}
          title="No scholarships found"
          description="Try adjusting your filters, searching for a different keyword, or updating your student profile."
        />
      ) : (
        <section className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <ScholarshipCard
              key={item.id}
              scholarship={item}
              onViewDetails={(sch) => setSelectedScholarship(sch)}
              onTrack={handleTrack}
              isTracked={trackedCodes.has(item.code)}
              isTracking={trackingCode === item.code}
            />
          ))}
        </section>
      )}

      {/* Safety Notice Disclaimer */}
      <section className="rounded-xl border border-stone bg-cream/70 p-4 text-xs text-muted flex items-start gap-3">
        <Info className="h-4 w-4 text-forest shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-ink">FormSaathi Guarantee Disclaimer</p>
          <p className="leading-relaxed">
            Match scores and eligibility evaluations are automated decision aids based on published
            guidelines and student-provided data. A high match score does NOT guarantee scholarship sanction,
            quota reservation, or funds approval. Always verify official notifications on the respective
            ministry or state portals before applying.
          </p>
        </div>
      </section>

      {/* Details Modal */}
      <RecommendationModal
        scholarship={selectedScholarship}
        onClose={() => setSelectedScholarship(null)}
        onTrack={handleTrack}
        isTracked={selectedScholarship ? trackedCodes.has(selectedScholarship.code) : false}
        isTracking={selectedScholarship ? trackingCode === selectedScholarship.code : false}
      />
    </div>
  );
}
