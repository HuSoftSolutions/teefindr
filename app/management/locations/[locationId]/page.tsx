import { redirect } from "next/navigation";
import { getUserContext } from "@/lib/auth/get-user-context";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { GeneralForm } from "@/app/management/locations/[locationId]/general-form";

export default async function LocationDetailPage({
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
    .select("id, name, timezone, address, business_id")
    .eq("id", locationId)
    .maybeSingle();

  if (!location) redirect("/management/locations");
  const allowed =
    ctx.primaryRole === "SUPERADMIN" || ctx.businessMemberships.some((m) => m.business_id === location.business_id);
  if (!allowed) redirect("/management/locations");

  return (
    <GeneralForm
      businessId={location.business_id}
      locationId={location.id}
      initial={{ name: location.name, timezone: location.timezone, address: location.address ?? "" }}
    />
  );
}
