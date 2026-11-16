import Link from "next/link";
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
    <main className="grid min-h-screen lg:grid-cols-[1fr_22rem]">
      <section className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="Back to FormSaathi home">
            <Logo />
          </Link>
          <ThemeToggle />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="font-display text-3xl">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </section>
      <aside className="hidden bg-ink px-8 py-10 text-cream lg:flex lg:flex-col lg:justify-between">
        <p className="text-sm text-stone-strong">Private workspace</p>
        <div>
          <h2 className="font-display text-3xl leading-snug">{asideTitle}</h2>
          <ul className="mt-6 space-y-4 text-sm leading-6 text-stone-strong">
            {asideBody.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-stone-strong">
          FormSaathi does not submit applications to government portals.
        </p>
      </aside>
    </main>
  );
}
