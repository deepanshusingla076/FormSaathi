"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  FileText,
  FolderOpen,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { SessionUser } from "@/lib/types";

const nav = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/recommendations", label: "Scholarships", icon: Sparkles, badge: "AI" },
  { href: "/documents", label: "Documents", icon: FolderOpen },
  { href: "/sources", label: "Source Directory", icon: FileText },
  { href: "/applications", label: "Applications", icon: ListChecks },
  { href: "/eligibility", label: "Eligibility Profile", icon: ShieldCheck },
];

function AppShellContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest<{ data: { user: SessionUser } }>("/auth/me")
      .then((result) => {
        if (active) setUser(result.data.user);
      })
      .catch(() => {
        if (active) router.replace("/login");
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function logout() {
    await apiRequest("/auth/logout", { method: "POST" });
    router.push("/login");
  }

  const initials = user?.username ? user.username.slice(0, 2).toUpperCase() : "ST";

  const sidebar = (
    <div className="flex h-full flex-col justify-between">
      <div>
        {/* Brand Logo */}
        <div className="px-5 py-5 border-b border-stone/60">
          <Link href="/dashboard" className="block focus:outline-none">
            <Logo />
          </Link>
        </div>

        {/* Quick Mode / Status Bar */}
        <div className="px-4 pt-4 pb-2">
          <div className="flex items-center justify-between rounded-xl border border-stone bg-paper/60 px-3 py-2 text-xs">
            <span className="font-medium text-muted">Theme</span>
            <ThemeToggle />
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="space-y-1 px-3 pt-2">
          {nav.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150",
                  active
                    ? "bg-forest text-cream shadow-sm"
                    : "text-ink-soft hover:bg-stone/50 hover:text-ink",
                )}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={cn(
                      "h-4.5 w-4.5 shrink-0 transition-colors",
                      active ? "text-cream" : "text-muted group-hover:text-forest",
                    )}
                  />
                  <span>{item.label}</span>
                </div>
                {item.badge ? (
                  <span
                    className={cn(
                      "rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                      active
                        ? "bg-cream/20 text-cream"
                        : "bg-forest-soft text-forest",
                    )}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* User Profile Card */}
      <div className="border-t border-stone p-4">
        <div className="flex items-center gap-3 rounded-xl border border-stone/70 bg-paper/60 p-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-forest-soft text-xs font-bold text-forest">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            {user ? (
              <p className="truncate text-xs font-semibold text-ink">{user.username}</p>
            ) : (
              <Skeleton className="h-3 w-20" />
            )}
            <p className="truncate text-[11px] text-muted">{user?.email}</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="mt-2.5 w-full justify-start gap-2 text-xs text-muted hover:text-danger hover:bg-danger/10"
          onClick={logout}
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          Sign out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[16.5rem_1fr]">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden border-r border-stone bg-cream lg:block">
        {sidebar}
      </aside>

      {/* Mobile Drawer */}
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-ink/40 backdrop-blur-sm transition-opacity"
            aria-hidden="true"
            onClick={() => setOpen(false)}
          />
          <aside className="relative flex h-full w-72 flex-col bg-cream shadow-2xl animate-in slide-in-from-left duration-200">
            <div className="absolute right-3 top-3">
              <Button
                variant="ghost"
                size="sm"
                aria-label="Close menu"
                onClick={() => setOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            {sidebar}
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex flex-col min-w-0">
        {/* Mobile Header */}
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-stone bg-cream/95 backdrop-blur-md px-4 py-3 lg:hidden">
          <Logo />
          <div className="flex items-center gap-1.5">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="sm"
              aria-label="Open menu"
              onClick={() => setOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </header>

        {/* Workspace Canvas */}
        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-paper" />}>
      <AppShellContent>{children}</AppShellContent>
    </Suspense>
  );
}
