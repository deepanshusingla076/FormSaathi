import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileSearch,
  FolderLock,
  Languages,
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
    title: "Upload official notice",
    body: "Drop in a scheme PDF or scanned circular. Magic-byte validation and SHA-256 duplicate checks run automatically.",
  },
  {
    n: "02",
    icon: Sparkles,
    title: "Extract & explain",
    body: "PyMuPDF + Tesseract OCR read English and Hindi pages. Gemini AI explains rules in plain words with [Page N] citations.",
  },
  {
    n: "03",
    icon: Shield,
    title: "Check gaps & eligibility",
    body: "Match your profile against extracted rules and flag missing or expired supporting documents before you apply.",
  },
  {
    n: "04",
    icon: CheckCircle2,
    title: "Track & apply on portal",
    body: "Follow your smart checklist and deadline risk monitor, then submit directly on the official government portal.",
  },
];

const faqs = [
  {
    q: "Does FormSaathi apply for schemes on my behalf?",
    a: "No. FormSaathi prepares your documents, extracts requirements, and checks eligibility. Submission happens on the official government portal named in the notice.",
  },
  {
    q: "How accurate is the AI explanation?",
    a: "The Gemini explainer is strictly grounded in your uploaded document pages with [Page N] citations. It never invents eligibility rules, amounts, or dates. When information is not in the document, it says so.",
  },
  {
    q: "What files can I upload?",
    a: "PDF, JPG, JPEG, and PNG files up to 10 MB. The server validates MIME type and file signature before storage.",
  },
  {
    q: "Does it support Hindi documents?",
    a: "Yes. English and Hindi NLP extraction is built in. Tesseract OCR handles scanned pages with confidence scoring.",
  },
  {
    q: "Is my data private?",
    a: "Sessions use HTTP-only cookies. Passwords are hashed with bcrypt. Files are stored with generated names, never original filenames. Only you can list or access your uploads.",
  },
];

export default function Home() {
  const previewSources = SOURCE_CATALOG.slice(0, 4);

  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main>
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-stone">
          <div className="paper-grid absolute inset-0 opacity-45" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-forest/30 bg-forest-soft px-3.5 py-1 text-xs font-semibold text-forest">
                <span className="h-1.5 w-1.5 rounded-full bg-terracotta" />
                English + हिन्दी · Evidence-first AI
              </div>
              <h1 className="mt-6 max-w-xl font-display text-[2.5rem] leading-[1.08] text-ink sm:text-[3.25rem]">
                Decode government notices{" "}
                <span className="underline decoration-terracotta/60 decoration-4 underline-offset-4 text-forest">
                  without the guesswork
                </span>
              </h1>
              <p className="mt-5 max-w-lg text-base leading-7 text-ink-soft">
                Upload any scholarship circular, scheme PDF, or admission notice.
                FormSaathi extracts criteria, flags missing documents, and explains
                every rule with exact <code className="rounded bg-stone/70 px-1.5 py-0.5 font-mono text-xs text-forest">[Page N]</code> citations.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/register" className={cn(buttonVariants({ size: "lg" }), "gap-2 shadow-sm")}>
                  Start Free Workspace
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="#how-it-works" className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}>
                  See how it works
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Shield className="h-4 w-4 text-terracotta" />
                  Private file vault
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Languages className="h-4 w-4 text-forest" />
                  Bilingual EN + HI NLP
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-forest" />
                  Grounded Gemini AI
                </span>
              </div>
            </div>
            <ProductPreview />
          </div>
        </section>

        {/* Bento Grid Capabilities */}
        <section className="border-b border-stone bg-cream">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-forest">
                  Platform capabilities
                </p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl">
                  Built for real Indian scheme paperwork
                </h2>
              </div>
              <p className="max-w-md text-sm text-muted">
                Every tool works together — from scanning a blurry circular to verifying your final document checklist.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-6">
              {/* Featured Bento 1 */}
              <article className="md:col-span-3 rounded-2xl border border-stone bg-paper p-6 hover:border-forest/40 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-soft text-forest">
                    <Languages className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-stone bg-cream px-2.5 py-0.5 font-mono text-[11px] text-muted">
                    EN · हिन्दी
                  </span>
                </div>
                <h3 className="mt-4 font-display text-xl text-ink">Bilingual OCR &amp; Rule Extraction</h3>
                <p className="mt-2 text-sm leading-6 text-muted">
                  PyMuPDF reads digital PDFs while OpenCV + Tesseract OCR handle scanned pages. Extracts income limits, caste rules, marks, and dates in English and Hindi.
                </p>
                <div className="mt-4 rounded-xl border border-stone bg-cream px-3.5 py-2.5 font-mono text-xs text-ink-soft">
                  &ldquo;वार्षिक आय ₹2,50,000 से अधिक नहीं होनी चाहिए&rdquo; → <span className="text-forest font-semibold">income_limit: ₹2.5L</span>
                </div>
              </article>

              {/* Featured Bento 2 */}
              <article className="md:col-span-3 rounded-2xl border border-stone bg-paper p-6 hover:border-forest/40 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-terracotta-soft text-terracotta">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-forest/30 bg-forest-soft px-2.5 py-0.5 font-mono text-[11px] text-forest">
                    [Page N] cited
                  </span>
                </div>
                <h3 className="mt-4 font-display text-xl text-ink">Grounded Gemini AI Explainer</h3>
                <p className="mt-2 text-sm leading-6 text-muted">
                  Ask questions about any uploaded circular. Answers cite exact page numbers and refuse to fabricate rules that are not present in your document.
                </p>
                <div className="mt-4 rounded-xl border border-forest/20 bg-forest-soft px-3.5 py-2.5 text-xs text-ink-soft">
                  <span className="font-semibold text-forest">Q: Are SC/ST students exempt?</span> — Yes, income ceiling relaxation applies <span className="font-mono text-forest">[Page 2]</span>.
                </div>
              </article>

              {/* Compact Bento 3, 4, 5 */}
              <article className="md:col-span-2 rounded-2xl border border-stone bg-paper p-5 hover:border-forest/40 transition-colors">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-soft text-forest">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <h3 className="mt-4 font-semibold text-ink">Document Gap Detection</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted">
                  Automatically classifies required certificates as AVAILABLE, EXPIRED, or MISSING against your uploaded vault.
                </p>
              </article>

              <article className="md:col-span-2 rounded-2xl border border-stone bg-paper p-5 hover:border-forest/40 transition-colors">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-soft text-forest">
                  <Shield className="h-4 w-4" />
                </div>
                <h3 className="mt-4 font-semibold text-ink">Eligibility Matching</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted">
                  Deterministic rule evaluation compares your profile against notice thresholds with clear pass/fail reasons.
                </p>
              </article>

              <article className="md:col-span-2 rounded-2xl border border-stone bg-paper p-5 hover:border-forest/40 transition-colors">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-soft text-forest">
                  <Zap className="h-4 w-4" />
                </div>
                <h3 className="mt-4 font-semibold text-ink">Deadline Risk Monitor</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted">
                  Urgency scoring (CRITICAL / HIGH / MODERATE) with automatic in-app reminders so you never miss a closing date.
                </p>
              </article>

              {/* Bottom Wide Bento 6 & 7 */}
              <article className="md:col-span-3 flex items-start gap-4 rounded-2xl border border-stone bg-paper p-5 hover:border-forest/40 transition-colors">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-soft text-forest">
                  <FolderLock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-ink">Private Non-Public File Storage</h3>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    Files are validated by magic bytes, stored outside the public web root with randomized IDs, and protected by HTTP-only JWT sessions.
                  </p>
                </div>
              </article>

              <article className="md:col-span-3 flex items-start gap-4 rounded-2xl border border-stone bg-paper p-5 hover:border-forest/40 transition-colors">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-terracotta-soft text-terracotta">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-ink">100+ Term Bilingual Glossary</h3>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    Understand terms like Domicile, Creamy Layer, Bonafide, and Income Ceiling in simple English and Hindi before filling forms.
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="border-b border-stone">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <div className="mb-12 text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-forest">How it works</p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl">
                From notice to ready-to-apply in four steps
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

        {/* Trust section */}
        <section className="border-b border-stone bg-cream">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2 rounded-2xl bg-forest p-8 text-cream">
                <span className="inline-flex items-center gap-2 rounded-full bg-cream/15 px-3 py-1 text-xs font-semibold">
                  <Shield className="h-3.5 w-3.5" />
                  Evidence-first design
                </span>
                <h2 className="mt-5 font-display text-3xl leading-tight">
                  Every answer cites its source page. No fabricated rules.
                </h2>
                <p className="mt-4 text-sm leading-7 text-cream/80">
                  The AI explainer is grounded in your uploaded document. Each eligibility
                  condition, required document, and important date is tagged with [Page N] so
                  you can verify it in the original PDF. FormSaathi will never invent income
                  limits, closing dates, or eligibility criteria.
                </p>
                <div className="mt-6 flex flex-wrap gap-2.5 text-xs font-medium">
                  {["[Page N] citations", "No invented data", "Disclaimer on all results", "Verify on official portal"].map((t) => (
                    <span key={t} className="inline-flex items-center gap-1.5 rounded-full bg-cream/15 px-3 py-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-terracotta" />
                      {t}
                    </span>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-stone bg-paper p-8">
                <h3 className="font-display text-2xl">What we will not show</h3>
                <ul className="mt-5 space-y-3 text-sm text-muted">
                  {[
                    "Invented award amounts or income limits",
                    "Live closing dates from memory",
                    "Eligibility results without source evidence",
                    "Fake user counts or testimonials",
                    "Data not present in your uploaded document",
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
                <p className="text-xs font-semibold uppercase tracking-widest text-forest">Official sources</p>
                <h2 className="mt-2 font-display text-3xl">A catalog of real guideline URLs</h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
                  Verified entries from central ministries, state governments, and regulatory bodies.
                  Open the authority page to confirm whether a file is current.
                </p>
              </div>
              <Link href="/register" className={cn(buttonVariants({ variant: "secondary" }), "shrink-0")}>
                Browse in workspace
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
                    Open official page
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
            <h2 className="font-display text-3xl">Frequently asked questions</h2>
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
            <span className="inline-flex items-center gap-2 rounded-full border border-forest/30 bg-forest-soft px-4 py-1.5 text-xs font-semibold text-forest">
              <Sparkles className="h-3.5 w-3.5" />
              Free to use · No credit card
            </span>
            <h2 className="max-w-2xl font-display text-4xl sm:text-5xl leading-tight">
              Prepare smarter. Apply with confidence.
            </h2>
            <p className="max-w-lg text-base text-muted">
              One private workspace for all your government documents, scholarship applications, and scheme checklists.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/register" className={cn(buttonVariants({ size: "lg" }), "gap-2 shadow-sm")}>
                Create Free Workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="#how-it-works" className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}>
                See how it works
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
