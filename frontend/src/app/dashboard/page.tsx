"use client";

import { ChangeEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

type DocumentItem = {
  id: number;
  originalName: string;
  status: string;
  createdAt: string;
};

export default function DashboardPage() {
  const router = useRouter();
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [identity, setIdentity] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadDashboard() {
    try {
      const session = await apiRequest<{
        data: { user: { username: string; email: string } };
      }>(
        "/auth/me",
      );
      const result = await apiRequest<{ data: { documents: DocumentItem[] } }>(
        "/documents",
      );
      setIdentity(`${session.data.user.username} · ${session.data.user.email}`);
      setDocuments(result.data.documents);
    } catch {
      router.push("/login");
    }
  }

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const session = await apiRequest<{
          data: { user: { username: string; email: string } };
        }>("/auth/me");
        const result = await apiRequest<{
          data: { documents: DocumentItem[] };
        }>("/documents");

        if (active) {
          setIdentity(
            `${session.data.user.username} · ${session.data.user.email}`,
          );
          setDocuments(result.data.documents);
        }
      } catch {
        if (active) {
          router.push("/login");
        }
      }
    }

    void initialize();

    return () => {
      active = false;
    };
  }, [router]);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setBusy(true);
    setMessage("");
    const body = new FormData();
    body.append("file", file);

    try {
      await apiRequest("/documents", { method: "POST", body });
      setMessage("Document processed successfully.");
      await loadDashboard();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  }

  async function logout() {
    await apiRequest("/auth/logout", { method: "POST" });
    router.push("/login");
  }

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-10 text-white">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">
              FormSaathi dashboard
            </p>
            <h1 className="mt-3 text-3xl font-semibold">Your document plan</h1>
            <p className="mt-2 text-slate-400">{identity}</p>
          </div>
          <div className="flex gap-3">
            <label className="cursor-pointer rounded-xl bg-cyan-300 px-4 py-3 font-semibold text-slate-950 hover:bg-cyan-200">
              {busy ? "Processing..." : "Upload PDF"}
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={upload}
                disabled={busy}
                className="hidden"
              />
            </label>
            <button
              onClick={logout}
              className="rounded-xl border border-slate-700 px-4 py-3 font-semibold text-slate-200 hover:bg-slate-900"
            >
              Sign out
            </button>
          </div>
        </header>

        {message && (
          <p className="mt-6 rounded-xl border border-cyan-400/30 bg-cyan-400/10 p-4 text-cyan-100">
            {message}
          </p>
        )}

        <section className="mt-10 rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400">Private document inventory</p>
              <h2 className="mt-2 text-xl font-semibold">Your uploads</h2>
            </div>
            <p className="text-3xl font-semibold text-cyan-300">
              {documents.length}
            </p>
          </div>
          <div className="mt-6 divide-y divide-slate-800">
            {documents.length === 0 ? (
              <p className="py-8 text-slate-400">
                Upload your first PDF notification or supporting document.
              </p>
            ) : (
              documents.map((document) => (
                <div
                  key={document.id}
                  className="flex flex-col justify-between gap-2 py-4 sm:flex-row"
                >
                  <span>{document.originalName}</span>
                  <span className="text-sm text-emerald-300">
                    {document.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
