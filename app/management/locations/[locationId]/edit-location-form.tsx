"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { deleteLocationAction, updateLocationAction, type LocationFormState } from "@/app/actions/management-locations";
import { LocationHoursEditor, type HoursOfOperation } from "@/app/management/locations/location-hours-editor";

const initialState: LocationFormState = {};

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center justify-center rounded-md bg-[var(--tf-accent)] px-4 py-2 text-sm font-medium text-[var(--tf-accent-contrast)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? "Saving..." : label}
    </button>
  );
}

export function EditLocationForm({
  businessId,
  locationId,
  initial,
}: {
  businessId: string;
  locationId: string;
  initial: { name: string; timezone: string; address: string; hoursOfOperation: HoursOfOperation | null };
}) {
  const [state, formAction] = useActionState(updateLocationAction, initialState);
  const [hours, setHours] = useState<HoursOfOperation | null>(initial.hoursOfOperation);

  return (
    <div className="space-y-4 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6 shadow-sm">
      <form action={formAction} className="space-y-4">
        <input type="hidden" name="businessId" value={businessId} />
        <input type="hidden" name="locationId" value={locationId} />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1">
            <label className="block text-sm font-medium text-[var(--tf-text-primary)]" htmlFor="name">
              Location name
            </label>
            <input
              id="name"
              name="name"
              required
              defaultValue={initial.name}
              className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-sm font-medium text-[var(--tf-text-primary)]" htmlFor="timezone">
              Timezone
            </label>
            <input
              id="timezone"
              name="timezone"
              required
              list="tz-list"
              defaultValue={initial.timezone}
              className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
            />
            <datalist id="tz-list">
              <option value="America/New_York" />
              <option value="America/Chicago" />
              <option value="America/Denver" />
              <option value="America/Los_Angeles" />
              <option value="America/Phoenix" />
              <option value="America/Toronto" />
              <option value="Europe/London" />
            </datalist>
          </div>
        </div>
        <div className="space-y-1">
          <label className="block text-sm font-medium text-[var(--tf-text-primary)]" htmlFor="address">
            Address (optional)
          </label>
          <input
            id="address"
            name="address"
            defaultValue={initial.address}
            className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
          />
        </div>
        <LocationHoursEditor name="hoursOfOperation" value={hours} onChange={setHours} />
        {state.error ? <p className="text-sm text-[var(--tf-error)]">{state.error}</p> : null}
        {state.success ? <p className="text-sm text-[var(--tf-success)]">{state.success}</p> : null}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SubmitButton label="Save changes" />
        </div>
      </form>
      <form action={deleteLocationAction}>
        <input type="hidden" name="businessId" value={businessId} />
        <input type="hidden" name="locationId" value={locationId} />
        <button
          type="submit"
          className="inline-flex items-center justify-center rounded-md border border-[var(--tf-border)] px-4 py-2 text-sm font-medium text-[var(--tf-text-primary)] hover:bg-[var(--tf-surface)]/70"
        >
          Delete location
        </button>
      </form>
    </div>
  );
}
