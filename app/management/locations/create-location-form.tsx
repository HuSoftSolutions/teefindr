"use client";

import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { createLocationAction, type LocationFormState } from "@/app/actions/management-locations";
import { LocationHoursEditor, type HoursOfOperation } from "@/app/management/locations/location-hours-editor";

const initialState: LocationFormState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center justify-center rounded-md bg-[var(--tf-accent)] px-4 py-2 text-sm font-medium text-[var(--tf-accent-contrast)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? "Saving..." : "Add location"}
    </button>
  );
}

export function CreateLocationForm({ businessId }: { businessId: string }) {
  const [state, formAction] = useActionState(createLocationAction, initialState);
  const [hours, setHours] = useState<HoursOfOperation | null>(null);

  useEffect(() => {
    if (!state.success) return;
    const form = document.getElementById("create-location-form") as HTMLFormElement | null;
    form?.reset();
    setTimeout(() => setHours(null), 0);
  }, [state.success]);

  return (
    <form
      id="create-location-form"
      action={formAction}
      className="space-y-4 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6 shadow-sm"
    >
      <input type="hidden" name="businessId" value={businessId} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1">
          <label className="block text-sm font-medium text-[var(--tf-text-primary)]" htmlFor="name">
            Location name
          </label>
          <input
            id="name"
            name="name"
            required
            className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
            placeholder="Main Street"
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
            className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
            placeholder="America/New_York"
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
          className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
          placeholder="123 Main St, City, ST"
        />
      </div>
      <LocationHoursEditor name="hoursOfOperation" value={hours} onChange={setHours} />
      {state.error ? <p className="text-sm text-[var(--tf-error)]">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-[var(--tf-success)]">{state.success}</p> : null}
      <SubmitButton />
    </form>
  );
}
