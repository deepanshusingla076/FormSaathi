import { cn } from "@/lib/cn";

export function Logo({
  className,
  markClassName,
}: {
  className?: string;
  markClassName?: string;
}) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-2.5 select-none", className)}>
      <span
        className={cn(
          "relative flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-forest to-forest-hover text-cream shadow-sm ring-1 ring-inset ring-white/15",
          markClassName,
        )}
        aria-hidden
      >
        {/* Architectural layered folio prism forming an abstract 'F' */}
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          className="h-5 w-5 shrink-0"
        >
          <path
            d="M5.5 5.5C5.5 4.67 6.17 4 7 4H17.5L15 8.5H9.5V11H14.5L12.5 14.5H9.5V20H5.5V5.5Z"
            fill="currentColor"
          />
          <path
            d="M15.5 14.5L18.5 14.5L18.5 19.5C18.5 19.78 18.28 20 18 20H15.5V14.5Z"
            fill="#34d399"
          />
        </svg>
      </span>
      <span className="flex flex-col">
        <span className="font-display text-[17px] font-bold tracking-tight text-ink leading-none">
          FormSaathi
        </span>
        <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-muted leading-none">
          Document Intelligence
        </span>
      </span>
    </span>
  );
}
