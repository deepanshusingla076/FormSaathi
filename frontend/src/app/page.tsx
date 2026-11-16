/* FormSaathi — Landing page · Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd. */
import Link from "next/link";
import {
  CheckCircle2,
  FileText,
  FolderLock,
  ListChecks,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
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
    title: "Collect the official notice",
    body: "Start from the issuing authority's PDF or portal page — whether it's a housing scheme circular, a skill-training guideline, or a scholarship notification. FormSaathi does not replace government portals or submission sites.",
  },
  {
    n: "02",
    title: "Upload the PDF privately",
    body: "Files are stored with generated names, checked for a PDF signature, and kept outside the public web folder. Only you can list your uploads.",
  },
  {
    n: "03",
    title: "Extract page-level source text",
    body: "Selectable PDF pages are extracted so a later checklist item can point back to the exact page it came from. Hindi and English OCR via Tesseract is available for image-only scans.",
  },
  {
    n: "04",
    title: "Prepare documents and check eligibility",
    body: "Create an application record, add checklist items, and track status yourself. Rule-based eligibility evaluation highlights conditions from the notice — always with a disclaimer to verify on the official portal.",
  },
];

const faqs = [
  {
    q: "Does FormSaathi apply to government schemes or jobs for me?",
    a: "No. FormSaathi helps you prepare documents, organise requirements, and check eligibility for government schemes, employment programmes, and scholarships. You still submit on the official portal named in the notice.",
  },
  {
    q: "Will it tell me if I am eligible?",
    a: "Yes — rule-based eligibility evaluation is now available. It matches conditions from the uploaded notice against the details you provide. Results carry a disclaimer and should always be confirmed on the official portal before you apply.",
  },
  {
    q: "What files can I upload?",
    a: "PDF files up to 10 MB. The server checks MIME type and the %PDF file signature before storage.",
  },
  {
    q: "Where do the source cards come from?",
    a: "They are the FormSaathi catalog of official guideline URLs covering central and state schemes, employment programmes, and scholarship notices. Historical files are labelled. Amounts and deadlines are not invented.",
  },
  {
    q: "Is my session stored in the browser?",
    a: "Sign-in uses an HTTP-only cookie. Passwords are hashed with bcrypt. Authentication attempts are rate limited.",
  },
  {
    q: "Can I use this with Hindi or scanned pages?",
    a: "Yes. Hindi and English OCR is supported via Tesseract for image-only scans. Upload digitally generated or scanned PDFs and FormSaathi will extract the text.",
  },
];

export default function Home() {
  const previewSources = SOURCE_CATALOG.slice(0, 4);

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main>
        <section className="paper-grid border-b border-stone">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
            <div>
              <p className="text-sm font-medium text-forest">
                Document preparation for every Indian citizen
              </p>
              <h1 className="mt-4 max-w-xl font-display text-[2.35rem] leading-[1.15] text-ink sm:text-[2.75rem]">
                Read the notice once. Keep every page, document, and task in
                one private plan.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-ink-soft">
                FormSaathi is for anyone navigating India&apos;s government
                paperwork — students applying for scholarships, families
                preparing housing scheme documents, job seekers tracking
                employment programmes, or farmers collecting subsidy
                requirements. Upload an official notification, extract
                reviewable page text, check your eligibility, and track what
                you still need — without treating guesses as government
                advice.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/register" className={cn(buttonVariants({ size: "lg" }))}>
                  Create a workspace
                </Link>
                <Link
                  href="/login"
                  className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}
                >
                  Sign in
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-forest" />
                  HTTP-only session
                </span>
                <span className="inline-flex items-center gap-2">
                  <FolderLock className="h-4 w-4 text-forest" />
                  Private PDF storage
                </span>
                <span className="inline-flex items-center gap-2">
                  <FileText className="h-4 w-4 text-forest" />
                  Page-level extraction
                </span>
              </div>
            </div>
            <ProductPreview />
          </div>
        </section>

        <section className="border-b border-stone bg-cream">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-2">
            <div>
              <p className="text-sm font-medium text-terracotta">The problem</p>
              <h2 className="mt-3 font-display text-3xl">
                Government notices are long. Family folders are not.
              </h2>
              <p className="mt-4 text-base leading-7 text-ink-soft">
                Whether it&apos;s PM Awas Yojana documents, PMKVY skill training
                guidelines, a state employment notification, or a scholarship
                circular — the paperwork asks for income proof, identity
                certificates, marksheets, ration cards, land records, and
                bank details. Each named slightly differently in every PDF.
                People screenshot a page, miss a renewal clause, and only
                notice at the portal.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                ["Scattered files", "Notices live in email, Drive, and printouts with no page references."],
                ["Unverified advice", "Forwards summarise rules without the sentence they came from."],
                ["Missed tasks", "Document lists are copied by hand and go stale across scheme cycles."],
                ["Portal last-mile", "FormSaathi prepares the file pack; submission stays on the official site."],
              ].map(([title, body]) => (
                <article key={title} className="rounded-xl border border-stone bg-paper p-4">
                  <h3 className="text-sm font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-6xl px-5 py-16">
          <p className="text-sm font-medium text-forest">How FormSaathi works</p>
          <h2 className="mt-3 max-w-2xl font-display text-3xl">
            Four steps that stay honest about what the software can prove.
          </h2>
          <ol className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-stone bg-stone sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <li key={step.n} className="bg-cream p-6">
                <p className="font-mono text-xs text-terracotta">{step.n}</p>
                <h3 className="mt-3 font-display text-xl">{step.title}</h3>
                <p className="mt-3 text-sm leading-6 text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="sources" className="border-y border-stone bg-cream">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="text-sm font-medium text-forest">Official sources</p>
                <h2 className="mt-3 font-display text-3xl">
                  A catalog of real guideline URLs, not invented schemes.
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
                  These entries come from the FormSaathi source manifest
                  covering central ministries, state governments, and
                  regulatory bodies. Open the authority page to confirm
                  whether a file is still current. FormSaathi will not show
                  award amounts or closing dates that are not in your
                  uploaded PDF.
                </p>
              </div>
              <Link
                href="/register"
                className={cn(buttonVariants({ variant: "secondary" }))}
              >
                Review in your workspace
              </Link>
            </div>
            <div className="mt-8 grid gap-4 lg:grid-cols-2">
              {previewSources.map((source) => (
                <article
                  key={source.id}
                  className="flex flex-col justify-between rounded-xl border border-stone bg-paper p-5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-muted">{source.id}</span>
                      {isHistoricalSource(source) ? (
                        <Badge tone="warning">Historical</Badge>
                      ) : (
                        <Badge tone="forest">Verify on source</Badge>
                      )}
                    </div>
                    <h3 className="mt-3 font-display text-xl leading-snug">
                      {source.title}
                    </h3>
                    <p className="mt-2 text-sm text-ink-soft">{source.authority}</p>
                    <p className="mt-3 text-sm leading-6 text-muted">{source.status_note}</p>
                  </div>
                  <a
                    href={source.source_page}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 text-sm font-medium text-forest hover:underline"
                  >
                    Open official page
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="workspace" className="mx-auto grid max-w-6xl gap-12 px-5 py-16 lg:grid-cols-2">
          <div className="rounded-2xl border border-stone bg-cream p-6">
            <FolderLock className="h-5 w-5 text-forest" />
            <h2 className="mt-4 font-display text-3xl">Document workspace</h2>
            <p className="mt-3 text-sm leading-6 text-muted">
              Drag in a notification PDF — a scheme circular, employment
              notice, or scholarship guideline. See processing, completed,
              and failed states. Open extracted pages when text is available.
              Retry a failed file without guessing what the server stored.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-ink-soft">
              {[
                "PDF only, 10 MB limit, file-signature check",
                "Generated storage names, not original filenames on disk",
                "Status: pending, processing, completed, failed",
              ].map((item) => (
                <li key={item} className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl bg-ink p-6 text-cream">
            <ListChecks className="h-5 w-5 text-[#e2b48a]" />
            <h2 className="mt-4 font-display text-3xl">Application tracking</h2>
            <p className="mt-3 text-sm leading-6 text-stone-strong">
              Create a named application, optional deadline, and a checklist
              you control. Status moves from draft to in progress, submitted,
              or closed. Rule-based eligibility checks highlight relevant
              conditions from the notice, but always confirm on the official
              portal before submitting.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-white/5 p-4">
                <p className="text-stone-strong">Statuses</p>
                <p className="mt-1">Draft → Closed</p>
              </div>
              <div className="rounded-xl bg-white/5 p-4">
                <p className="text-stone-strong">Evidence rule</p>
                <p className="mt-1">Source page first</p>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-stone bg-paper">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <h2 className="font-display text-3xl">Built as a product, not a form dump</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              <article className="md:col-span-2 rounded-2xl border border-stone bg-cream p-6">
                <Search className="h-5 w-5 text-terracotta" />
                <h3 className="mt-4 font-display text-2xl">Source discovery</h3>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
                  Search the catalog by authority, scheme name, or category.
                  Filter by central ministries, state governments, employment
                  boards, and regulatory bodies. Each card shows the recorded
                  use of the file, plus a warning when the version is
                  historical.
                </p>
              </article>
              <article className="rounded-2xl border border-stone-strong bg-forest p-6 text-cream">
                <h3 className="font-display text-2xl">What we will not show</h3>
                <p className="mt-3 text-sm leading-6 text-forest-soft">
                  Fake user counts, invented award amounts, live closing dates,
                  or unverified eligibility claims. If the data is not in the
                  system, the interface stays quiet.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-3xl px-5 py-16">
          <h2 className="font-display text-3xl">Questions worth answering</h2>
          <div className="mt-8 divide-y divide-stone border-y border-stone">
            {faqs.map((item) => (
              <details key={item.q} className="group py-4">
                <summary className="cursor-pointer list-none text-base font-medium">
                  <span className="flex items-center justify-between gap-4">
                    {item.q}
                    <span className="text-muted group-open:hidden">+</span>
                    <span className="hidden text-muted group-open:inline">−</span>
                  </span>
                </summary>
                <p className="mt-2 text-sm leading-6 text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="border-t border-stone bg-cream">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 py-14 md:flex-row md:items-center">
            <div>
              <Logo />
              <p className="mt-4 max-w-lg font-display text-2xl">
                One notice, one workspace. Prepare your documents with
                confidence — for any government scheme, job, or scholarship.
              </p>
            </div>
            <Link href="/register" className={cn(buttonVariants({ size: "lg" }))}>
              Create account
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
