"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { PasswordField } from "@/components/auth/password-field";
import { Button } from "@/components/ui/button";
import { FieldError, Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toaster";
import { apiRequest } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const { push } = useToast();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [identifierError, setIdentifierError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const identifier = String(form.get("identifier") || "").trim();
    const password = String(form.get("password") || "");

    if (identifier.length < 3) {
      setIdentifierError("Enter the email or username you registered with.");
      return;
    }
    setIdentifierError("");
    setBusy(true);

    try {
      await apiRequest("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      push({ title: "Signed in", tone: "success" });
      router.push("/dashboard");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to sign in",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your document plan. Use the same email or username you created at registration."
      asideTitle="Your files stay on your account."
      asideBody={[
        "Sessions use an HTTP-only cookie.",
        "Document routes check that you own the file before listing it.",
        "Too many sign-in attempts are rate limited.",
      ]}
    >
      <form onSubmit={submit} className="space-y-5">
        <div>
          <Label htmlFor="identifier">Email or username</Label>
          <Input
            id="identifier"
            name="identifier"
            autoComplete="username"
            required
          />
          <FieldError>{identifierError}</FieldError>
        </div>
        <PasswordField
          id="password"
          name="password"
          label="Password"
          autoComplete="current-password"
        />
        {error ? (
          <p className="rounded-lg border border-danger/20 bg-[#f3d9d9] px-3 py-2 text-sm text-danger">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Signing in..." : "Sign in"}
        </Button>
      </form>
      <p className="mt-6 text-sm text-muted">
        Need an account?{" "}
        <Link href="/register" className="font-medium text-forest hover:underline">
          Create one
        </Link>
      </p>
    </AuthShell>
  );
}
