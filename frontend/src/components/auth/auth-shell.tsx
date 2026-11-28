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
    <main className="grid min-h-screen lg:grid-cols-[1fr_25.5rem]">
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
      <aside className="relative hidden overflow-hidden border-l border-stone-strong/30 bg-[#0d191e] px-9 py-10 text-[#f3f0e8] lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden
          className="tricolor-rule pointer-events-none absolute inset-x-0 top-0 h-[3px]"
        />
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#d5cfc2]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#e08d44]" />
            Citizen Archive
          </span>
          <span className="font-mono text-[11px] text-[#8fa1aa]">EN · हिन्दी</span>
        </div>
        <div>
          <h2 className="font-display text-3xl font-bold leading-snug tracking-tight text-[#faf8f3]">
            {asideTitle}
          </h2>
          <ul className="mt-7 space-y-4 text-sm leading-6 text-[#c7c2b6]">
            {asideBody.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-[#45a2b5]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="border-t border-white/10 pt-5 text-xs leading-5 text-[#8fa1aa]">
          A public notice is a promise only when a citizen can read it, verify it, and act on time.
        </p>
      </aside>
    </main>
  );
}
