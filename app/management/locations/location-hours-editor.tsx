"use client";

import { useMemo } from "react";
import { flushSync } from "react-dom";

export type DayHours = { day: number; closed: boolean; open: string; close: string };
export type HoursOfOperation = { weekly: DayHours[] };

const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function ensureDefault(value: HoursOfOperation | null | undefined): HoursOfOperation {
  if (value?.weekly?.length === 7) return value;
  return {
    weekly: [
      { day: 0, closed: true, open: "09:00", close: "17:00" },
      { day: 1, closed: false, open: "09:00", close: "17:00" },
      { day: 2, closed: false, open: "09:00", close: "17:00" },
      { day: 3, closed: false, open: "09:00", close: "17:00" },
      { day: 4, closed: false, open: "09:00", close: "17:00" },
      { day: 5, closed: false, open: "09:00", close: "17:00" },
      { day: 6, closed: true, open: "09:00", close: "17:00" },
    ],
  };
}

export function LocationHoursEditor({
  name,
  value,
  onChange,
}: {
  name: string;
  value: HoursOfOperation | null | undefined;
  onChange: (next: HoursOfOperation) => void;
}) {
  const hours = useMemo(() => ensureDefault(value), [value]);

  return (
    <div className="space-y-3 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg)] p-4">
      <div className="space-y-1">
        <p className="text-sm font-semibold text-[var(--tf-text-primary)]">Hours of operation</p>
        <p className="text-xs text-[var(--tf-text-muted)]">Used for availability and booking rules.</p>
      </div>

      <input type="hidden" name={name} value={JSON.stringify(hours)} />

      <div className="grid gap-2">
        {hours.weekly.map((row) => (
          <div
            key={row.day}
            className="grid grid-cols-12 items-center gap-2 rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2"
          >
            <div className="col-span-2 text-sm font-medium text-[var(--tf-text-primary)]">{dayLabels[row.day]}</div>
            <div className="col-span-3 flex items-center gap-2">
              <input
                id={`closed-${row.day}`}
                type="checkbox"
                checked={row.closed}
                onChange={(e) => {
                  const next = {
                    weekly: hours.weekly.map((d) => (d.day === row.day ? { ...d, closed: e.target.checked } : d)),
                  };
                  flushSync(() => onChange(next));
                }}
                className="h-4 w-4 rounded border-[var(--tf-border)] text-[var(--tf-accent)] focus:ring-[var(--tf-accent)]"
              />
              <label htmlFor={`closed-${row.day}`} className="text-xs text-[var(--tf-text-muted)]">
                Closed
              </label>
            </div>
            <div className="col-span-3">
              <input
                type="time"
                value={row.open}
                disabled={row.closed}
                onChange={(e) => {
                  const next = {
                    weekly: hours.weekly.map((d) => (d.day === row.day ? { ...d, open: e.target.value } : d)),
                  };
                  flushSync(() => onChange(next));
                }}
                className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-2 py-1 text-sm text-[var(--tf-text-primary)] disabled:opacity-60"
              />
            </div>
            <div className="col-span-1 text-center text-xs text-[var(--tf-text-muted)]">to</div>
            <div className="col-span-3">
              <input
                type="time"
                value={row.close}
                disabled={row.closed}
                onChange={(e) => {
                  const next = {
                    weekly: hours.weekly.map((d) => (d.day === row.day ? { ...d, close: e.target.value } : d)),
                  };
                  flushSync(() => onChange(next));
                }}
                className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-2 py-1 text-sm text-[var(--tf-text-primary)] disabled:opacity-60"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
