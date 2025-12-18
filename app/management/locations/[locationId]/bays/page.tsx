import { redirect } from "next/navigation";
import { getUserContext } from "@/lib/auth/get-user-context";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { CreateBayForm } from "@/app/management/locations/[locationId]/bays/create-bay-form";
import { BaysTable } from "@/app/management/locations/[locationId]/bays/table";

export default async function LocationBaysPage({
  params,
}: {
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
    .select("id, name, timezone, business_id")
    .eq("id", locationId)
    .maybeSingle();

  if (!location) redirect("/management/locations");
  const allowed =
    ctx.primaryRole === "SUPERADMIN" || ctx.businessMemberships.some((m) => m.business_id === location.business_id);
  if (!allowed) redirect("/management/locations");

  const { data: bays } = await supabase
    .from("bays")
    .select("id, name, display_order, is_active, location_id, player_limit, slot_interval_minutes, features")
    .eq("location_id", locationId)
    .order("display_order", { ascending: true });

  return (
    <div className="space-y-6">
      <CreateBayForm businessId={location.business_id} locationId={locationId} />

      <section className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-[var(--tf-text-primary)]">Existing bays</h2>
        <BaysTable businessId={location.business_id} locationId={locationId} bays={bays ?? []} />
      </section>
    </div>
  );
}
