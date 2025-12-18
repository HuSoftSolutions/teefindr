"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createReservationAction, type ReservationFormState } from "@/app/actions/management-reservations";

type LocationOption = {
  id: string;
  name: string;
  timezone: string;
  hours_of_operation: unknown;
};

type BayOption = {
  id: string;
  name: string;
  is_active: boolean;
  player_limit: number;
  slot_interval_minutes: number;
  features: string[];
};

type ExistingReservation = {
  id: string;
  start_time: string;
  end_time: string;
  status: string;
};

type ReservationWithCustomer = ExistingReservation & {
  customer_profile?: { full_name: string | null } | null;
};

const initialState: ReservationFormState = {};

function addMinutes(date: Date, minutes: number) {
  return new Date(date.getTime() + minutes * 60_000);
}

function fmtTime(iso: string) {
  return new Date(iso).toISOString().slice(11, 16);
}

function fmtShortDateTime(iso: string) {
  const d = new Date(iso);
  const date = d.toISOString().slice(0, 10);
  const time = d.toISOString().slice(11, 16);
  return `${date} ${time}`;
}

function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (remainder === 0) return `${hours}h`;
  return `${hours}h ${remainder}m`;
}

function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  return aStart < bEnd && bStart < aEnd;
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center justify-center rounded-md bg-[var(--tf-accent)] px-3 py-2 text-sm font-medium text-[var(--tf-accent-contrast)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? "Booking..." : "Create reservation"}
    </button>
  );
}

export function BookingPanel({
  businessId,
  locations,
  selectedLocationId,
  bays,
  selectedBayId,
  date,
  hours,
  intervalMinutes,
  existingReservations,
  upcomingReservations,
  historyReservations,
}: {
  businessId: string;
  locations: LocationOption[];
  selectedLocationId: string | null;
  bays: BayOption[];
  selectedBayId: string | null;
  date: string;
  hours: { closed: boolean; open: string; close: string } | null;
  intervalMinutes: number;
  existingReservations: ExistingReservation[];
  upcomingReservations: ReservationWithCustomer[];
  historyReservations: ReservationWithCustomer[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [state, formAction] = useActionState(createReservationAction, initialState);

  const selectedBay = useMemo(() => bays.find((b) => b.id === selectedBayId) ?? null, [bays, selectedBayId]);
  const playerLimit = selectedBay?.player_limit ?? 4;

  const slots = useMemo(() => {
    if (!hours || hours.closed) return [];
    if (!selectedBayId) return [];
    const start = new Date(`${date}T${hours.open}:00.000Z`);
    const end = new Date(`${date}T${hours.close}:00.000Z`);
    const results: Array<{ start: string; end: string; available: boolean }> = [];
    for (let cursor = start; cursor < end; cursor = addMinutes(cursor, intervalMinutes)) {
      const slotStart = cursor.toISOString();
      const slotEnd = addMinutes(cursor, intervalMinutes).toISOString();
      const blocked = existingReservations.some((r) => overlaps(slotStart, slotEnd, r.start_time, r.end_time));
      results.push({ start: slotStart, end: slotEnd, available: !blocked });
    }
    return results;
  }, [date, existingReservations, hours, intervalMinutes, selectedBayId]);

  const [startTime, setStartTime] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(() => intervalMinutes * 4);
  const [players, setPlayers] = useState(1);

  const maxRuns = useMemo(() => {
    const runs = new Array<number>(slots.length).fill(0);
    for (let i = slots.length - 1; i >= 0; i -= 1) {
      runs[i] = slots[i]?.available ? 1 + (runs[i + 1] ?? 0) : 0;
    }
    return runs;
  }, [slots]);

  const durationSlots = useMemo(() => {
    if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) return 1;
    const raw = Math.round(durationMinutes / intervalMinutes);
    return Math.max(1, raw);
  }, [durationMinutes, intervalMinutes]);

  const updateQuery = (next: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(next).forEach(([k, v]) => {
      if (!v) params.delete(k);
      else params.set(k, v);
    });
    router.push(`${pathname}?${params.toString()}`);
    router.refresh();
  };

  useEffect(() => {
    const firstFitting = slots.find((s, idx) => s.available && (maxRuns[idx] ?? 0) >= durationSlots)?.start ?? "";
    const firstAny = slots.find((s) => s.available)?.start ?? "";
    const nextStart = firstFitting || firstAny;

    const currentIndex = slots.findIndex((s) => s.start === startTime);
    const currentMax = currentIndex >= 0 ? (maxRuns[currentIndex] ?? 0) : 0;
    const nextMax = currentMax > 0 ? currentMax : maxRuns[slots.findIndex((s) => s.start === nextStart)] ?? 0;

    if (!startTime || !slots.some((s) => s.start === startTime) || currentMax < durationSlots) {
      setTimeout(() => setStartTime(nextStart), 0);
    }

    const maxSelectableSlots = Math.min(16, nextMax || 16);
    const desiredSlots = Math.min(durationSlots, Math.max(1, maxSelectableSlots));
    const desiredMinutes = desiredSlots * intervalMinutes;
    if (desiredMinutes !== durationMinutes) {
      setTimeout(() => setDurationMinutes(desiredMinutes), 0);
    }
  }, [durationMinutes, durationSlots, intervalMinutes, maxRuns, slots, startTime]);

  const durationOptions = useMemo(() => {
    const index = slots.findIndex((s) => s.start === startTime);
    if (index < 0) return [];
    const maxForStart = Math.min(16, maxRuns[index] ?? 0);
    return Array.from({ length: maxForStart }, (_, idx) => (idx + 1) * intervalMinutes);
  }, [intervalMinutes, maxRuns, slots, startTime]);

  return (
    <section className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-1 space-y-4">
        <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-[var(--tf-text-primary)]">Context</h2>
          <div className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-medium text-[var(--tf-text-muted)]">Location</label>
              <select
                value={selectedLocationId ?? ""}
                onChange={(e) => updateQuery({ locationId: e.target.value, bayId: "" })}
                className="mt-1 w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)]"
              >
                {(locations ?? []).map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--tf-text-muted)]">Bay</label>
              <select
                value={selectedBayId ?? ""}
                onChange={(e) => updateQuery({ bayId: e.target.value })}
                className="mt-1 w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)]"
              >
                {(bays ?? []).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              {selectedBay ? (
                <p className="mt-2 text-xs text-[var(--tf-text-muted)]">
                  {selectedBay.player_limit} players • {selectedBay.slot_interval_minutes} min slots
                </p>
              ) : null}
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--tf-text-muted)]">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => updateQuery({ date: e.target.value })}
                className="mt-1 w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)]"
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-[var(--tf-text-primary)]">Create</h2>
          {!hours ? (
            <p className="mt-3 text-sm text-[var(--tf-text-muted)]">Select a location and bay to see availability.</p>
          ) : hours.closed ? (
            <p className="mt-3 text-sm text-[var(--tf-text-muted)]">This location is closed on that day.</p>
          ) : (
            <form action={formAction} className="mt-4 space-y-3">
              <input type="hidden" name="businessId" value={businessId} />
              <input type="hidden" name="locationId" value={selectedLocationId ?? ""} />
              <input type="hidden" name="bayId" value={selectedBayId ?? ""} />
              <input type="hidden" name="slotIntervalMinutes" value={String(intervalMinutes)} />
              <input type="hidden" name="durationMinutes" value={String(durationMinutes)} />

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[var(--tf-text-muted)]">Start time</label>
                <select
                  name="startTime"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)]"
                >
                  {slots.map((s, idx) => {
                    const canFit = s.available && (maxRuns[idx] ?? 0) >= durationSlots;
                    return (
                      <option key={s.start} value={s.start} disabled={!canFit}>
                        {fmtTime(s.start)} {canFit ? "" : "• unavailable"}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[var(--tf-text-muted)]">Duration</label>
                  <select
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)]"
                    disabled={durationOptions.length === 0}
                  >
                    {durationOptions.map((mins) => (
                      <option key={mins} value={mins}>
                        {formatDuration(mins)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[var(--tf-text-muted)]">
                    Players (max {playerLimit})
                  </label>
                  <input
                    type="number"
                    name="players"
                    min={1}
                    max={playerLimit}
                    value={players}
                    onChange={(e) => setPlayers(Number(e.target.value))}
                    className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)]"
                  />
                </div>
              </div>

              {state.error ? <p className="text-sm text-[var(--tf-error)]">{state.error}</p> : null}
              {state.success ? <p className="text-sm text-[var(--tf-success)]">{state.success}</p> : null}
              <SubmitButton />
            </form>
          )}
        </div>
      </div>

      <div className="lg:col-span-2 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[var(--tf-text-primary)]">Availability</h2>
          {hours && !hours.closed ? (
            <p className="text-xs text-[var(--tf-text-muted)]">
              Hours: {hours.open}–{hours.close} (UTC for now)
            </p>
          ) : null}
        </div>

        {!selectedBayId ? (
          <p className="mt-3 text-sm text-[var(--tf-text-muted)]">Select a bay to see slots.</p>
        ) : !hours ? (
          <p className="mt-3 text-sm text-[var(--tf-text-muted)]">Select a location to see hours.</p>
        ) : hours.closed ? (
          <p className="mt-3 text-sm text-[var(--tf-text-muted)]">Closed.</p>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {slots.map((s, idx) => {
              const canFit = s.available && (maxRuns[idx] ?? 0) >= durationSlots;
              return (
                <button
                  key={s.start}
                  type="button"
                  onClick={() => setStartTime(s.start)}
                  disabled={!canFit}
                  className={`rounded-md border px-3 py-2 text-sm font-medium ${
                    startTime === s.start
                      ? "border-[var(--tf-accent)] bg-[color:color-mix(in_srgb,var(--tf-accent)_10%,var(--tf-surface))] text-[var(--tf-text-primary)]"
                      : "border-[var(--tf-border)] bg-[var(--tf-surface)] text-[var(--tf-text-primary)]"
                  } ${canFit ? "hover:bg-[var(--tf-bg)]" : "cursor-not-allowed opacity-50"}`}
                >
                  {fmtTime(s.start)}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <section className="rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg)] p-4">
            <h3 className="text-sm font-semibold text-[var(--tf-text-primary)]">Upcoming (this bay)</h3>
            {upcomingReservations.length > 0 ? (
              <div className="mt-3 space-y-2">
                {upcomingReservations.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium text-[var(--tf-text-primary)]">{fmtShortDateTime(r.start_time)}</p>
                      <p className="text-xs text-[var(--tf-text-muted)]">{r.status}</p>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--tf-text-muted)]">
                      {fmtTime(r.start_time)}–{fmtTime(r.end_time)} •{" "}
                      {r.customer_profile?.full_name?.trim() ? r.customer_profile.full_name : "Customer"}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-[var(--tf-text-muted)]">No upcoming reservations.</p>
            )}
          </section>

          <section className="rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg)] p-4">
            <h3 className="text-sm font-semibold text-[var(--tf-text-primary)]">History (this bay)</h3>
            {historyReservations.length > 0 ? (
              <div className="mt-3 space-y-2">
                {historyReservations.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium text-[var(--tf-text-primary)]">{fmtShortDateTime(r.start_time)}</p>
                      <p className="text-xs text-[var(--tf-text-muted)]">{r.status}</p>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--tf-text-muted)]">
                      {fmtTime(r.start_time)}–{fmtTime(r.end_time)} •{" "}
                      {r.customer_profile?.full_name?.trim() ? r.customer_profile.full_name : "Customer"}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-[var(--tf-text-muted)]">No past reservations.</p>
            )}
          </section>
        </div>
      </div>
    </section>
  );
}
