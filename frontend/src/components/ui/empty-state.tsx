import { cn } from "@/lib/cn";

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-start rounded-xl border border-dashed border-stone-strong bg-cream px-6 py-10",
        className,
      )}
    >
      {icon ? <div className="mb-4 text-forest">{icon}</div> : null}
      <h3 className="font-display text-xl text-ink">{title}</h3>
      <p className="mt-2 max-w-xl text-sm leading-6 text-muted">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
