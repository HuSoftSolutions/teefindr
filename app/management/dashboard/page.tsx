import Link from "next/link";
import { redirect } from "next/navigation";
import { getUserContext } from "@/lib/auth/get-user-context";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { BusinessLogoForm } from "@/app/management/dashboard/business-logo-form";

function formatDateTime(value: string) {
  const date = new Date(value);
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export default async function ManagementDashboardPage({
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

  const businessIds =
    ctx.primaryRole === "SUPERADMIN" ? null : ctx.businessMemberships.map((m) => m.business_id);

  const businessesQuery = supabase.from("businesses").select("id, name, slug, is_active").order("name");
  const { data: businesses, error: businessesError } =
    businessIds && businessIds.length > 0
      ? await businessesQuery.in("id", businessIds)
      : await businessesQuery;

  if (businessesError) {
    return (
      <div className="mx-auto max-w-5xl space-y-3 px-4 py-10">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold text-[var(--tf-text-primary)]">Management dashboard</h1>
        </header>
        <p className="text-sm text-[var(--tf-error)]">{businessesError.message}</p>
      </div>
    );
  }

  const availableBusinesses = businesses ?? [];
  if (availableBusinesses.length === 0) {
    return (
      <div className="mx-auto max-w-5xl space-y-3 px-4 py-10">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold text-[var(--tf-text-primary)]">Management dashboard</h1>
        </header>
        <p className="text-sm text-[var(--tf-text-muted)]">No businesses are linked to your account yet.</p>
        <div>
          <Link
            href="/profile"
            className="inline-flex items-center justify-center rounded-md border border-[var(--tf-border)] px-3 py-2 text-sm font-medium text-[var(--tf-text-primary)] hover:bg-[var(--tf-surface)]/70"
          >
            Go to profile
          </Link>
        </div>
      </div>
    );
  }

  const selected =
    availableBusinesses.find((b) => b.id === businessId) ??
    availableBusinesses.find((b) => b.id === cookieBusinessId) ??
    availableBusinesses[0];

  const isManager =
    ctx.primaryRole === "SUPERADMIN" ||
    ctx.businessMemberships.some((m) => m.business_id === selected.id && (m.role === "OWNER" || m.role === "MANAGER"));

  const { data: selectedBusiness } = await supabase
    .from("businesses")
    .select("id, logo_path, logo_bg")
    .eq("id", selected.id)
    .maybeSingle();
  const logoUrl =
    selectedBusiness?.logo_path ? supabase.storage.from("business-logos").getPublicUrl(selectedBusiness.logo_path).data.publicUrl : null;
  const logoBg: "LIGHT" | "DARK" = selectedBusiness?.logo_bg === "DARK" ? "DARK" : "LIGHT";

  const { count: locationCount } = await supabase
    .from("locations")
    .select("id", { count: "exact", head: true })
    .eq("business_id", selected.id);

  const { data: locationIds } = await supabase
    .from("locations")
    .select("id")
    .eq("business_id", selected.id);

  const locationIdList = (locationIds ?? []).map((l) => l.id);

  const { count: bayCount } =
    locationIdList.length > 0
      ? await supabase
          .from("bays")
          .select("id", { count: "exact", head: true })
          .in("location_id", locationIdList)
      : { count: 0 };

  const nowIso = new Date().toISOString();
  const { data: upcoming, count: upcomingCount } = await supabase
    .from("reservations")
    .select("id, start_time, end_time, status, location_id, bay_id", { count: "exact" })
    .eq("business_id", selected.id)
    .gte("start_time", nowIso)
    .in("status", ["PENDING", "CONFIRMED"])
    .order("start_time", { ascending: true })
    .limit(5);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-10">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold text-[var(--tf-text-primary)]">Management dashboard</h1>
        <p className="text-sm text-[var(--tf-text-muted)]">
          Business operations for <span className="font-medium text-[var(--tf-text-primary)]">{selected.name}</span>.
        </p>
      </header>

      {isManager ? <BusinessLogoForm businessId={selected.id} logoUrl={logoUrl} logoBg={logoBg} /> : null}

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-[var(--tf-text-muted)]">Locations</p>
          <p className="mt-2 text-3xl font-semibold text-[var(--tf-text-primary)]">{locationCount ?? 0}</p>
          <Link
            href="/management/locations"
            className="mt-3 inline-flex text-sm font-medium text-[var(--tf-text-primary)] underline"
          >
            Manage locations
          </Link>
        </div>
        <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-[var(--tf-text-muted)]">Bays</p>
          <p className="mt-2 text-3xl font-semibold text-[var(--tf-text-primary)]">{bayCount ?? 0}</p>
          <p className="mt-3 text-sm text-[var(--tf-text-muted)]">Across all locations</p>
        </div>
        <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-[var(--tf-text-muted)]">Upcoming reservations</p>
          <p className="mt-2 text-3xl font-semibold text-[var(--tf-text-primary)]">{upcomingCount ?? 0}</p>
          <p className="mt-3 text-sm text-[var(--tf-text-muted)]">Next 7 days not filtered yet</p>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[var(--tf-text-primary)]">Next reservations</h2>
          <Link href="/management/dashboard" className="text-sm font-medium text-[var(--tf-text-primary)] underline">
            Refresh
          </Link>
        </div>
        {upcoming && upcoming.length > 0 ? (
          <div className="mt-4 overflow-hidden rounded-lg border border-[var(--tf-border)]">
            <table className="min-w-full text-sm">
              <thead className="bg-[var(--tf-bg)] text-left text-[var(--tf-text-muted)]">
                <tr>
                  <th className="px-4 py-2 font-medium">Start</th>
                  <th className="px-4 py-2 font-medium">End</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--tf-border)]">
                {upcoming.map((r) => (
                  <tr key={r.id} className="text-[var(--tf-text-primary)]">
                    <td className="px-4 py-2">{formatDateTime(r.start_time)}</td>
                    <td className="px-4 py-2">{formatDateTime(r.end_time)}</td>
                    <td className="px-4 py-2">
                      <span className="rounded-full bg-[var(--tf-badge)] px-2 py-0.5 text-xs font-medium text-[var(--tf-badge-text)]">
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-3 text-sm text-[var(--tf-text-muted)]">No upcoming reservations.</p>
        )}
      </section>
    </div>
  );
}
