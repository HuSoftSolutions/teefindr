import { redirect } from "next/navigation";
import { AppShell } from "@/app/_components/app-shell";
import { getUserContext } from "@/lib/auth/get-user-context";

const navItems = [
  { label: "Businesses", href: "/admin/businesses", icon: <span aria-hidden>🏢</span> },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getUserContext();

  if (!ctx) {
    redirect("/auth/sign-in");
  }

  if (ctx.primaryRole !== "SUPERADMIN") {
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
