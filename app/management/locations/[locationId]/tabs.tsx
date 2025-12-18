"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils/cn";

function TabLink({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "rounded-md px-3 py-2 text-sm font-medium transition-colors",
        active
          ? "bg-[var(--background)] text-[var(--foreground)] shadow-sm"
          : "text-[var(--muted-foreground)] hover:bg-[var(--accent)] hover:text-[var(--accent-foreground)]"
      )}
    >
      {label}
    </Link>
  );
}

export function LocationTabs({ baseHref }: { baseHref: string }) {
  const pathname = usePathname();
  const current = pathname.endsWith("/hours") ? "hours" : pathname.endsWith("/bays") ? "bays" : "general";

  return (
    <div className="inline-flex h-10 items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--muted)] p-1 text-[var(--muted-foreground)]">
      <TabLink href={baseHref} active={current === "general"} label="General" />
      <TabLink href={`${baseHref}/hours`} active={current === "hours"} label="Hours" />
      <TabLink href={`${baseHref}/bays`} active={current === "bays"} label="Bays" />
    </div>
  );
}
