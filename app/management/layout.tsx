import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AppShell } from "@/app/_components/app-shell";
import { getUserContext } from "@/lib/auth/get-user-context";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Building2Icon, CalendarDaysIcon, Columns3Icon, HomeIcon, MapPinIcon, UsersIcon } from "lucide-react";

function navItemsForRole(primaryRole: string | null) {
  const items = [
    { label: "Dashboard", href: "/management/dashboard", icon: <HomeIcon className="h-4 w-4" /> },
    { label: "Locations", href: "/management/locations", icon: <MapPinIcon className="h-4 w-4" /> },
    { label: "Reservations", href: "/management/reservations", icon: <CalendarDaysIcon className="h-4 w-4" /> },
  { label: "Tee Sheet", href: "/management/teesheet", icon: <Columns3Icon className="h-4 w-4" /> },
    { label: "Employees", href: "/management/employees", icon: <UsersIcon className="h-4 w-4" /> },
  ];

  if (primaryRole === "SUPERADMIN") {
    items.push({ label: "Businesses", href: "/admin/businesses", icon: <Building2Icon className="h-4 w-4" /> });
  }

  return items;
}

export default async function ManagementLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getUserContext();

  if (!ctx) {
    redirect("/auth/sign-in");
  }

  const isBusinessUser = ctx.businessMemberships.length > 0 || ctx.primaryRole === "SUPERADMIN";
  if (!isBusinessUser) {
    redirect("/");
  }

  const supabase = await createServerSupabaseClient();
  const businessesQuery = supabase.from("businesses").select("id, name, is_active, logo_path, logo_bg").order("name");
  const businessIds = ctx.primaryRole === "SUPERADMIN" ? null : ctx.businessMemberships.map((m) => m.business_id);
  const { data: businesses } =
    businessIds && businessIds.length > 0 ? await businessesQuery.in("id", businessIds) : await businessesQuery;

  const cookieStore = await cookies();
  const cookieBusinessId = cookieStore.get("tf_active_business_id")?.value ?? null;
  const list = (businesses ?? []).map((b) => {
    const membership = ctx.businessMemberships.find((m) => m.business_id === b.id);
    const subtitle =
      ctx.primaryRole === "SUPERADMIN"
        ? "Superadmin"
        : membership?.role
          ? membership.role.charAt(0) + membership.role.slice(1).toLowerCase()
          : null;
    const logoUrl = b.logo_path
      ? supabase.storage.from("business-logos").getPublicUrl(b.logo_path).data.publicUrl
      : null;
    const logoBg: "LIGHT" | "DARK" = b.logo_bg === "DARK" ? "DARK" : "LIGHT";
    return { id: b.id, name: b.name, subtitle, logoUrl, logoBg };
  });
  const activeBusinessId = list.find((b) => b.id === cookieBusinessId)?.id ?? list[0]?.id ?? null;

  return (
    <AppShell
      navItems={navItemsForRole(ctx.primaryRole)}
      user={{ fullName: ctx.fullName, email: ctx.email, primaryRole: ctx.primaryRole }}
      businesses={list}
      activeBusinessId={activeBusinessId}
    >
      {children}
    </AppShell>
  );
}
