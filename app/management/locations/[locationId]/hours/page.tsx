import { redirect } from "next/navigation";
import { getUserContext } from "@/lib/auth/get-user-context";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { HoursForm } from "@/app/management/locations/[locationId]/hours/hours-form";
import type { HoursOfOperation } from "@/app/management/locations/location-hours-editor";

export default async function LocationHoursPage({ params }: { params: Promise<{ locationId: string }> }) {
  const ctx = await getUserContext();
  if (!ctx) redirect("/auth/sign-in");
  const isBusinessUser = ctx.businessMemberships.length > 0 || ctx.primaryRole === "SUPERADMIN";
  if (!isBusinessUser) redirect("/");

  const { locationId } = await params;
  const supabase = await createServerSupabaseClient();
  const { data: location } = await supabase
    .from("locations")
    .select("id, business_id, hours_of_operation")
    .eq("id", locationId)
    .maybeSingle();

  if (!location) redirect("/management/locations");
  const allowed =
    ctx.primaryRole === "SUPERADMIN" || ctx.businessMemberships.some((m) => m.business_id === location.business_id);
  if (!allowed) redirect("/management/locations");

  return (
    <HoursForm
      businessId={location.business_id}
      locationId={location.id}
      initialHours={(location.hours_of_operation as unknown as HoursOfOperation) ?? null}
    />
  );
}

