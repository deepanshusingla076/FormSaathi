"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);

    const form = new FormData(event.currentTarget);
    try {
      await apiRequest("/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: form.get("username"),
          email: form.get("email"),
          password: form.get("password"),
          confirmPassword: form.get("confirmPassword"),
        }),
      });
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
    <main className="min-h-screen bg-slate-950 px-6 py-16 text-white">
      <section className="mx-auto max-w-md">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">
          FormSaathi
        </p>
        <h1 className="mt-8 text-3xl font-semibold">Create your account</h1>
        <p className="mt-3 text-slate-300">
          Keep your application documents and tasks organised.
        </p>
        <form onSubmit={submit} className="mt-8 space-y-5">
          <label className="block text-sm font-medium">
            Username
            <input
              type="text"
              name="username"
              minLength={3}
              maxLength={40}
              pattern="[A-Za-z0-9_]+"
              required
              autoComplete="username"
              className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 outline-none ring-cyan-300 focus:ring-2"
            />
            <span className="mt-1 block text-xs text-slate-400">
              Use 3–40 letters, numbers, or underscores.
            </span>
          </label>
          <label className="block text-sm font-medium">
            Email
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 outline-none ring-cyan-300 focus:ring-2"
            />
          </label>
          <label className="block text-sm font-medium">
            Password
            <input
              type="password"
              name="password"
              minLength={12}
              required
              autoComplete="new-password"
              className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 outline-none ring-cyan-300 focus:ring-2"
            />
          </label>
          <label className="block text-sm font-medium">
            Confirm password
            <input
              type="password"
              name="confirmPassword"
              minLength={12}
              required
              autoComplete="new-password"
              className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 outline-none ring-cyan-300 focus:ring-2"
            />
          </label>
          {error && <p className="text-sm text-rose-300">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-cyan-300 px-4 py-3 font-semibold text-slate-950 hover:bg-cyan-200 disabled:opacity-60"
          >
            {busy ? "Creating account..." : "Create account"}
          </button>
        </form>
        <a href="/login" className="mt-6 inline-block text-sm text-cyan-300">
          Already have an account?
        </a>
      </section>
    </main>
  );
}
