import { cn } from "@/lib/cn";

export function Logo({
  className,
  markClassName,
}: {
  className?: string;
  markClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest text-cream shadow-sm ring-1 ring-black/5 dark:ring-white/10",
          markClassName,
        )}
        aria-hidden
      >
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          className="h-4.5 w-4.5 shrink-0"
          fill="none"
          style={{ width: "18px", height: "18px", maxWidth: "18px", maxHeight: "18px" }}
        >
          <path
            d="M6 4.5h8.2L18 8.2V19.5H6V4.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M14.2 4.5V8.2H18"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 12.5h7M8.5 15.8h5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="flex flex-col">
        <span className="font-display text-lg font-bold tracking-tight text-ink leading-none">
          FormSaathi
        </span>
        <span className="text-[9px] uppercase font-semibold tracking-wider text-muted mt-0.5 leading-none">
          Student Portal
        </span>
      </span>
    </span>
  );
}
