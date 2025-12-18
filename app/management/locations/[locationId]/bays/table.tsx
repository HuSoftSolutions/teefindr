"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  deleteBayAction,
  moveBayAction,
  renameBayAction,
  toggleBayActiveAction,
  type BayFormState,
} from "@/app/actions/management-bays";

type BayRow = {
  id: string;
  name: string;
  display_order: number;
  is_active: boolean;
  location_id: string;
  player_limit: number;
  slot_interval_minutes: number;
  features: string[];
};

function SmallButton({ children, disabled }: { children: React.ReactNode; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="rounded-md border border-[var(--tf-border)] px-2 py-1 text-xs font-medium text-[var(--tf-text-primary)] hover:bg-[var(--tf-surface)]/70 disabled:opacity-60"
    >
      {children}
    </button>
  );
}

const initialState: BayFormState = {};

export function BaysTable({
  businessId,
  locationId,
  bays,
}: {
  businessId: string;
  locationId: string;
  bays: BayRow[];
}) {
  const [state, renameAction] = useActionState(renameBayAction, initialState);
  const [showFeaturesFor, setShowFeaturesFor] = useState<string | null>(null);

  if (!bays.length) {
    return <p className="mt-3 text-sm text-[var(--tf-text-muted)]">No bays yet.</p>;
  }

  return (
    <div className="mt-4 space-y-3">
      {state.error ? <p className="text-sm text-[var(--tf-error)]">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-[var(--tf-success)]">{state.success}</p> : null}
      {showFeaturesFor ? (
        <div className="rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg)] p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 space-y-1">
              <p className="text-sm font-semibold text-[var(--tf-text-primary)]">Edit features</p>
              <p className="text-xs text-[var(--tf-text-muted)]">Comma or newline separated.</p>
            </div>
            <button
              type="button"
              className="rounded-md border border-[var(--tf-border)] px-2 py-1 text-xs font-medium text-[var(--tf-text-primary)] hover:bg-[var(--tf-surface)]/70"
              onClick={() => setShowFeaturesFor(null)}
            >
              Close
            </button>
          </div>
          <form action={renameAction} className="mt-3 space-y-3">
            <input type="hidden" name="businessId" value={businessId} />
            <input type="hidden" name="locationId" value={locationId} />
            <input type="hidden" name="bayId" value={showFeaturesFor} />
            <input
              type="hidden"
              name="name"
              value={bays.find((b) => b.id === showFeaturesFor)?.name ?? ""}
              readOnly
            />
            <input
              type="hidden"
              name="playerLimit"
              value={String(bays.find((b) => b.id === showFeaturesFor)?.player_limit ?? 4)}
              readOnly
            />
            <input
              type="hidden"
              name="slotIntervalMinutes"
              value={String(bays.find((b) => b.id === showFeaturesFor)?.slot_interval_minutes ?? 15)}
              readOnly
            />
            <textarea
              name="features"
              rows={3}
              defaultValue={(bays.find((b) => b.id === showFeaturesFor)?.features ?? []).join(", ")}
              className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
              placeholder="Trackman, Left-handed, Auto-tee"
            />
            <div className="flex gap-2">
              <SmallButton>Save features</SmallButton>
              <button
                type="button"
                className="rounded-md border border-[var(--tf-border)] px-3 py-1.5 text-xs font-medium text-[var(--tf-text-primary)] hover:bg-[var(--tf-surface)]/70"
                onClick={() => setShowFeaturesFor(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-lg border border-[var(--tf-border)]">
      <table className="min-w-full text-sm">
        <thead className="bg-[var(--tf-bg)] text-left text-[var(--tf-text-muted)]">
          <tr>
            <th className="px-4 py-2 font-medium">Order</th>
            <th className="px-4 py-2 font-medium">Name</th>
            <th className="px-4 py-2 font-medium">Players</th>
            <th className="px-4 py-2 font-medium">Interval</th>
            <th className="px-4 py-2 font-medium">Features</th>
            <th className="px-4 py-2 font-medium">Status</th>
            <th className="px-4 py-2 font-medium"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--tf-border)]">
          {bays.map((bay, idx) => (
            <tr key={bay.id} className="text-[var(--tf-text-primary)]">
              <td className="px-4 py-2 text-[var(--tf-text-muted)]">{bay.display_order}</td>
              <td className="px-4 py-2">
                <form action={renameAction} className="flex items-center gap-2">
                  <input type="hidden" name="businessId" value={businessId} />
                  <input type="hidden" name="locationId" value={locationId} />
                  <input type="hidden" name="bayId" value={bay.id} />
                  <input
                    name="name"
                    defaultValue={bay.name}
                    className="w-full max-w-xs rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-2 py-1 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
                  />
                  <input
                    name="playerLimit"
                    type="number"
                    min={1}
                    max={24}
                    defaultValue={bay.player_limit}
                    className="w-20 rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-2 py-1 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
                  />
                  <select
                    name="slotIntervalMinutes"
                    defaultValue={String(bay.slot_interval_minutes)}
                    className="w-20 rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-2 py-1 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
                  >
                    <option value="5">5</option>
                    <option value="10">10</option>
                    <option value="15">15</option>
                    <option value="20">20</option>
                    <option value="30">30</option>
                    <option value="60">60</option>
                  </select>
                  <input type="hidden" name="features" value={(bay.features ?? []).join(", ")} />
                  <SmallButton>Save</SmallButton>
                </form>
              </td>
              <td className="px-4 py-2 text-[var(--tf-text-muted)]">{bay.player_limit}</td>
              <td className="px-4 py-2 text-[var(--tf-text-muted)]">{bay.slot_interval_minutes}m</td>
              <td className="px-4 py-2">
                {(bay.features ?? []).length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {(bay.features ?? []).slice(0, 4).map((f) => (
                      <span
                        key={f}
                        className="rounded-full bg-[color:color-mix(in_srgb,var(--tf-border)_55%,transparent)] px-2 py-0.5 text-xs text-[var(--tf-text-primary)]"
                      >
                        {f}
                      </span>
                    ))}
                    {(bay.features ?? []).length > 4 ? (
                      <span className="text-xs text-[var(--tf-text-muted)]">+{(bay.features ?? []).length - 4}</span>
                    ) : null}
                  </div>
                ) : (
                  <span className="text-[var(--tf-text-muted)]">—</span>
                )}
                <div className="mt-1">
                  <button
                    type="button"
                    className="text-xs font-medium text-[var(--tf-text-primary)] underline"
                    onClick={() => setShowFeaturesFor(bay.id)}
                  >
                    Edit
                  </button>
                </div>
              </td>
              <td className="px-4 py-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    bay.is_active
                      ? "bg-[var(--tf-badge)] text-[var(--tf-badge-text)]"
                      : "bg-[color:color-mix(in_srgb,var(--tf-border)_60%,transparent)] text-[var(--tf-text-muted)]"
                  }`}
                >
                  {bay.is_active ? "Active" : "Inactive"}
                </span>
              </td>
              <td className="px-4 py-2">
                <div className="flex flex-wrap justify-end gap-2">
                  <form action={toggleBayActiveAction}>
                    <input type="hidden" name="businessId" value={businessId} />
                    <input type="hidden" name="locationId" value={locationId} />
                    <input type="hidden" name="bayId" value={bay.id} />
                    <input type="hidden" name="next" value={(!bay.is_active).toString()} />
                    <SmallButton>{bay.is_active ? "Disable" : "Enable"}</SmallButton>
                  </form>
                  <form action={moveBayAction}>
                    <input type="hidden" name="businessId" value={businessId} />
                    <input type="hidden" name="locationId" value={locationId} />
                    <input type="hidden" name="bayId" value={bay.id} />
                    <input type="hidden" name="direction" value="up" />
                    <SmallButton disabled={idx === 0}>Up</SmallButton>
                  </form>
                  <form action={moveBayAction}>
                    <input type="hidden" name="businessId" value={businessId} />
                    <input type="hidden" name="locationId" value={locationId} />
                    <input type="hidden" name="bayId" value={bay.id} />
                    <input type="hidden" name="direction" value="down" />
                    <SmallButton disabled={idx === bays.length - 1}>Down</SmallButton>
                  </form>
                  <form action={deleteBayAction}>
                    <input type="hidden" name="businessId" value={businessId} />
                    <input type="hidden" name="locationId" value={locationId} />
                    <input type="hidden" name="bayId" value={bay.id} />
                    <SmallButton>Delete</SmallButton>
                  </form>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}
