import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileSearch,
  FolderLock,
  Languages,
  Scale,
  Shield,
  Sparkles,
  Zap,
} from "lucide-react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ProductPreview } from "@/components/marketing/product-preview";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { SOURCE_CATALOG, isHistoricalSource } from "@/lib/sources";

const steps = [
  {
    n: "01",
    icon: FileSearch,
    title: "Preserve the primary notice",
    body: "Upload an official gazette, scholarship circular, or scanned form. Every file is verified by signature and archived privately.",
  },
  {
    n: "02",
    icon: Sparkles,
    title: "Decode clauses with citations",
    body: "OCR and bilingual NLP read English and Hindi pages, while Gemini translates bureaucratic language into plain truth with [Page N] proof.",
  },
  {
    n: "03",
    icon: Shield,
    title: "Audit eligibility & gaps",
    body: "Compare your profile against extracted thresholds and surface missing or expired certificates before an application is rejected.",
  },
  {
    n: "04",
    icon: CheckCircle2,
    title: "Submit on official portals",
    body: "Walk into the official government portal with a complete dossier, verified dates, and zero last-minute surprises.",
  },
];

const faqs = [
  {
    q: "Why does FormSaathi never guess or invent eligibility?",
    a: "When public welfare or scholarships are at stake, a fabricated answer costs a citizen their opportunity. Every rule, amount, and deadline shown in FormSaathi is bound to an extracted line and [Page N] reference from your document.",
  },
  {
    q: "Does FormSaathi submit applications on my behalf?",
    a: "No. FormSaathi is your preparation and verification desk. It organizes your dossier and verifies readiness; final submission always stays in your hands on the official portal.",
  },
  {
    q: "What file formats and languages are supported?",
    a: "PDF, JPG, JPEG, and PNG files up to 10 MB. Both English and Hindi (Devanagari) notices are supported through selectable text extraction and Tesseract OCR.",
  },
  {
    q: "How are my personal certificates protected?",
    a: "Files are stored outside the public web directory under randomized identifiers, protected by HTTP-only session cookies and strict per-user ownership checks.",
  },
];

export default function Home() {
  const previewSources = SOURCE_CATALOG.slice(0, 4);

  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main>
        {/* Cinematic Sovereign Hero */}
        <section className="relative overflow-hidden border-b border-stone">
          <div className="paper-grid absolute inset-0 opacity-50" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-stone-strong bg-cream px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-forest shadow-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-terracotta" />
                Citizen Clarity Initiative · English &amp; हिन्दी
              </div>
              <h1 className="mt-6 max-w-xl font-display text-[2.45rem] font-bold leading-[1.08] tracking-tight text-ink sm:text-[3.2rem]">
                Where official complexity becomes{" "}
                <span className="text-forest underline decoration-terracotta/55 decoration-[3px] underline-offset-4">
                  citizen clarity.
                </span>
              </h1>
              <p className="mt-5 max-w-lg text-base leading-7 text-ink-soft">
                Millions miss rightful scholarships and public schemes not for lack of merit,
                but because official circulars hide behind dense clauses. FormSaathi reads every
                page, cites every rule, and guards every deadline — so you stand prepared with dignity.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/register" className={cn(buttonVariants({ size: "lg" }), "gap-2 shadow-sm")}>
                  Open Your Citizen Desk
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="#how-it-works" className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}>
                  How it works
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-stone pt-6 text-xs font-medium text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Shield className="h-4 w-4 text-forest" />
                  Evidence-bound [Page N] citations
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Languages className="h-4 w-4 text-terracotta" />
                  Bilingual EN + HI extraction
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FolderLock className="h-4 w-4 text-forest" />
                  Private document vault
                </span>
              </div>
            </div>
            <ProductPreview />
          </div>
        </section>

        {/* Guiding Principle Strip */}
        <section className="border-b border-stone bg-[#0d191e] text-[#f3f0e8]">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 py-7 md:flex-row md:items-center">
            <div className="flex items-center gap-3">
              <Scale className="h-5 w-5 shrink-0 text-[#e08d44]" />
              <p className="font-display text-base font-semibold tracking-tight sm:text-lg">
                &ldquo;A public notice is a promise only when a citizen can read it, verify it, and act on time.&rdquo;
              </p>
            </div>
            <span className="shrink-0 font-mono text-[11px] uppercase tracking-widest text-[#8fa1aa]">
              Saathi · साथी = Trusted Companion
            </span>
          </div>
        </section>

        {/* Bento Grid Capabilities */}
        <section className="border-b border-stone bg-cream">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-terracotta">
                  Archival Intelligence
                </p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl">
                  Built for the reality of official paperwork
                </h2>
              </div>
              <p className="max-w-md text-sm text-muted">
                From blurry scanned circulars to multi-page gazette annexures, every tool protects accuracy over guesswork.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-6">
              <article className="md:col-span-3 rounded-2xl border border-stone bg-paper p-6 hover:border-forest/40 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-soft text-forest">
                    <Languages className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-stone bg-cream px-2.5 py-0.5 font-mono text-[11px] text-muted">
                    EN · हिन्दी
                  </span>
                </div>
                <h3 className="mt-4 font-display text-xl text-ink">Bilingual OCR &amp; Clause Extraction</h3>
                <p className="mt-2 text-sm leading-6 text-muted">
                  Reads digital PDFs and scanned pages alike. Automatically isolates income ceilings, caste relaxations, marks, and statutory cutoffs in English and Hindi.
                </p>
                <div className="mt-4 rounded-xl border border-stone bg-cream px-3.5 py-2.5 font-mono text-xs text-ink-soft">
                  &ldquo;वार्षिक आय ₹2,50,000 से अधिक नहीं होनी चाहिए&rdquo; → <span className="text-forest font-semibold">income_limit: ₹2.5L</span>
                </div>
              </article>

              <article className="md:col-span-3 rounded-2xl border border-stone bg-paper p-6 hover:border-forest/40 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-terracotta-soft text-terracotta">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-forest/30 bg-forest-soft px-2.5 py-0.5 font-mono text-[11px] text-forest">
                    [Page N] cited
                  </span>
                </div>
                <h3 className="mt-4 font-display text-xl text-ink">Grounded Plain-Language Explainer</h3>
                <p className="mt-2 text-sm leading-6 text-muted">
                  Ask questions directly against your notice. Every answer cites the exact page where the rule appears — and explicitly states when a detail is absent.
                </p>
                <div className="mt-4 rounded-xl border border-forest/20 bg-forest-soft px-3.5 py-2.5 text-xs text-ink-soft">
                  <span className="font-semibold text-forest">Q: Are SC/ST candidates exempt?</span> — Yes, income ceiling relaxation applies <span className="font-mono text-forest">[Page 2]</span>.
                </div>
              </article>

              <article className="md:col-span-2 rounded-2xl border border-stone bg-paper p-5 hover:border-forest/40 transition-colors">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-soft text-forest">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <h3 className="mt-4 font-semibold text-ink">Document Gap Audit</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted">
                  Classifies every required certificate as AVAILABLE, EXPIRED, or MISSING before you begin filling forms.
                </p>
              </article>

              <article className="md:col-span-2 rounded-2xl border border-stone bg-paper p-5 hover:border-forest/40 transition-colors">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-soft text-forest">
                  <Shield className="h-4 w-4" />
                </div>
                <h3 className="mt-4 font-semibold text-ink">Deterministic Eligibility</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted">
                  Evaluates your profile against notice rules with transparent pass/fail reasons — never probabilistic guesses.
                </p>
              </article>

              <article className="md:col-span-2 rounded-2xl border border-stone bg-paper p-5 hover:border-forest/40 transition-colors">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-terracotta-soft text-terracotta">
                  <Zap className="h-4 w-4" />
                </div>
                <h3 className="mt-4 font-semibold text-ink">Statutory Deadline Guard</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted">
                  Risk-scored cutoff tracking (`CRITICAL`, `HIGH`, `MODERATE`) with automatic workspace alerts.
                </p>
              </article>

              <article className="md:col-span-3 flex items-start gap-4 rounded-2xl border border-stone bg-paper p-5 hover:border-forest/40 transition-colors">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-soft text-forest">
                  <FolderLock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-ink">Private Non-Public Vault</h3>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    Signature-verified uploads stored outside the web root with randomized IDs and HTTP-only session protection.
                  </p>
                </div>
              </article>

              <article className="md:col-span-3 flex items-start gap-4 rounded-2xl border border-stone bg-paper p-5 hover:border-forest/40 transition-colors">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-terracotta-soft text-terracotta">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-ink">Bilingual Terminology Desk</h3>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    100+ official terms — Domicile, Creamy Layer, Bonafide, Affidavit — demystified in English and Hindi.
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Four-Step Workflow */}
        <section id="how-it-works" className="border-b border-stone">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <div className="mb-12 text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-terracotta">Methodology</p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl">
                From opaque circular to verified readiness
              </h2>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.n} className="relative rounded-2xl border border-stone bg-cream p-6 shadow-lift">
                    <div className="flex items-center justify-between">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-soft text-forest">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="font-mono text-xs font-bold text-muted">{step.n}</span>
                    </div>
                    <h3 className="mt-5 font-display text-xl">{step.title}</h3>
                    <p className="mt-2.5 text-sm leading-6 text-muted">{step.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Trust Covenant */}
        <section className="border-b border-stone bg-cream">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2 rounded-2xl bg-forest p-8 text-[#faf8f3] dark:border dark:border-forest/30 dark:bg-[#113d47]">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                  <Shield className="h-3.5 w-3.5" />
                  Our Evidence Covenant
                </span>
                <h2 className="mt-5 font-display text-3xl leading-tight">
                  Truth must cite its page. Nothing fabricated, ever.
                </h2>
                <p className="mt-4 text-sm leading-7 text-white/85">
                  Every eligibility rule, enclosure requirement, and closing date extracted by
                  FormSaathi points back to its exact page in your uploaded file. When an official
                  circular is silent on a condition, FormSaathi tells you — rather than filling the gap with a guess.
                </p>
                <div className="mt-6 flex flex-wrap gap-2.5 text-xs font-medium">
                  {["[Page N] citations", "Zero invented rules", "Explicit uncertainty", "Portal-first verification"].map((t) => (
                    <span key={t} className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#e08d44]" />
                      {t}
                    </span>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-stone bg-paper p-8">
                <h3 className="font-display text-2xl">What we refuse to show</h3>
                <ul className="mt-5 space-y-3 text-sm text-muted">
                  {[
                    "Invented award amounts or income limits",
                    "Unverified closing dates from memory",
                    "Eligibility verdicts without source proof",
                    "Inflated user counts or synthetic reviews",
                    "Claims absent from your primary notice",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-danger" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Official Sources */}
        <section id="sources" className="border-b border-stone">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <div className="mb-10 flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-terracotta">Official Registry</p>
                <h2 className="mt-2 font-display text-3xl">Verified ministry &amp; portal catalog</h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
                  Direct references to central ministries, state departments, and statutory portals so you always verify against the primary authority.
                </p>
              </div>
              <Link href="/register" className={cn(buttonVariants({ variant: "secondary" }), "shrink-0")}>
                Browse full directory
              </Link>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              {previewSources.map((source) => (
                <article key={source.id} className="flex flex-col justify-between rounded-2xl border border-stone bg-cream p-5 hover:border-forest/40 transition-colors">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-muted">{source.id}</span>
                      {isHistoricalSource(source)
                        ? <Badge tone="warning">Historical</Badge>
                        : <Badge tone="forest">Current</Badge>}
                    </div>
                    <h3 className="mt-3 font-display text-xl leading-snug">{source.title}</h3>
                    <p className="mt-1 text-sm text-ink-soft">{source.authority}</p>
                    <p className="mt-3 text-sm leading-6 text-muted">{source.status_note}</p>
                  </div>
                  <a href={source.source_page} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:underline">
                    Open official authority
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="border-b border-stone bg-cream">
          <div className="mx-auto max-w-3xl px-5 py-16">
            <h2 className="font-display text-3xl">Questions &amp; clarity</h2>
            <div className="mt-8 divide-y divide-stone">
              {faqs.map((item) => (
                <details key={item.q} className="group py-5">
                  <summary className="cursor-pointer list-none text-base font-medium">
                    <span className="flex items-center justify-between gap-4">
                      {item.q}
                      <span className="shrink-0 rounded-full border border-stone p-1 text-muted group-open:rotate-45 transition-transform">
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                          <path d="M5 1v8M1 5h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                      </span>
                    </span>
                  </summary>
                  <p className="mt-3 text-sm leading-7 text-muted">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-paper">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-5 py-20 text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-stone-strong bg-cream px-4 py-1.5 text-xs font-semibold text-forest">
              <Sparkles className="h-3.5 w-3.5 text-terracotta" />
              Free · Private · Built for Citizens
            </span>
            <h2 className="max-w-2xl font-display text-4xl sm:text-5xl leading-tight">
              Read every clause with clarity. Apply with dignity.
            </h2>
            <p className="max-w-lg text-base text-muted">
              One private command desk for your official notices, supporting certificates, eligibility audits, and statutory deadlines.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/register" className={cn(buttonVariants({ size: "lg" }), "gap-2 shadow-sm")}>
                Create Citizen Workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="#how-it-works" className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}>
                Review methodology
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
