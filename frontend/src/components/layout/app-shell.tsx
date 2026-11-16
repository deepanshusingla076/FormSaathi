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
  { href: "/documents", label: "Documents", icon: FolderOpen },
  { href: "/sources", label: "Sources", icon: FileText },
  { href: "/applications", label: "Applications", icon: ListChecks },
  { href: "/eligibility", label: "Eligibility", icon: ShieldCheck },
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

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link href="/dashboard" className="px-5 py-5">
        <Logo />
      </Link>
      <div className="px-4 pb-4">
        <div className="flex items-center justify-between rounded-lg border border-stone bg-paper px-3 py-2">
          <span className="text-xs text-muted">Appearance</span>
          <ThemeToggle />
        </div>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {nav.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-forest-soft text-forest"
                  : "text-ink-soft hover:bg-stone hover:text-ink",
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-stone p-4">
        {user ? (
          <p className="truncate text-sm font-medium">{user.username}</p>
        ) : (
          <Skeleton className="h-4 w-24" />
        )}
        <p className="truncate text-xs text-muted">{user?.email}</p>
        <Button
          variant="ghost"
          size="sm"
          className="mt-3 w-full justify-start"
          onClick={logout}
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[15.5rem_1fr]">
      <aside className="hidden border-r border-stone bg-cream lg:block">
        {sidebar}
      </aside>
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-ink/30"
            aria-label="Close navigation"
            onClick={() => setOpen(false)}
          />
          <aside className="relative h-full w-72 bg-cream shadow-lift">
            {sidebar}
          </aside>
        </div>
      ) : null}
      <div>
        <header className="flex items-center justify-between border-b border-stone px-4 py-3 lg:hidden">
          <Logo />
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="sm"
              aria-label="Open navigation"
              onClick={() => setOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </header>
        <div className="px-4 py-6 sm:px-8">{children}</div>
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
