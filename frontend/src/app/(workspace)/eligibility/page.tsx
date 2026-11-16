/*
 * FormSaathi — Eligibility Check Page
 * Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
 */
"use client";

import { useEffect, useState } from "react";
import {
  FileSearch,
  GraduationCap,
  Save,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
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
        graduation_cgpa: data.get("graduation_cgpa") ? Number(data.get("graduation_cgpa")) : null,
        date_of_birth: (data.get("date_of_birth") as string) || null,
        state_of_domicile: (data.get("state_of_domicile") as string) || null,
        course: (data.get("course") as string) || null,
        academic_year: (data.get("academic_year") as string) || null,
        gender: (data.get("gender") as string) || null,
        disability_status: data.get("disability_status") === "on",
      };
      const result = await apiRequest<{ data: { profile: ApplicantProfile } }>("/eligibility/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      setProfile(result.data.profile);
      push({ title: "Profile saved successfully", tone: "success" });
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
      push({ title: `Requirement marked as ${status.toLowerCase()}`, tone: "success" });
    } catch {
      push({ title: "Could not update requirement", tone: "danger" });
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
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
    <div className="mx-auto max-w-6xl space-y-8 animate-rise">
      {/* Header */}
      <header className="border-b border-stone pb-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest text-cream shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-3xl text-ink">Eligibility & Student Profile</h1>
            <p className="mt-1 text-sm text-muted">
              Configure your verified academic and demographic credentials. FormSaathi compares this profile
              deterministically against extracted notice criteria and government scholarship rules.
            </p>
          </div>
        </div>
      </header>

      {/* Profile Form */}
      <section className="rounded-2xl border border-stone bg-cream p-6 sm:p-8 shadow-sm">
        <div className="flex items-center justify-between border-b border-stone/70 pb-4 mb-6">
          <div className="flex items-center gap-2.5">
            <User className="h-5 w-5 text-forest" />
            <div>
              <h2 className="font-display text-xl text-ink">Applicant Verification Profile</h2>
              <p className="text-xs text-muted">Data stays strictly private and is never sold or shared</p>
            </div>
          </div>
        </div>

        <form onSubmit={saveProfile} className="space-y-6">
          {/* Section 1: Demographics & Identity */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted mb-3 flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-forest" />
              1. Demographics & Reservation Status
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <Label htmlFor="caste_category" className="text-xs font-semibold">Social Category</Label>
                <select
                  id="caste_category"
                  name="caste_category"
                  defaultValue={profile?.caste_category ?? ""}
                  className="mt-1 block w-full rounded-xl border border-stone bg-paper px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                >
                  <option value="">Select category</option>
                  {["GENERAL", "OBC", "SC", "ST", "EWS"].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="gender" className="text-xs font-semibold">Gender</Label>
                <select
                  id="gender"
                  name="gender"
                  defaultValue={profile?.gender ?? ""}
                  className="mt-1 block w-full rounded-xl border border-stone bg-paper px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                >
                  <option value="">Select gender</option>
                  <option value="FEMALE">Female</option>
                  <option value="MALE">Male</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div>
                <Label htmlFor="date_of_birth" className="text-xs font-semibold">Date of Birth</Label>
                <Input
                  id="date_of_birth"
                  name="date_of_birth"
                  type="date"
                  defaultValue={profile?.date_of_birth ?? ""}
                  className="mt-1 text-xs"
                />
              </div>

              <div>
                <Label htmlFor="state_of_domicile" className="text-xs font-semibold">State of Domicile</Label>
                <select
                  id="state_of_domicile"
                  name="state_of_domicile"
                  defaultValue={profile?.state_of_domicile ?? ""}
                  className="mt-1 block w-full rounded-xl border border-stone bg-paper px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                >
                  <option value="">Select state</option>
                  {states.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Financial Background */}
          <div className="pt-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted mb-3 flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-forest" />
              2. Financial Background & PwD Status
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 items-center">
              <div>
                <Label htmlFor="annual_income" className="text-xs font-semibold">Annual Family Income (₹)</Label>
                <Input
                  id="annual_income"
                  name="annual_income"
                  type="number"
                  min={0}
                  defaultValue={profile?.annual_income ?? ""}
                  placeholder="e.g. 320000"
                  className="mt-1 text-xs"
                />
                <p className="mt-1 text-[11px] text-muted">From all sources (as per Tehsildar certificate)</p>
              </div>

              <div className="sm:col-span-2 flex items-center gap-3 rounded-xl border border-stone bg-paper/60 p-3 mt-1">
                <input
                  id="disability_status"
                  name="disability_status"
                  type="checkbox"
                  defaultChecked={profile?.disability_status ?? false}
                  className="h-4.5 w-4.5 rounded border-stone text-forest focus:ring-forest cursor-pointer"
                />
                <div>
                  <Label htmlFor="disability_status" className="text-xs font-semibold cursor-pointer">
                    Person with Benchmark Disability (PwD 40%+)
                  </Label>
                  <p className="text-[11px] text-muted">
                    Qualifies you for DEPwD central scholarships and assistive equipment grants
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Academic Qualifications & Course */}
          <div className="pt-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted mb-3 flex items-center gap-1.5">
              <GraduationCap className="h-3.5 w-3.5 text-forest" />
              3. Academic Qualifications & Current Enrollment
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <Label htmlFor="tenth_percentage" className="text-xs font-semibold">10th Class Percentage (%)</Label>
                <Input
                  id="tenth_percentage"
                  name="tenth_percentage"
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  defaultValue={profile?.tenth_percentage ?? ""}
                  placeholder="e.g. 84.5"
                  className="mt-1 text-xs"
                />
              </div>

              <div>
                <Label htmlFor="twelfth_percentage" className="text-xs font-semibold">12th Class Percentage (%)</Label>
                <Input
                  id="twelfth_percentage"
                  name="twelfth_percentage"
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  defaultValue={profile?.twelfth_percentage ?? ""}
                  placeholder="e.g. 88.5"
                  className="mt-1 text-xs"
                />
              </div>

              <div>
                <Label htmlFor="graduation_cgpa" className="text-xs font-semibold">Graduation CGPA (if applicable)</Label>
                <Input
                  id="graduation_cgpa"
                  name="graduation_cgpa"
                  type="number"
                  min={0}
                  max={10}
                  step={0.01}
                  defaultValue={profile?.graduation_cgpa ?? ""}
                  placeholder="e.g. 8.2"
                  className="mt-1 text-xs"
                />
              </div>

              <div>
                <Label htmlFor="academic_year" className="text-xs font-semibold">Academic Year</Label>
                <select
                  id="academic_year"
                  name="academic_year"
                  defaultValue={profile?.academic_year ?? ""}
                  className="mt-1 block w-full rounded-xl border border-stone bg-paper px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                >
                  <option value="">Select year</option>
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                  <option value="Postgraduate">Postgraduate</option>
                </select>
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <Label htmlFor="course" className="text-xs font-semibold">Enrolled Course / Stream Name</Label>
                <Input
                  id="course"
                  name="course"
                  type="text"
                  defaultValue={profile?.course ?? ""}
                  placeholder="e.g. B.Sc. Basic Natural Sciences, B.Tech Computer Science, B.A."
                  className="mt-1 text-xs"
                />
                <p className="mt-1 text-[11px] text-muted">Used to match stream-specific scholarships like POSE and AICTE Pragati</p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-stone flex items-center justify-between">
            <p className="text-xs text-muted">
              Updating your profile immediately refreshes your AI Scholarship Recommendations.
            </p>
            <Button type="submit" disabled={saving} className="gap-2 font-semibold">
              <Save className="h-4 w-4" />
              {saving ? "Saving Profile..." : "Save Profile"}
            </Button>
          </div>
        </form>
      </section>

      {/* Extracted Requirements Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileSearch className="h-5 w-5 text-forest" />
            <div>
              <h2 className="font-display text-xl text-ink">Extracted PDF Requirements</h2>
              <p className="text-xs text-muted">
                Rules detected by AI from your uploaded government guidelines & circulars
              </p>
            </div>
          </div>
          <span className="rounded-full bg-stone px-2.5 py-1 text-xs font-semibold text-muted">
            {requirements.length} detected
          </span>
        </div>

        {requirements.length === 0 ? (
          <EmptyState
            icon={<FileSearch className="h-6 w-6 text-forest" />}
            title="No requirements extracted yet"
            description="Upload an official scheme or scholarship PDF from the Documents page. Requirements will be extracted and audited automatically."
          />
        ) : (
          <div className="grid gap-3.5 md:grid-cols-2">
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

      {/* Evaluation Section */}
      {requirements.length > 0 && profile && (
        <section className="rounded-2xl border border-stone bg-cream p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-forest" />
            <h2 className="font-display text-xl text-ink">Run Targeted Eligibility Evaluation</h2>
          </div>
          <div className="flex flex-wrap gap-4 items-end">
            <div>
              <Label htmlFor="app-select" className="text-xs font-semibold">Select Application</Label>
              <select
                id="app-select"
                value={selectedApp}
                onChange={(e) => setSelectedApp(e.target.value)}
                className="mt-1 block rounded-xl border border-stone bg-paper px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none"
              >
                {applications.map((app) => (
                  <option key={app.id} value={String(app.id)}>{app.name}</option>
                ))}
              </select>
            </div>
            <Button onClick={evaluate} disabled={evaluating || !selectedApp} className="font-semibold gap-1.5">
              <ShieldCheck className="h-4 w-4" />
              {evaluating ? "Evaluating Profile..." : "Evaluate Eligibility"}
            </Button>
          </div>

          {evaluation && (
            <div className="mt-4 space-y-3 rounded-xl border border-stone bg-paper p-4 animate-rise">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <EligibilityStatusBadge status={evaluation.overall_status} />
                  <span className="text-xs font-medium text-muted">
                    {evaluation.summary.meets} met · {evaluation.summary.fails} failed · {evaluation.summary.needs_review} to review
                  </span>
                </div>
              </div>
              <p className="rounded-lg bg-terracotta-soft/50 px-3.5 py-2.5 text-xs text-warning border border-warning/20">
                ⚠️ {evaluation.disclaimer}
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
