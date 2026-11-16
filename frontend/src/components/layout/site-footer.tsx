import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-stone bg-cream">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-4 max-w-md text-sm leading-6 text-muted">
            A private workspace for scholarship, admission, and public-service
            applications. FormSaathi helps you keep source pages, documents,
            and tasks together without claiming official eligibility.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold text-ink">Product</p>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li>
              <a href="#how-it-works">How it works</a>
            </li>
            <li>
              <a href="#sources">Official sources</a>
            </li>
            <li>
              <Link href="/login">Sign in</Link>
            </li>
            <li>
              <Link href="/register">Create account</Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-ink">Notes</p>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li>Private PDF storage</li>
            <li>Evidence-first extraction</li>
            <li>No invented eligibility</li>
            <li>Verify rules on official portals</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-stone">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-5 text-xs text-muted sm:flex-row sm:justify-between">
          <p>FormSaathi is an application-preparation tool, not a government portal.</p>
          <p>Keep personal identity documents out of shared datasets.</p>
        </div>
      </div>
    </footer>
  );
}
