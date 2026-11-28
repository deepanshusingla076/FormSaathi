import { cn } from "@/lib/cn";

export function Logo({
  className,
  markClassName,
}: {
  className?: string;
  markClassName?: string;
}) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-3 select-none", className)}>
      <span
        className={cn(
          "relative flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-forest text-[#faf8f3] shadow-sm ring-1 ring-inset ring-white/15 dark:bg-[#196575]",
          markClassName,
        )}
        aria-hidden
      >
        {/* Sovereign Octagonal Seal & Meridian Folio */}
        <svg
          viewBox="0 0 24 24"
          width="21"
          height="21"
          fill="none"
          className="h-[21px] w-[21px] shrink-0"
        >
          {/* Chamfered octagonal civic seal */}
          <path
            d="M7.5 2.75H16.5L21.25 7.5V16.5L16.5 21.25H7.5L2.75 16.5V7.5L7.5 2.75Z"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="1.25"
          />
          {/* Interlocking precision folio & upward compass meridian */}
          <path
            d="M8.25 7.5H15.75L14.1 10.25H10.9V12.2H14.4L12.95 14.7H10.9V17.75H8.25V7.5Z"
            fill="currentColor"
          />
          {/* Burnished saffron sovereign pivot */}
          <circle cx="15.5" cy="16" r="1.85" fill="#e08d44" />
        </svg>
      </span>
      <span className="flex flex-col">
        <span className="font-display text-[17px] font-bold tracking-tight text-ink leading-none">
          FormSaathi
        </span>
        <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-muted leading-none">
          Citizen Document Desk
        </span>
      </span>
    </span>
  );
}
