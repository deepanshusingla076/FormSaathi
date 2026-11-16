"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "./theme-provider";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const label = theme === "light" ? "Switch to dark mode" : "Switch to light mode";

  return (
    <Button
      variant="ghost"
      size="sm"
      aria-label={label}
      title={label}
      onClick={toggleTheme}
      className="h-9 w-9 px-0"
    >
      <Sun className="h-4 w-4 dark:hidden" aria-hidden="true" />
      <Moon className="hidden h-4 w-4 dark:block" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </Button>
  );
}

export function ThemeLabel() {
  const { theme } = useTheme();
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted">
      {theme === "light" ? (
        <Sun className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      {theme === "light" ? "Light" : "Dark"}
    </span>
  );
}
