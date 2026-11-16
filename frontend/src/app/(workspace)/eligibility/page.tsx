/*
 * FormSaathi — Eligibility Check Page
 * Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
 */
"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, User, FileSearch } from "lucide-react";
import { EligibilityStatusBadge } from "@/components/eligibility/eligibility-status-badge";
import { RequirementCard } from "@/components/eligibility/requirement-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toaster";
import { apiRequest } from "@/lib/api";
import type {
  ApplicantProfile,
  ExtractedRequirement,
  EligibilityEvaluation,
  ApplicationItem,
} from "@/lib/types";

export default function EligibilityPage() {
  const { push } = useToast();
  const [profile, setProfile] = useState<ApplicantProfile | null>(null);
  const [requirements, setRequirements] = useState<ExtractedRequirement[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [evaluation, setEvaluation] = useState<EligibilityEvaluation | null>(null);
  const [selectedApp, setSelectedApp] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [profileRes, reqRes, appRes] = await Promise.allSettled([
          apiRequest<{ data: { profile: ApplicantProfile | null } }>("/eligibility/profile"),
          apiRequest<{ data: { requirements: ExtractedRequirement[] } }>("/eligibility/requirements"),
          apiRequest<{ data: { applications: ApplicationItem[] } }>("/applications"),
        ]);
        if (!active) return;
        if (profileRes.status === "fulfilled") setProfile(profileRes.value.data.profile);
        if (reqRes.status === "fulfilled") setRequirements(reqRes.value.data.requirements);
        if (appRes.status === "fulfilled") {
          const apps = appRes.value.data.applications;
          setApplications(apps);
          if (apps.length > 0) setSelectedApp(String(apps[0].id));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSaving(true);
    try {
      const payload = {
        annual_income: data.get("annual_income") ? Number(data.get("annual_income")) : null,
        caste_category: (data.get("caste_category") as string) || null,
        tenth_percentage: data.get("tenth_percentage") ? Number(data.get("tenth_percentage")) : null,
        twelfth_percentage: data.get("twelfth_percentage") ? Number(data.get("twelfth_percentage")) : null,
        date_of_birth: (data.get("date_of_birth") as string) || null,
        state_of_domicile: (data.get("state_of_domicile") as string) || null,
      };
      const result = await apiRequest<{ data: { profile: ApplicantProfile } }>("/eligibility/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      setProfile(result.data.profile);
      push({ title: "Profile saved", tone: "success" });
    } catch {
      push({ title: "Could not save profile", tone: "danger" });
    } finally {
      setSaving(false);
    }
  }

  async function evaluate() {
    if (!selectedApp) return;
    setEvaluating(true);
    setEvaluation(null);
    try {
      const result = await apiRequest<{ data: EligibilityEvaluation }>(
        `/eligibility/evaluate/${selectedApp}`,
        { method: "POST" },
      );
      setEvaluation(result.data);
    } catch (error) {
      push({
        title: "Evaluation failed",
        description: error instanceof Error ? error.message : undefined,
        tone: "danger",
      });
    } finally {
      setEvaluating(false);
    }
  }

  async function reviewRequirement(id: number, status: "CONFIRMED" | "REJECTED") {
    try {
      await apiRequest(`/eligibility/requirements/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ review_status: status }),
      });
      setRequirements((prev) =>
        prev.map((r) => (r.id === id ? { ...r, review_status: status } : r)),
      );
      push({ title: `Requirement ${status.toLowerCase()}`, tone: "success" });
    } catch {
      push({ title: "Could not update requirement", tone: "danger" });
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  const states = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
    "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand",
    "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
    "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan",
    "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh",
    "Uttarakhand", "West Bengal",
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="max-w-2xl">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-6 w-6 text-terracotta" />
          <h1 className="font-display text-3xl">Eligibility Check</h1>
        </div>
        <p className="mt-2 text-sm leading-6 text-muted">
          Automatic requirement detection from your uploaded PDFs — for
          scholarships, government schemes, employment programmes, and public
          services. Review each extracted item before running an evaluation.
          Results are reference-only.
        </p>
      </header>

      {/* ---- Profile Section ---- */}
      <section className="rounded-xl border border-stone bg-cream p-6">
        <div className="flex items-center gap-2 mb-4">
          <User className="h-4 w-4 text-muted" />
          <h2 className="font-display text-xl">Your Profile</h2>
        </div>
        <form onSubmit={saveProfile} className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div>
            <Label htmlFor="annual_income">Annual Family Income (₹)</Label>
            <Input id="annual_income" name="annual_income" type="number" min={0}
              defaultValue={profile?.annual_income ?? ""} placeholder="e.g. 450000" />
          </div>
          <div>
            <Label htmlFor="caste_category">Category</Label>
            <select id="caste_category" name="caste_category"
              defaultValue={profile?.caste_category ?? ""}
              className="mt-1 block w-full rounded-md border border-stone bg-paper px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none">
              <option value="">Select category</option>
              {["GENERAL", "OBC", "SC", "ST", "EWS"].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="state_of_domicile">State of Domicile</Label>
            <select id="state_of_domicile" name="state_of_domicile"
              defaultValue={profile?.state_of_domicile ?? ""}
              className="mt-1 block w-full rounded-md border border-stone bg-paper px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none">
              <option value="">Select state</option>
              {states.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <Label htmlFor="tenth_percentage">10th Percentage</Label>
            <Input id="tenth_percentage" name="tenth_percentage" type="number"
              min={0} max={100} step={0.01}
              defaultValue={profile?.tenth_percentage ?? ""} placeholder="e.g. 78.5" />
          </div>
          <div>
            <Label htmlFor="twelfth_percentage">12th Percentage</Label>
            <Input id="twelfth_percentage" name="twelfth_percentage" type="number"
              min={0} max={100} step={0.01}
              defaultValue={profile?.twelfth_percentage ?? ""} placeholder="e.g. 72.0" />
          </div>
          <div>
            <Label htmlFor="date_of_birth">Date of Birth</Label>
            <Input id="date_of_birth" name="date_of_birth" type="date"
              defaultValue={profile?.date_of_birth ?? ""} />
          </div>
          <div className="flex items-end md:col-span-2 lg:col-span-3">
            <Button type="submit" disabled={saving} className="w-full md:w-auto">
              {saving ? "Saving..." : "Save Profile"}
            </Button>
          </div>
        </form>
      </section>

      {/* ---- Requirements Section ---- */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <FileSearch className="h-4 w-4 text-muted" />
          <h2 className="font-display text-xl">Extracted Requirements</h2>
          <span className="ml-auto text-sm text-muted">{requirements.length} found</span>
        </div>

        {requirements.length === 0 ? (
          <EmptyState
            icon={<FileSearch className="h-6 w-6" />}
            title="No requirements extracted yet"
            description="Upload an official scheme or scholarship PDF from the Documents page. Requirements will be extracted automatically."
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {requirements.map((req) => (
              <RequirementCard
                key={req.id}
                requirement={req}
                result={evaluation?.requirement_results?.find(
                  (r) => r.requirement_type === req.requirement_type,
                )}
                onReview={reviewRequirement}
              />
            ))}
          </div>
        )}
      </section>

      {/* ---- Evaluation Section ---- */}
      {requirements.length > 0 && profile && (
        <section className="rounded-xl border border-stone bg-cream p-6">
          <h2 className="font-display text-xl mb-4">Run Evaluation</h2>
          <div className="flex flex-wrap gap-4 items-end">
            <div>
              <Label htmlFor="app-select">Select Application</Label>
              <select id="app-select" value={selectedApp}
                onChange={(e) => setSelectedApp(e.target.value)}
                className="mt-1 block rounded-md border border-stone bg-paper px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none">
                {applications.map((app) => (
                  <option key={app.id} value={String(app.id)}>{app.name}</option>
                ))}
              </select>
            </div>
            <Button onClick={evaluate} disabled={evaluating || !selectedApp}>
              {evaluating ? "Evaluating..." : "Check Eligibility"}
            </Button>
          </div>

          {evaluation && (
            <div className="mt-6 space-y-4 animate-rise">
              <div className="flex items-center gap-3">
                <EligibilityStatusBadge status={evaluation.overall_status} />
                <span className="text-sm text-muted">
                  {evaluation.summary.meets} meets · {evaluation.summary.fails} fails · {evaluation.summary.needs_review} to review
                </span>
              </div>
              <p className="rounded-lg bg-terracotta-soft px-4 py-3 text-xs text-warning border border-warning/20">
                ⚠️ {evaluation.disclaimer}
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
