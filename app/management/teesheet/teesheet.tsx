"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createMultiBayReservationAction, type ReservationFormState } from "@/app/actions/management-reservations";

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

const initialState: ReservationFormState = {};

function addMinutes(date: Date, minutes: number) {
  return new Date(date.getTime() + minutes * 60_000);
}

function diffMinutes(laterIso: string, earlierIso: string) {
  return Math.round((Date.parse(laterIso) - Date.parse(earlierIso)) / 60_000);
}

function fmtTime(iso: string) {
  return new Date(iso).toISOString().slice(11, 16);
}

function fmtChip(iso: string) {
  return `${fmtTime(iso)}Z`;
}

function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (remainder === 0) return `${hours}h`;
  return `${hours}h ${remainder}m`;
}

function classNames(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

function SubmitButton({ label, disabled }: { label: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="inline-flex items-center justify-center rounded-md bg-[var(--tf-accent)] px-3 py-2 text-sm font-medium text-[var(--tf-accent-contrast)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? "Booking..." : label}
    </button>
  );
}

export function TeeSheet({
  businessId,
  locations,
  selectedLocationId,
  bays,
  date,
  hours,
  baseIntervalMinutes,
  reservations,
  maxStartsPerBay = Number.POSITIVE_INFINITY,
}: {
  businessId: string;
  locations: LocationOption[];
  selectedLocationId: string | null;
  bays: BayOption[];
  date: string;
  hours: { closed: boolean; open: string; close: string } | null;
  baseIntervalMinutes: number;
  reservations: ReservationRow[];
  maxStartsPerBay?: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [state, formAction] = useActionState(createMultiBayReservationAction, initialState);

  const updateQuery = (next: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(next).forEach(([k, v]) => {
      if (!v) params.delete(k);
      else params.set(k, v);
    });
    router.push(`${pathname}?${params.toString()}`);
    router.refresh();
  };

  const openIso = hours && !hours.closed ? new Date(`${date}T${hours.open}:00.000Z`).toISOString() : null;
  const closeIso = hours && !hours.closed ? new Date(`${date}T${hours.close}:00.000Z`).toISOString() : null;

  const slots = useMemo(() => {
    if (!openIso || !closeIso) return [];
    const start = new Date(openIso);
    const end = new Date(closeIso);
    const results: string[] = [];
    for (let cursor = start; cursor < end; cursor = addMinutes(cursor, baseIntervalMinutes)) {
      results.push(cursor.toISOString());
    }
    return results;
  }, [baseIntervalMinutes, closeIso, openIso]);

  const reservationBlocks = useMemo(() => {
    if (!openIso) return [];
    return reservations
      .map((r) => {
        const startIdx = Math.max(0, Math.floor(diffMinutes(r.start_time, openIso) / baseIntervalMinutes));
        const span = Math.max(1, Math.floor(diffMinutes(r.end_time, r.start_time) / baseIntervalMinutes));
        return { ...r, startIdx, span };
      })
      .filter((b) => b.span > 0);
  }, [baseIntervalMinutes, openIso, reservations]);

  const availabilityByBay = useMemo(() => {
    const map = new Map<string, boolean[]>();
    const maxRuns = new Map<string, number[]>();
    for (const bay of bays) {
      const arr = new Array(slots.length).fill(true);
      map.set(bay.id, arr);
      maxRuns.set(bay.id, new Array(slots.length).fill(0));
    }

    if (!openIso) return { available: map, maxRuns };

    for (const r of reservations) {
      const start = Math.floor(diffMinutes(r.start_time, openIso) / baseIntervalMinutes);
      const end = Math.ceil(diffMinutes(r.end_time, openIso) / baseIntervalMinutes);
      const arr = map.get(r.bay_id);
      if (!arr) continue;
      for (let i = Math.max(0, start); i < Math.min(arr.length, end); i += 1) {
        arr[i] = false;
      }
    }

    for (const bay of bays) {
      const arr = map.get(bay.id) ?? [];
      const runs = maxRuns.get(bay.id) ?? [];
      for (let i = arr.length - 1; i >= 0; i -= 1) {
        runs[i] = arr[i] ? 1 + (runs[i + 1] ?? 0) : 0;
      }
    }

    return { available: map, maxRuns };
  }, [baseIntervalMinutes, bays, openIso, reservations, slots.length]);

  const bayById = useMemo(() => new Map(bays.map((b) => [b.id, b])), [bays]);

  const isValidBayStart = useCallback(
    (bay: BayOption, slotIso: string) => {
      if (!openIso) return false;
      const diff = diffMinutes(slotIso, openIso);
      const offset = Math.max(0, Math.floor(bay.slot_start_offset_minutes ?? 0));
      const interval = Math.max(1, Math.floor(bay.slot_interval_minutes ?? baseIntervalMinutes));
      if (diff < offset) return false;
      return (diff - offset) % interval === 0;
    },
    [baseIntervalMinutes, openIso]
  );

  const [selectedStarts, setSelectedStarts] = useState<Record<string, number[]>>({});
  const [durationMinutes, setDurationMinutes] = useState<number>(() => baseIntervalMinutes * 4);
  const [players, setPlayers] = useState<number>(1);
  const [selectedReservationId, setSelectedReservationId] = useState<string | null>(null);

  useEffect(() => {
    setTimeout(() => {
      setSelectedStarts({});
      setSelectedReservationId(null);
    }, 0);
  }, [date, selectedLocationId]);

  const toggleStart = useCallback(
    (bay: BayOption, rowIdx: number) => {
      const slotIso = slots[rowIdx];
      if (!slotIso) return;
      const aligned = isValidBayStart(bay, slotIso);
      const available = availabilityByBay.available.get(bay.id)?.[rowIdx] ?? false;
      if (!aligned || !available) return;

      setSelectedReservationId(null);
      setSelectedStarts((prev) => {
        const current = prev[bay.id] ?? [];
        const already = current.includes(rowIdx);
        if (already) {
          const next = current.filter((i) => i !== rowIdx);
          if (next.length === 0) {
            const copy = { ...prev };
            delete copy[bay.id];
            return copy;
          }
          return { ...prev, [bay.id]: next };
        }

        const next =
          maxStartsPerBay <= 1
            ? [rowIdx]
            : current.length >= maxStartsPerBay
              ? current
              : [...current, rowIdx].sort((a, b) => a - b);
        return { ...prev, [bay.id]: next };
      });
    },
    [availabilityByBay.available, isValidBayStart, maxStartsPerBay, slots]
  );

  const clearSelections = useCallback(() => setSelectedStarts({}), []);

  const selectedItems = useMemo(() => {
    const items: Array<{ bayId: string; rowIdx: number; startTime: string; bay: BayOption }> = [];
    for (const [bayId, indices] of Object.entries(selectedStarts)) {
      const bay = bayById.get(bayId);
      if (!bay) continue;
      for (const idx of indices) {
        const startTime = slots[idx];
        if (!startTime) continue;
        items.push({ bayId, rowIdx: idx, startTime, bay });
      }
    }
    items.sort((a, b) => a.startTime.localeCompare(b.startTime) || a.bay.name.localeCompare(b.bay.name));
    return items;
  }, [bayById, selectedStarts, slots]);

  const selectedCount = selectedItems.length;

  const selectedBayIds = useMemo(() => {
    const ids = new Set<string>();
    for (const item of selectedItems) ids.add(item.bayId);
    return Array.from(ids);
  }, [selectedItems]);

  const selectedBays = useMemo(
    () => selectedBayIds.map((id) => bayById.get(id)).filter(Boolean) as BayOption[],
    [bayById, selectedBayIds]
  );

  const maxPlayers = useMemo(() => {
    if (selectedBays.length === 0) return 1;
    return Math.max(1, Math.min(...selectedBays.map((b) => b.player_limit ?? 1)));
  }, [selectedBays]);

  useEffect(() => {
    if (players <= maxPlayers) return;
    setTimeout(() => setPlayers(maxPlayers), 0);
  }, [maxPlayers, players]);

  const maxSpanForSelections = useMemo(() => {
    if (selectedItems.length === 0) return 0;
    const spans = selectedItems.map((item) => availabilityByBay.maxRuns.get(item.bayId)?.[item.rowIdx] ?? 0);
    return Math.min(...spans);
  }, [availabilityByBay.maxRuns, selectedItems]);

  const durationOptions = useMemo(() => {
    if (selectedItems.length === 0) return [];
    const maxByPolicyMinutes = Math.min(...selectedBays.map((b) => (b.slot_interval_minutes ?? baseIntervalMinutes) * 16));
    const maxByAvailabilityMinutes = maxSpanForSelections * baseIntervalMinutes;
    const maxMinutes = Math.min(maxByPolicyMinutes, maxByAvailabilityMinutes);
    if (!Number.isFinite(maxMinutes) || maxMinutes < baseIntervalMinutes) return [];

    const options: number[] = [];
    for (let mins = baseIntervalMinutes; mins <= maxMinutes; mins += baseIntervalMinutes) {
      const fits = selectedItems.every((item) => {
        const interval = item.bay.slot_interval_minutes ?? baseIntervalMinutes;
        if (mins % interval !== 0) return false;
        const run = availabilityByBay.maxRuns.get(item.bayId)?.[item.rowIdx] ?? 0;
        return run >= Math.round(mins / baseIntervalMinutes);
      });
      if (fits) options.push(mins);
    }
    return options;
  }, [availabilityByBay.maxRuns, baseIntervalMinutes, maxSpanForSelections, selectedBays, selectedItems]);

  useEffect(() => {
    if (selectedItems.length === 0) return;
    const next = durationOptions.includes(durationMinutes) ? durationMinutes : durationOptions[0];
    if (typeof next === "number" && next !== durationMinutes) {
      setTimeout(() => setDurationMinutes(next), 0);
    }
  }, [durationMinutes, durationOptions, selectedItems.length]);

  const isBookDisabled = selectedCount === 0 || durationOptions.length === 0;

  useEffect(() => {
    if (state.success) router.refresh();
  }, [router, state.success]);

  const selectedReservation = useMemo(
    () => reservationBlocks.find((r) => r.id === selectedReservationId) ?? null,
    [reservationBlocks, selectedReservationId]
  );

  if (!hours) {
    return (
      <section className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6 shadow-sm">
        <p className="text-sm text-[var(--tf-text-muted)]">Select a location to see the tee sheet.</p>
      </section>
    );
  }

  if (hours.closed) {
    return (
      <section className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6 shadow-sm">
        <p className="text-sm text-[var(--tf-text-muted)]">This location is closed on that day.</p>
      </section>
    );
  }

  if (!selectedLocationId) {
    return (
      <section className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6 shadow-sm">
        <p className="text-sm text-[var(--tf-text-muted)]">No locations yet.</p>
      </section>
    );
  }

  const gridTemplateColumns = `84px repeat(${bays.length}, minmax(170px, 1fr))`;
  const rowHeight = 34;
  const headerHeight = 40;

  return (
    <section className="grid gap-6 lg:grid-cols-4">
      <div className="lg:col-span-3 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-sm">
        <div className="flex flex-col gap-3 border-b border-[var(--tf-border)] p-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[var(--tf-text-primary)]">Schedule</h2>
            <p className="text-xs text-[var(--tf-text-muted)]">
              Hours: {hours.open}–{hours.close} (UTC for now) • Grid: {baseIntervalMinutes}m
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-[var(--tf-text-muted)]">Location</label>
              <select
                value={selectedLocationId ?? ""}
                onChange={(e) => updateQuery({ locationId: e.target.value })}
                className="rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)]"
              >
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-[var(--tf-text-muted)]">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => updateQuery({ date: e.target.value })}
                className="rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)]"
              />
            </div>
          </div>
        </div>

        <div className="max-h-[70vh] overflow-auto">
          <div
            className="grid min-w-[900px] select-none"
            style={{
              gridTemplateColumns,
              gridTemplateRows: `${headerHeight}px repeat(${slots.length}, ${rowHeight}px)`,
            }}
          >
            <div className="sticky top-0 z-20 border-b border-[var(--tf-border)] bg-[var(--tf-bg)]" />
            {bays.map((bay) => (
              <div
                key={bay.id}
                className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-l border-[var(--tf-border)] bg-[var(--tf-bg)] px-3 text-sm font-semibold text-[var(--tf-text-primary)]"
              >
                <span className="truncate">{bay.name}</span>
                <span className="text-xs font-normal text-[var(--tf-text-muted)]">
                  {bay.slot_interval_minutes}m{bay.slot_start_offset_minutes ? ` (+${bay.slot_start_offset_minutes})` : ""}
                </span>
              </div>
            ))}

            {slots.map((iso, rowIdx) => (
              <div
                key={`time-${iso}`}
                className="border-b border-[var(--tf-border)] bg-[var(--tf-bg)] px-2 text-xs text-[var(--tf-text-muted)]"
                style={{ gridColumn: 1, gridRow: rowIdx + 2, lineHeight: `${rowHeight}px` }}
              >
                {fmtTime(iso)}
              </div>
            ))}

            {slots.map((iso, rowIdx) =>
              bays.map((bay, colIdx) => {
                const aligned = isValidBayStart(bay, iso);
                const available = availabilityByBay.available.get(bay.id)?.[rowIdx] ?? false;
                const isSelectedStart = (selectedStarts[bay.id] ?? []).includes(rowIdx);
                return (
                  <button
                    key={`${bay.id}-${iso}`}
                    type="button"
                    onClick={() => toggleStart(bay, rowIdx)}
                    disabled={!aligned || !available}
                    className={classNames(
                      "border-b border-l border-[var(--tf-border)] text-left text-xs",
                      isSelectedStart
                        ? "bg-[color:color-mix(in_srgb,var(--tf-accent)_12%,var(--tf-surface))]"
                        : "bg-[var(--tf-surface)]",
                      aligned && available ? "hover:bg-[var(--tf-bg)]" : "opacity-50"
                    )}
                    style={{ gridColumn: colIdx + 2, gridRow: rowIdx + 2 }}
                  />
                );
              })
            )}

            {reservationBlocks.map((r) => {
              const colIdx = bays.findIndex((b) => b.id === r.bay_id);
              if (colIdx < 0) return null;
              const title = r.customer_profile?.full_name?.trim() ? r.customer_profile.full_name : "Reservation";
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedReservationId(r.id)}
                  className={classNames(
                    "z-10 m-1 overflow-hidden rounded-md border px-2 py-1 text-left text-xs shadow-sm",
                    selectedReservationId === r.id
                      ? "border-[var(--tf-accent)] bg-[color:color-mix(in_srgb,var(--tf-accent)_14%,var(--tf-surface))]"
                      : "border-[var(--tf-border)] bg-[var(--tf-surface)]"
                  )}
                  style={{
                    gridColumn: colIdx + 2,
                    gridRow: `${r.startIdx + 2} / span ${r.span}`,
                  }}
                  title={`${title} • ${fmtTime(r.start_time)}-${fmtTime(r.end_time)} • ${r.status}`}
                >
                  <p className="truncate font-semibold text-[var(--tf-text-primary)]">{title}</p>
                  <p className="mt-0.5 truncate text-[var(--tf-text-muted)]">
                    {fmtTime(r.start_time)}–{fmtTime(r.end_time)} • {r.status}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <aside className="space-y-4">
        <section className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-[var(--tf-text-primary)]">Book</h3>
          <div className="mt-2 rounded-md border border-[var(--tf-border)] bg-[var(--tf-bg)] p-3">
            <p className="text-xs font-medium text-[var(--tf-text-primary)]">Step 1: select starting times</p>
            <p className="mt-1 text-xs text-[var(--tf-text-muted)]">
              Pick the starting time(s) you want. Duration and players apply to all selected times.
              {maxStartsPerBay <= 1 ? " One per bay." : " Multiple per bay allowed."}
            </p>
          </div>

          <div className="mt-4 space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-[var(--tf-text-muted)]">Selected starts</p>
                <button
                  type="button"
                  onClick={clearSelections}
                  disabled={selectedCount === 0}
                  className="text-xs font-medium text-[var(--tf-text-primary)] underline disabled:opacity-50"
                >
                  Clear
                </button>
              </div>
              {selectedCount === 0 ? (
                <p className="text-xs text-[var(--tf-text-muted)]">Click any available start time on the grid.</p>
              ) : (
                <div className="max-h-56 overflow-auto rounded-md border border-[var(--tf-border)] bg-[var(--tf-bg)] p-2">
                  {selectedBayIds.map((bayId) => {
                    const bay = bayById.get(bayId);
                    if (!bay) return null;
                    const indices = (selectedStarts[bayId] ?? []).slice().sort((a, b) => a - b);
                    return (
                      <div key={bayId} className="border-b border-[var(--tf-border)] last:border-b-0 px-2 py-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium text-[var(--tf-text-primary)]">{bay.name}</p>
                          <p className="text-xs text-[var(--tf-text-muted)]">
                            {bay.slot_interval_minutes}m • +{bay.slot_start_offset_minutes}m
                          </p>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {indices.map((idx) => {
                            const iso = slots[idx];
                            if (!iso) return null;
                            return (
                              <button
                                key={`${bayId}:${iso}`}
                                type="button"
                                onClick={() => toggleStart(bay, idx)}
                                className="rounded-full border border-[var(--tf-border)] bg-[var(--tf-surface)] px-2 py-0.5 text-xs text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg)]"
                              >
                                {fmtChip(iso)} ×
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[var(--tf-text-muted)]">Duration</label>
                <select
                  value={String(durationMinutes)}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)]"
                  disabled={durationOptions.length === 0 || selectedCount === 0}
                >
                  {durationOptions.map((mins) => (
                    <option key={mins} value={String(mins)}>
                      {formatDuration(mins)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[var(--tf-text-muted)]">Players</label>
                <input
                  type="number"
                  min={1}
                  max={maxPlayers}
                  value={players}
                  onChange={(e) => setPlayers(Number(e.target.value))}
                  className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)]"
                  disabled={selectedCount === 0}
                />
                {selectedBays.length > 0 ? (
                  <p className="mt-1 text-xs text-[var(--tf-text-muted)]">Max {maxPlayers} for selected bays.</p>
                ) : null}
              </div>
            </div>

            <form
              action={formAction}
              className="flex items-center justify-between gap-3 rounded-md border border-[var(--tf-border)] bg-[var(--tf-bg)] p-3"
            >
              <input type="hidden" name="businessId" value={businessId} />
              <input type="hidden" name="locationId" value={selectedLocationId} />
              <input
                type="hidden"
                name="selections"
                value={JSON.stringify(selectedItems.map((s) => ({ bayId: s.bayId, startTime: s.startTime })))}
              />
              <input type="hidden" name="durationMinutes" value={String(durationMinutes)} />
              <input type="hidden" name="players" value={String(players)} />

              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--tf-text-primary)]">
                  {selectedCount > 0 ? `${selectedCount} start${selectedCount === 1 ? "" : "s"}` : "—"} •{" "}
                  {formatDuration(durationMinutes)}
                </p>
                <p className="truncate text-xs text-[var(--tf-text-muted)]">{selectedBays.length} bay(s)</p>
              </div>
              <SubmitButton label="Book" disabled={isBookDisabled} />
            </form>

            {state.error ? <p className="text-sm text-[var(--tf-error)]">{state.error}</p> : null}
            {state.success ? <p className="text-sm text-[var(--tf-success)]">{state.success}</p> : null}
          </div>
        </section>

        <section className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-[var(--tf-text-primary)]">Details</h3>
          {selectedReservation ? (
            <div className="mt-3 space-y-1 text-sm">
              <p className="font-medium text-[var(--tf-text-primary)]">
                {selectedReservation.customer_profile?.full_name?.trim()
                  ? selectedReservation.customer_profile.full_name
                  : "Reservation"}
              </p>
              <p className="text-[var(--tf-text-muted)]">
                {fmtTime(selectedReservation.start_time)}–{fmtTime(selectedReservation.end_time)}
              </p>
              <p className="text-[var(--tf-text-muted)]">{selectedReservation.status}</p>
              <button
                type="button"
                onClick={() => setSelectedReservationId(null)}
                className="mt-2 rounded-md border border-[var(--tf-border)] bg-[var(--tf-bg)] px-3 py-2 text-xs font-medium text-[var(--tf-text-primary)]"
              >
                Clear selection
              </button>
            </div>
          ) : (
            <p className="mt-2 text-sm text-[var(--tf-text-muted)]">Click a reservation block to see details.</p>
          )}
        </section>
      </aside>
    </section>
  );
}
