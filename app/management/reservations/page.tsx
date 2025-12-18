import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUserContext } from "@/lib/auth/get-user-context";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { BookingPanel } from "@/app/management/reservations/panel";

function toIsoDate(value: Date) {
  return value.toISOString().slice(0, 10);
}

function utcAt(dateIso: string, hhmm: string) {
  return new Date(`${dateIso}T${hhmm}:00.000Z`).toISOString();
}

function dayOfWeek(dateIso: string) {
  return new Date(`${dateIso}T00:00:00.000Z`).getUTCDay();
}

type HoursOfOperation = {
  weekly?: Array<{ day: number; closed: boolean; open: string; close: string }>;
};

function getDayHours(hours: unknown, day: number) {
  const typed = (hours ?? {}) as HoursOfOperation;
  const weekly = Array.isArray(typed.weekly) ? typed.weekly : [];
  const match = weekly.find((d) => d.day === day);
  if (!match) return { closed: false, open: "09:00", close: "17:00" };
  return match;
}

export default async function ManagementReservationsPage({
  searchParams,
}: {
  searchParams: Promise<{ businessId?: string; locationId?: string; bayId?: string; date?: string }>;
}) {
  const ctx = await getUserContext();
  if (!ctx) redirect("/auth/sign-in");
  const isBusinessUser = ctx.businessMemberships.length > 0 || ctx.primaryRole === "SUPERADMIN";
  if (!isBusinessUser) redirect("/");

  const { businessId, locationId, bayId, date } = await searchParams;
  const cookieStore = await cookies();
  const cookieBusinessId = cookieStore.get("tf_active_business_id")?.value;
  const supabase = await createServerSupabaseClient();

  const businessesQuery = supabase.from("businesses").select("id, name, slug, is_active").order("name");
  const businessIds = ctx.primaryRole === "SUPERADMIN" ? null : ctx.businessMemberships.map((m) => m.business_id);
  const { data: businesses } =
    businessIds && businessIds.length > 0 ? await businessesQuery.in("id", businessIds) : await businessesQuery;

  const availableBusinesses = businesses ?? [];
  if (availableBusinesses.length === 0) redirect("/profile");

  const selectedBusiness =
    availableBusinesses.find((b) => b.id === businessId) ??
    availableBusinesses.find((b) => b.id === cookieBusinessId) ??
    availableBusinesses[0];

  const { data: locations } = await supabase
    .from("locations")
    .select("id, name, timezone, hours_of_operation")
    .eq("business_id", selectedBusiness.id)
    .order("name");

  const selectedLocation = (locations ?? []).find((l) => l.id === locationId) ?? (locations ?? [])[0] ?? null;

  const { data: bays } = selectedLocation
    ? await supabase
        .from("bays")
        .select("id, name, is_active, player_limit, slot_interval_minutes, features")
        .eq("location_id", selectedLocation.id)
        .order("display_order", { ascending: true })
    : { data: [] as BayRow[] };

  const selectedBay = (bays ?? []).find((b) => b.id === bayId) ?? (bays ?? [])[0] ?? null;

  const selectedDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : toIsoDate(new Date());

  const dow = dayOfWeek(selectedDate);
  const hours = selectedLocation ? getDayHours(selectedLocation.hours_of_operation, dow) : null;

  const interval = selectedBay?.slot_interval_minutes ?? 15;
  const openIso = hours ? utcAt(selectedDate, hours.open) : null;
  const closeIso = hours ? utcAt(selectedDate, hours.close) : null;

  const { data: existing } =
    selectedBay && openIso && closeIso
      ? await supabase
          .from("reservations")
          .select("id, start_time, end_time, status")
          .eq("bay_id", selectedBay.id)
          .in("status", ["PENDING", "CONFIRMED", "IN_PROGRESS"])
          .gte("start_time", openIso)
          .lte("start_time", closeIso)
      : { data: [] as ReservationRow[] };

  const nowIso = new Date().toISOString();
  const { data: upcoming } =
    selectedBay
      ? await supabase
          .from("reservations")
          .select("id, start_time, end_time, status, customer_profile:profiles(full_name)")
          .eq("bay_id", selectedBay.id)
          .in("status", ["PENDING", "CONFIRMED", "IN_PROGRESS"])
          .gte("start_time", nowIso)
          .order("start_time", { ascending: true })
          .limit(20)
      : { data: [] as ReservationWithCustomerRow[] };

  const { data: history } =
    selectedBay
      ? await supabase
          .from("reservations")
          .select("id, start_time, end_time, status, customer_profile:profiles(full_name)")
          .eq("bay_id", selectedBay.id)
          .lt("start_time", nowIso)
          .order("start_time", { ascending: false })
          .limit(20)
      : { data: [] as ReservationWithCustomerRow[] };

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10">
      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-[var(--tf-text-muted)]">Location</p>
          <div className="mt-2">
            {selectedLocation ? (
              <p className="text-sm font-medium text-[var(--tf-text-primary)]">{selectedLocation.name}</p>
            ) : (
              <p className="text-sm text-[var(--tf-text-muted)]">No locations yet.</p>
            )}
          </div>
          <div className="mt-3">
            <Link
              href={`/management/locations?businessId=${selectedBusiness.id}`}
              className="text-sm font-medium text-[var(--tf-text-primary)] underline"
            >
              Manage locations
            </Link>
          </div>
        </div>
        <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-[var(--tf-text-muted)]">Bay</p>
          <div className="mt-2">
            {selectedBay ? (
              <p className="text-sm font-medium text-[var(--tf-text-primary)]">{selectedBay.name}</p>
            ) : (
              <p className="text-sm text-[var(--tf-text-muted)]">No bays yet.</p>
            )}
          </div>
          <div className="mt-3">
            {selectedLocation ? (
              <Link
                href={`/management/locations/${selectedLocation.id}/bays?businessId=${selectedBusiness.id}`}
                className="text-sm font-medium text-[var(--tf-text-primary)] underline"
              >
                Manage bays
              </Link>
            ) : null}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-[var(--tf-text-muted)]">Date</p>
          <p className="mt-2 text-sm font-medium text-[var(--tf-text-primary)]">{selectedDate}</p>
          <p className="mt-3 text-xs text-[var(--tf-text-muted)]">
            Availability uses the location hours and bay slot interval.
          </p>
        </div>
      </section>

      <BookingPanel
        businessId={selectedBusiness.id}
        locations={locations ?? []}
        selectedLocationId={selectedLocation?.id ?? null}
        bays={(bays ?? []) as BayRow[]}
        selectedBayId={selectedBay?.id ?? null}
        date={selectedDate}
        hours={hours}
        intervalMinutes={interval}
        existingReservations={(existing ?? []) as ReservationRow[]}
        upcomingReservations={(upcoming ?? []) as ReservationWithCustomerRow[]}
        historyReservations={(history ?? []) as ReservationWithCustomerRow[]}
      />
    </div>
  );
}

type BayRow = {
  id: string;
  name: string;
  is_active: boolean;
  player_limit: number;
  slot_interval_minutes: number;
  features: string[];
};

type ReservationRow = {
  id: string;
  start_time: string;
  end_time: string;
  status: string;
};

type ReservationWithCustomerRow = ReservationRow & {
  customer_profile?: { full_name: string | null } | null;
};
