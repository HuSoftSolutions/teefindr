import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AppShell } from "@/app/_components/app-shell";
import { getUserContext } from "@/lib/auth/get-user-context";
import { Building2Icon } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const navItems = [
  { label: "Businesses", href: "/admin/businesses", icon: <Building2Icon className="h-4 w-4" /> },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getUserContext();

  if (!ctx) {
    redirect("/auth/sign-in");
  }

  if (ctx.primaryRole !== "SUPERADMIN") {
    redirect("/");
  }

  const supabase = await createServerSupabaseClient();
  const { data: businesses } = await supabase
    .from("businesses")
    .select("id, name, is_active, logo_path, logo_bg")
    .order("name");
  const cookieStore = await cookies();
  const cookieBusinessId = cookieStore.get("tf_active_business_id")?.value ?? null;
  const list = (businesses ?? []).map((b) => {
    const logoUrl = b.logo_path ? supabase.storage.from("business-logos").getPublicUrl(b.logo_path).data.publicUrl : null;
    const logoBg: "LIGHT" | "DARK" = b.logo_bg === "DARK" ? "DARK" : "LIGHT";
    return { id: b.id, name: b.name, subtitle: "Superadmin", logoUrl, logoBg };
  });
  const activeBusinessId = list.find((b) => b.id === cookieBusinessId)?.id ?? list[0]?.id ?? null;

  return (
    <AppShell
      navItems={navItems}
      user={{ fullName: ctx.fullName, email: ctx.email, primaryRole: ctx.primaryRole }}
      businesses={list}
      activeBusinessId={activeBusinessId}
    >
      {children}
    </AppShell>
  );
}
