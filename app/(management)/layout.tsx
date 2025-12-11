import { redirect } from "next/navigation";
import { AppShell } from "@/app/_components/app-shell";
import { getUserContext } from "@/lib/auth/get-user-context";

const navItems = [
  { label: "Dashboard", href: "/management/dashboard", icon: <span aria-hidden>🏠</span> },
  { label: "Locations", href: "/management/locations", icon: <span aria-hidden>📍</span> },
  { label: "Employees", href: "/management/employees", icon: <span aria-hidden>👥</span> },
];

export default async function ManagementLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getUserContext();

  if (!ctx) {
    redirect("/auth/sign-in");
  }

  const isBusinessUser = ctx.businessMemberships.length > 0 || ctx.primaryRole === "SUPERADMIN";
  if (!isBusinessUser) {
    redirect("/");
  }

  return (
    <AppShell
      navItems={navItems}
      user={{ fullName: ctx.fullName, email: ctx.email, primaryRole: ctx.primaryRole }}
    >
      {children}
    </AppShell>
  );
}
