import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUserContext } from "@/lib/auth/get-user-context";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { TeeSheet } from "@/app/management/teesheet/teesheet";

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

export default async function ManagementTeeSheetPage({
  searchParams,
}: {
  searchParams: Promise<{ businessId?: string; locationId?: string; date?: string }>;
}) {
  const ctx = await getUserContext();
  if (!ctx) redirect("/auth/sign-in");
  const isBusinessUser = ctx.businessMemberships.length > 0 || ctx.primaryRole === "SUPERADMIN";
  if (!isBusinessUser) redirect("/");

  const { businessId, locationId, date } = await searchParams;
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

  const bays = await (async () => {
    if (!selectedLocation) return [] as BayRow[];

    const baseSelect = "id, name, is_active, player_limit, slot_interval_minutes";
    const query = (select: string) =>
      supabase
        .from("bays")
        .select(select)
        .eq("location_id", selectedLocation.id)
        .order("display_order", { ascending: true });

    const withOffset = await query(`${baseSelect}, slot_start_offset_minutes`);
    if (!withOffset.error) return (withOffset.data ?? []) as unknown as BayRow[];

    const fallback = await query(baseSelect);
    return ((fallback.data ?? []) as unknown as Omit<BayRow, "slot_start_offset_minutes">[]).map((b) => ({
      ...b,
      slot_start_offset_minutes: 0,
    }));
  })();

  const activeBays = (bays ?? []).filter((b) => b.is_active);

  const selectedDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : toIsoDate(new Date());
  const dow = dayOfWeek(selectedDate);
  const hours = selectedLocation ? getDayHours(selectedLocation.hours_of_operation, dow) : null;

  function gcd(a: number, b: number) {
    let x = Math.abs(a);
    let y = Math.abs(b);
    while (y) {
      const t = y;
      y = x % y;
      x = t;
    }
    return x || 1;
  }

  const baseInterval = (() => {
    const candidates = activeBays.flatMap((b) => [
      b.slot_interval_minutes ?? 15,
      b.slot_start_offset_minutes ?? 0,
      5,
    ]);
    const g = candidates.reduce((acc, v) => gcd(acc, v), candidates[0] ?? 15);
    return Math.max(5, Math.min(60, g || 15));
  })();

  const openIso = hours ? utcAt(selectedDate, hours.open) : null;
  const closeIso = hours ? utcAt(selectedDate, hours.close) : null;

  const { data: reservations } =
    activeBays.length > 0 && openIso && closeIso
      ? await supabase
          .from("reservations")
          .select("id, bay_id, start_time, end_time, status, customer_profile:profiles(full_name)")
          .in(
            "status",
            ["PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED"] // hide CANCELLED
          )
          .in(
            "bay_id",
            activeBays.map((b) => b.id)
          )
          .gte("start_time", openIso)
          .lt("start_time", closeIso)
      : { data: [] as ReservationRow[] };

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10">
      <TeeSheet
        businessId={selectedBusiness.id}
        locations={locations ?? []}
        selectedLocationId={selectedLocation?.id ?? null}
        bays={activeBays}
        date={selectedDate}
        hours={hours}
        baseIntervalMinutes={baseInterval}
        reservations={(reservations ?? []) as ReservationRow[]}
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
  slot_start_offset_minutes: number;
};

type ReservationRow = {
  id: string;
  bay_id: string;
  start_time: string;
  end_time: string;
  status: string;
  customer_profile?: { full_name: string | null } | null;
};
