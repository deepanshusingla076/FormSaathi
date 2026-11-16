import { cn } from "@/lib/cn";

export function Logo({
  className,
  markClassName,
}: {
  className?: string;
  markClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "flex h-8 w-8 items-center justify-center rounded-md bg-forest text-cream",
          markClassName,
        )}
        aria-hidden
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
          <path
            d="M6 4.5h8.2L18 8.2V19.5H6V4.5Z"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path d="M14.2 4.5V8.2H18" stroke="currentColor" strokeWidth="1.6" />
          <path d="M8.5 12h7M8.5 15.2h5" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </span>
      <span className="font-display text-xl leading-none tracking-tight text-ink">
        FormSaathi
      </span>
    </span>
  );
}
