"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowRight, Loader2, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toaster";
import { apiRequest } from "@/lib/api";
import type { ApplicantProfile, CasteCategory, Gender, InstitutionType } from "@/lib/types";

type Props = {
  open: boolean;
  initialProfile: ApplicantProfile | null;
  onClose: () => void;
  onSaved: (profile: ApplicantProfile) => void;
};

export function ProfileOnboardingModal({ open, initialProfile, onClose, onSaved }: Props) {
  const { push } = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);

    const parseNum = (val: FormDataEntryValue | null) => {
      const s = String(val || "").trim();
      return s === "" ? null : Number(s);
    };
    const parseStr = (val: FormDataEntryValue | null) => {
      const s = String(val || "").trim();
      return s === "" ? null : s;
    };

    const payload = {
      annual_income: parseNum(form.get("annual_income")),
      caste_category: (parseStr(form.get("caste_category")) as CasteCategory | null),
      gender: (parseStr(form.get("gender")) as Gender | null),
      state_of_domicile: parseStr(form.get("state_of_domicile")),
      tenth_percentage: parseNum(form.get("tenth_percentage")),
      twelfth_percentage: parseNum(form.get("twelfth_percentage")),
      institution_type: (parseStr(form.get("institution_type")) as InstitutionType | null),
      date_of_birth: parseStr(form.get("date_of_birth")),
      disability_status: initialProfile?.disability_status ?? false,
      graduation_cgpa: initialProfile?.graduation_cgpa ?? null,
      course: initialProfile?.course ?? null,
      academic_year: initialProfile?.academic_year ?? null,
    };

    setBusy(true);
    try {
      const res = await apiRequest<{ data: { profile: ApplicantProfile } }>("/eligibility/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      push({
        title: "Profile saved",
        description: "Your scheme matches and eligibility checks are now updated.",
        tone: "success",
      });
      onSaved(res.data.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-sm animate-rise"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-onboarding-title"
    >
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-stone-strong bg-cream shadow-lift-hover">
        <div className="tricolor-rule h-[3px] w-full" aria-hidden />

        <div className="flex items-start justify-between gap-4 border-b border-stone bg-paper/70 px-6 py-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-soft px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-forest">
              <ShieldCheck className="h-3.5 w-3.5" />
              Citizen Profile Setup
            </span>
            <h2 id="profile-onboarding-title" className="mt-2 font-display text-2xl font-bold text-ink">
              Complete your profile for accurate matches
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted">
              Fill in your core details once so FormSaathi can evaluate scheme rules and highlight eligible opportunities immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile setup"
            className="rounded-lg p-1.5 text-muted hover:bg-stone hover:text-ink transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[75vh] overflow-y-auto px-6 py-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="onb_income">Annual Family Income (₹)</Label>
              <Input
                id="onb_income"
                name="annual_income"
                type="number"
                min={0}
                placeholder="e.g. 240000"
                defaultValue={initialProfile?.annual_income ?? ""}
              />
            </div>

            <div>
              <Label htmlFor="onb_caste">Category</Label>
              <select
                id="onb_caste"
                name="caste_category"
                defaultValue={initialProfile?.caste_category ?? ""}
                className="flex h-10 w-full rounded-xl border border-stone-strong bg-paper px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-forest"
              >
                <option value="">Select category</option>
                <option value="GENERAL">General</option>
                <option value="OBC">OBC</option>
                <option value="SC">SC</option>
                <option value="ST">ST</option>
                <option value="EWS">EWS</option>
              </select>
            </div>

            <div>
              <Label htmlFor="onb_gender">Gender</Label>
              <select
                id="onb_gender"
                name="gender"
                defaultValue={initialProfile?.gender ?? ""}
                className="flex h-10 w-full rounded-xl border border-stone-strong bg-paper px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-forest"
              >
                <option value="">Select gender</option>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div>
              <Label htmlFor="onb_domicile">State of Domicile</Label>
              <Input
                id="onb_domicile"
                name="state_of_domicile"
                placeholder="e.g. Haryana, Uttar Pradesh"
                defaultValue={initialProfile?.state_of_domicile ?? ""}
              />
            </div>

            <div>
              <Label htmlFor="onb_12th">Class XII Percentage (%)</Label>
              <Input
                id="onb_12th"
                name="twelfth_percentage"
                type="number"
                step="0.01"
                min={0}
                max={100}
                placeholder="e.g. 84.5"
                defaultValue={initialProfile?.twelfth_percentage ?? ""}
              />
            </div>

            <div>
              <Label htmlFor="onb_10th">Class X Percentage (%)</Label>
              <Input
                id="onb_10th"
                name="tenth_percentage"
                type="number"
                step="0.01"
                min={0}
                max={100}
                placeholder="e.g. 88.0"
                defaultValue={initialProfile?.tenth_percentage ?? ""}
              />
            </div>

            <div>
              <Label htmlFor="onb_dob">Date of Birth</Label>
              <Input
                id="onb_dob"
                name="date_of_birth"
                type="date"
                defaultValue={
                  initialProfile?.date_of_birth
                    ? String(initialProfile.date_of_birth).slice(0, 10)
                    : ""
                }
              />
            </div>

            <div>
              <Label htmlFor="onb_inst">Institution Type</Label>
              <select
                id="onb_inst"
                name="institution_type"
                defaultValue={initialProfile?.institution_type ?? ""}
                className="flex h-10 w-full rounded-xl border border-stone-strong bg-paper px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-forest"
              >
                <option value="">Select institution type</option>
                <option value="GOVERNMENT">Government</option>
                <option value="PRIVATE_AIDED">Private Aided</option>
                <option value="PRIVATE_UNAIDED">Private Unaided</option>
              </select>
            </div>
          </div>

          {error ? (
            <p className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
              {error}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-2.5 border-t border-stone pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="text-xs font-medium text-muted hover:text-ink cursor-pointer"
              >
                Remind me later
              </button>
              <Link
                href="/eligibility"
                className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline"
              >
                Full Profile Page
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <Button type="submit" disabled={busy} className="gap-2">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {busy ? "Saving…" : "Save & Match Schemes"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
