"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOutAction } from "@/app/actions/auth";

type NavItem = {
  label: string;
  href: string;
  icon: React.ReactNode;
};

type UserSummary = {
  fullName: string | null;
  email: string | null;
  primaryRole: string | null;
};

type AppShellProps = {
  navItems: NavItem[];
  user: UserSummary;
  children: React.ReactNode;
};

export function AppShell({ navItems, user, children }: AppShellProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const renderNav = () => (
    <nav className={`mt-6 space-y-1 ${collapsed ? "flex flex-col items-center gap-1" : ""}`}>
      {navItems.map((item) => {
        const active = pathname.startsWith(item.href);
        const base =
          "flex items-center text-sm font-medium transition rounded-lg";
        const sizing = collapsed ? "h-11 w-11 justify-center" : "gap-3 px-3 py-2";
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`${base} ${sizing} ${
              active
                ? "bg-[var(--tf-accent)] text-[var(--tf-accent-contrast)] shadow-sm"
                : "text-[var(--tf-text-muted)] hover:bg-[color:color-mix(in_srgb,var(--tf-surface)_85%,transparent)] hover:text-[var(--tf-text-primary)]"
            } ${collapsed ? "px-0" : ""}`}
            onClick={() => setSidebarOpen(false)}
          >
            <span className="h-5 w-5">{item.icon}</span>
            {!collapsed && <span>{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[var(--tf-bg)] text-[var(--tf-text-primary)]">
      {/* Mobile overlay */}
      <div
        className={`fixed inset-0 z-30 transition-opacity md:hidden ${
          sidebarOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        style={{
          backgroundColor: "color-mix(in srgb, var(--tf-text-primary) 25%, transparent)",
        }}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-screen flex-col border-r border-[var(--tf-border)] bg-[color:var(--tf-surface)] backdrop-blur transition-transform md:relative md:inset-auto md:h-auto md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        } ${collapsed ? "w-16" : "w-72"}`}
      >
        <div className="flex items-center justify-between px-4 py-5">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--tf-accent)] text-lg font-semibold text-[var(--tf-accent-contrast)]">
              ~
            </div>
            {!collapsed && (
              <div className="flex flex-col">
                <span className="text-base font-semibold text-[var(--tf-text-primary)]">TeeFindr</span>
                <span className="text-xs text-[var(--tf-text-muted)]">Console</span>
              </div>
            )}
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="hidden rounded-md p-2 text-[var(--tf-text-muted)] hover:bg-[var(--tf-surface)] md:inline-flex"
              onClick={() => setCollapsed((c) => !c)}
              aria-label="Collapse sidebar"
            >
              {collapsed ? "›" : "‹"}
            </button>
            <button
              type="button"
              className="rounded-md p-2 text-[var(--tf-text-muted)] hover:bg-[var(--tf-surface)] md:hidden"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3">{renderNav()}</div>

        <div className={`border-t border-[var(--tf-border)] ${collapsed ? "px-2" : "px-4"} py-4`}>
          <div className={`flex items-center gap-3 ${collapsed ? "flex-col items-center gap-2" : ""}`}>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[color:color-mix(in_srgb,var(--tf-accent)_15%,var(--tf-surface))] text-sm font-semibold text-[var(--tf-text-primary)]">
              {user.fullName?.[0]?.toUpperCase() ?? user.email?.[0]?.toUpperCase() ?? "U"}
            </div>
            {!collapsed && (
              <div className="flex-1">
                <p className="text-sm font-semibold text-[var(--tf-text-primary)]">
                  {user.fullName || user.email || "Signed in"}
                </p>
                {user.primaryRole ? (
                  <p className="text-xs uppercase tracking-wide text-[var(--tf-text-muted)]">{user.primaryRole}</p>
                ) : null}
              </div>
            )}
            <form action={signOutAction}>
              <button
                type="submit"
                className={`rounded-md ${collapsed ? "h-10 w-10 p-0" : "px-2 py-1 text-xs"} font-medium text-[var(--tf-text-primary)] hover:bg-[var(--tf-surface)]`}
                aria-label="Logout"
                title="Logout"
              >
                {collapsed ? "↩" : "Logout"}
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Content area */}
      <div className="flex flex-1 min-h-screen flex-col">
        <header className="flex items-center justify-between border-b border-[var(--tf-border)] bg-[color:var(--tf-surface)] px-4 py-3 shadow-sm md:hidden">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="rounded-md p-2 text-[var(--tf-text-primary)] hover:bg-[var(--tf-surface)]"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              ☰
            </button>
            <span className="text-sm font-semibold text-[var(--tf-text-primary)]">TeeFindr</span>
          </div>
          <div className="text-xs text-[var(--tf-text-muted)]">{user.primaryRole || "Account"}</div>
        </header>

        <div className="flex-1 px-4 py-6 md:px-8 md:py-10">
          <div className="min-h-[calc(100vh-6rem)] rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-4 shadow-inner">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
