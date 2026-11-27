"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "./theme-provider";
import { cn } from "@/lib/cn";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={label}
      title={label}
      onClick={toggleTheme}
      className={cn(
        "relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border p-1 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-forest",
        isDark
          ? "border-forest/40 bg-forest-soft"
          : "border-stone-strong bg-paper hover:border-forest/40",
      )}
    >
      <span
        className={cn(
          "flex h-6 w-6 items-center justify-center rounded-full bg-cream text-forest shadow-sm ring-1 ring-black/5 transition-transform duration-200 dark:ring-white/10",
          isDark ? "translate-x-6" : "translate-x-0",
        )}
      >
        {isDark ? (
          <Moon className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
        ) : (
          <Sun className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
        )}
      </span>
      <span className="sr-only">{label}</span>
    </button>
  );
}
