import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUserContext } from "@/lib/auth/get-user-context";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { AddLocationModal } from "@/app/management/locations/add-location-modal";

export default async function ManagementLocationsPage({
  searchParams,
}: {
  searchParams: Promise<{ businessId?: string }>;
}) {
  const ctx = await getUserContext();

  if (!ctx) {
    redirect("/auth/sign-in");
  }

  const isBusinessUser = ctx.businessMemberships.length > 0 || ctx.primaryRole === "SUPERADMIN";
  if (!isBusinessUser) {
    redirect("/");
  }

  const { businessId } = await searchParams;
  const cookieStore = await cookies();
  const cookieBusinessId = cookieStore.get("tf_active_business_id")?.value;
  const supabase = await createServerSupabaseClient();

  const businessesQuery = supabase.from("businesses").select("id, name, slug, is_active").order("name");
  const businessIds = ctx.primaryRole === "SUPERADMIN" ? null : ctx.businessMemberships.map((m) => m.business_id);
  const { data: businesses } =
    businessIds && businessIds.length > 0 ? await businessesQuery.in("id", businessIds) : await businessesQuery;

  const availableBusinesses = businesses ?? [];
  if (availableBusinesses.length === 0) {
    redirect("/profile");
  }

  const selected =
    availableBusinesses.find((b) => b.id === businessId) ??
    availableBusinesses.find((b) => b.id === cookieBusinessId) ??
    availableBusinesses[0];

  const { data: locations } = await supabase
    .from("locations")
    .select("id, name, timezone, address, created_at, hours_of_operation")
    .eq("business_id", selected.id)
    .order("name");

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-[var(--tf-text-primary)]">Locations</h1>
          <p className="text-sm text-[var(--tf-text-muted)]">
            Manage locations for <span className="font-medium text-[var(--tf-text-primary)]">{selected.name}</span>.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <AddLocationModal businessId={selected.id} />
        </div>
      </header>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[var(--tf-text-primary)]">Existing locations</h2>
          <Link href="/management/dashboard" className="text-sm font-medium text-[var(--tf-text-primary)] underline">
            Back to dashboard
          </Link>
        </div>
        {locations && locations.length > 0 ? (
          <div className="overflow-hidden rounded-lg border border-[var(--tf-border)]">
            <table className="min-w-full text-sm">
              <thead className="bg-[var(--tf-bg)] text-left text-[var(--tf-text-muted)]">
                <tr>
                  <th className="px-4 py-2 font-medium">Name</th>
                  <th className="px-4 py-2 font-medium">Timezone</th>
                  <th className="px-4 py-2 font-medium">Address</th>
                  <th className="px-4 py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--tf-border)]">
                {locations.map((loc) => (
                  <tr key={loc.id} className="text-[var(--tf-text-primary)]">
                    <td className="px-4 py-2 font-medium">{loc.name}</td>
                    <td className="px-4 py-2 text-[var(--tf-text-muted)]">{loc.timezone}</td>
                    <td className="px-4 py-2 text-[var(--tf-text-muted)]">{loc.address || "—"}</td>
                    <td className="px-4 py-2 text-right">
                      <div className="flex justify-end gap-3">
                        <Link
                          href={`/management/locations/${loc.id}?businessId=${selected.id}`}
                          className="text-sm font-medium text-[var(--tf-text-primary)] underline"
                        >
                          Edit
                        </Link>
                        <Link
                          href={`/management/locations/${loc.id}/bays?businessId=${selected.id}`}
                          className="text-sm font-medium text-[var(--tf-text-primary)] underline"
                        >
                          Bays
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-[var(--tf-text-muted)]">No locations yet.</p>
        )}
      </section>
    </div>
  );
}
