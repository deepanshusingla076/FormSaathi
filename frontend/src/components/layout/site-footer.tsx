import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-stone bg-cream">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-4 max-w-md text-sm leading-6 text-muted">
            A private workspace for government scheme, scholarship, and admission document preparation.
            All eligibility results cite their source page. Verify requirements on the official portal before applying.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold text-ink">Product</p>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><a href="#how-it-works" className="hover:text-ink transition-colors">How it works</a></li>
            <li><a href="#sources" className="hover:text-ink transition-colors">Official sources</a></li>
            <li><a href="#faq" className="hover:text-ink transition-colors">FAQ</a></li>
            <li><Link href="/login" className="hover:text-ink transition-colors">Sign in</Link></li>
            <li><Link href="/register" className="hover:text-ink transition-colors">Create account</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-ink">Commitments</p>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li>Private PDF storage</li>
            <li>Evidence-first extraction</li>
            <li>No invented eligibility</li>
            <li>No fabricated deadlines</li>
            <li>Verify on official portals</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-stone">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-5 text-xs text-muted sm:flex-row sm:justify-between">
          <p>© 2026 FormSaathi. An application-preparation tool, not a government portal.</p>
          <p>Keep personal identity documents out of shared datasets.</p>
        </div>
      </div>
    </footer>
  );
}
