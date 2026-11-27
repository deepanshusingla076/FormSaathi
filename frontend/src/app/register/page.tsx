"use client";

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import {
  PasswordField,
  passwordChecks,
} from "@/components/auth/password-field";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toaster";
import { apiRequest } from "@/lib/api";
import { cn } from "@/lib/cn";

export default function RegisterPage() {
  const router = useRouter();
  const { push } = useToast();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const checks = useMemo(() => passwordChecks(password), [password]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const username = String(form.get("username") || "").trim();
    const email = String(form.get("email") || "").trim();
    const nextErrors: Record<string, string> = {};

    if (!/^[A-Za-z0-9_]{3,40}$/.test(username)) {
      nextErrors.username = "Use 3–40 letters, numbers, or underscores.";
    }
    if (!email.includes("@")) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (checks.some((check) => !check.ok)) {
      nextErrors.password = "Password does not meet the required strength.";
    }
    if (password !== confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setBusy(true);
    try {
      await apiRequest("/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          email,
          password,
          confirmPassword,
        }),
      });
      push({ title: "Workspace created", tone: "success" });
      router.push("/dashboard");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to create the account",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Create your workspace"
      subtitle="Registration stores a username, email, and a hashed password. You can start uploading PDFs immediately after."
      asideTitle="Strength rules exist for a reason."
      asideBody={[
        "Passwords must be 12–128 characters with mixed case, a number, and a symbol.",
        "Email and username must be unique.",
        "There is no account recovery email in this release, so keep credentials safe.",
      ]}
    >
      <form onSubmit={submit} className="space-y-5">
        <div>
          <Label htmlFor="username">Username</Label>
          <Input
            id="username"
            name="username"
            minLength={3}
            maxLength={40}
            pattern="[A-Za-z0-9_]+"
            autoComplete="username"
            required
          />
          <FieldHint>3–40 letters, numbers, or underscores.</FieldHint>
          <FieldError>{fieldErrors.username}</FieldError>
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
          />
          <FieldError>{fieldErrors.email}</FieldError>
        </div>
        <PasswordField
          id="password"
          name="password"
          label="Password"
          autoComplete="new-password"
          value={password}
          onChange={setPassword}
          error={fieldErrors.password}
        />
        <ul className="grid gap-1.5 text-xs sm:grid-cols-2">
          {checks.map((check) => (
            <li
              key={check.label}
              className={cn(check.ok ? "text-success" : "text-muted")}
            >
              {check.ok ? "●" : "○"} {check.label}
            </li>
          ))}
        </ul>
        <PasswordField
          id="confirmPassword"
          name="confirmPassword"
          label="Confirm password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          error={fieldErrors.confirmPassword}
        />
        {error ? (
          <p className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Creating account..." : "Create account"}
        </Button>
      </form>
      <p className="mt-6 text-sm text-muted">
        Already registered?{" "}
        <Link href="/login" className="font-medium text-forest hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
