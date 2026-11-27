import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export function AuthShell({
  title,
  subtitle,
  children,
  asideTitle,
  asideBody,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  asideTitle: string;
  asideBody: string[];
}) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1fr_25rem]">
      <section className="flex flex-col bg-paper px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="Back to FormSaathi home">
            <Logo />
          </Link>
          <ThemeToggle />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </section>
      <aside className="relative hidden overflow-hidden border-l border-white/10 bg-[#0f172a] px-9 py-10 text-slate-100 lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-indigo-400 to-emerald-400"
        />
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Private workspace
          </span>
          <span className="font-mono text-[11px] text-slate-400">EN · हिन्दी</span>
        </div>
        <div>
          <h2 className="font-display text-3xl font-bold leading-snug tracking-tight text-white">
            {asideTitle}
          </h2>
          <ul className="mt-7 space-y-4 text-sm leading-6 text-slate-300">
            {asideBody.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="border-t border-white/10 pt-5 text-xs leading-5 text-slate-400">
          FormSaathi does not submit applications to government portals.
        </p>
      </aside>
    </main>
  );
}
