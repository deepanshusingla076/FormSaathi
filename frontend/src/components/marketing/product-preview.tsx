import { Badge } from "@/components/ui/badge";

export function ProductPreview() {
  return (
    <div className="overflow-hidden rounded-2xl border border-stone-strong bg-cream shadow-lift">
      <div className="flex items-center justify-between border-b border-stone px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-stone-strong" />
          <span className="h-2.5 w-2.5 rounded-full bg-stone-strong" />
          <span className="h-2.5 w-2.5 rounded-full bg-stone-strong" />
        </div>
        <p className="text-xs text-muted">Document plan · private workspace</p>
      </div>
      <div className="grid md:grid-cols-[13rem_1fr]">
        <aside className="hidden border-r border-stone bg-paper p-4 md:block">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">
            Workspace
          </p>
          <ul className="mt-4 space-y-2 text-sm">
            <li className="rounded-lg bg-forest-soft px-3 py-2 text-forest">
              Overview
            </li>
            <li className="px-3 py-2 text-ink-soft">Documents</li>
            <li className="px-3 py-2 text-ink-soft">Sources</li>
            <li className="px-3 py-2 text-ink-soft">Applications</li>
          </ul>
        </aside>
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm text-muted">Good evening</p>
              <h3 className="mt-1 font-display text-2xl">Your document plan</h3>
            </div>
            <Badge tone="forest">PDF extracted</Badge>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              ["Uploads", "Ready to review"],
              ["Pages kept", "Source text stored"],
              ["Next action", "Create a checklist"],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-stone bg-paper p-3">
                <p className="text-xs text-muted">{label}</p>
                <p className="mt-2 text-sm font-medium">{value}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-xl border border-stone p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">POSE Guidelines 2026-27</p>
              <span className="font-mono text-xs text-muted">FS001</span>
            </div>
            <p className="mt-2 text-sm text-muted">
              Official Haryana notification. Extracted pages stay attached so
              every later note can point back to the source.
            </p>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-stone">
              <div className="h-full w-2/3 rounded-full bg-forest" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
