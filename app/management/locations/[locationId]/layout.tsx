import Link from "next/link";
import { redirect } from "next/navigation";
import { getUserContext } from "@/lib/auth/get-user-context";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { LocationTabs } from "@/app/management/locations/[locationId]/tabs";

export default async function LocationLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locationId: string }>;
}) {
  const ctx = await getUserContext();
  if (!ctx) redirect("/auth/sign-in");
  const isBusinessUser = ctx.businessMemberships.length > 0 || ctx.primaryRole === "SUPERADMIN";
  if (!isBusinessUser) redirect("/");

  const { locationId } = await params;
  const supabase = await createServerSupabaseClient();
  const { data: location } = await supabase
    .from("locations")
    .select("id, name, business_id")
    .eq("id", locationId)
    .maybeSingle();

  if (!location) redirect("/management/locations");

  const allowed =
    ctx.primaryRole === "SUPERADMIN" || ctx.businessMemberships.some((m) => m.business_id === location.business_id);
  if (!allowed) redirect("/management/locations");

  const base = `/management/locations/${location.id}`;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-10">
      <section className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-[var(--tf-text-primary)]">{location.name}</h1>
            <p className="text-sm text-[var(--tf-text-muted)]">Manage configuration for this location.</p>
          </div>
          <Link
            href={`/management/locations?businessId=${location.business_id}`}
            className="inline-flex items-center justify-center rounded-md border border-[var(--tf-border)] bg-[var(--tf-bg)] px-3 py-2 text-sm font-medium text-[var(--tf-text-primary)] hover:bg-[color:color-mix(in_srgb,var(--tf-bg)_60%,var(--tf-surface))]"
          >
            Back to locations
          </Link>
        </div>

        <div className="mt-4">
          <LocationTabs baseHref={base} />
        </div>
      </section>

      {children}
    </div>
  );
}

