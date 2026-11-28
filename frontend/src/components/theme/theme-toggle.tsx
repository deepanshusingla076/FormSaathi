"use client";

import { useTheme } from "./theme-provider";
import { cn } from "@/lib/cn";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const label = isDark ? "Switch to Matte Parchment (Light)" : "Switch to Obsidian Gazette (Dark)";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={label}
      title={label}
      onClick={toggleTheme}
      className={cn(
        "relative inline-flex h-8 w-[3.75rem] shrink-0 cursor-pointer items-center rounded-full border p-1 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-forest",
        isDark
          ? "border-stone-strong bg-cream"
          : "border-stone-strong bg-paper hover:border-forest/50",
      )}
    >
      <span
        className={cn(
          "flex h-6 w-6 items-center justify-center rounded-full shadow-sm ring-1 transition-transform duration-200",
          isDark
            ? "translate-x-7 bg-forest text-paper ring-white/15"
            : "translate-x-0 bg-cream text-terracotta ring-black/10",
        )}
      >
        {isDark ? (
          /* Precision crescent + meridian star */
          <svg viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true">
            <path
              d="M11.8 10.6A4.75 4.75 0 0 1 5.4 4.2a4.75 4.75 0 1 0 6.4 6.4Z"
              fill="currentColor"
            />
            <circle cx="11.5" cy="4.2" r="1" fill="currentColor" />
          </svg>
        ) : (
          /* Precision 8-ray civic compass sun */
          <svg viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true">
            <circle cx="8" cy="8" r="2.75" fill="currentColor" />
            <path
              d="M8 1.5V3.1M8 12.9V14.5M1.5 8H3.1M12.9 8H14.5M3.4 3.4L4.5 4.5M11.5 11.5L12.6 12.6M12.6 3.4L11.5 4.5M4.5 11.5L3.4 12.6"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
        )}
      </span>
      <span className="sr-only">{label}</span>
    </button>
  );
}
