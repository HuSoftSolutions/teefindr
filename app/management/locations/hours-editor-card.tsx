"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { updateLocationHoursAction, type LocationFormState } from "@/app/actions/management-locations";
import { LocationHoursEditor, type HoursOfOperation } from "@/app/management/locations/location-hours-editor";

type LocationRow = {
  id: string;
  name: string;
  hours_of_operation: unknown;
};

const initialState: LocationFormState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center justify-center rounded-md bg-[var(--tf-accent)] px-4 py-2 text-sm font-medium text-[var(--tf-accent-contrast)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? "Saving..." : "Save hours"}
    </button>
  );
}

export function HoursEditorCard({
  businessId,
  locations,
  selectedLocationId,
}: {
  businessId: string;
  locations: LocationRow[];
  selectedLocationId: string | null;
}) {
  const router = useRouter();
  const [state, formAction] = useActionState(updateLocationHoursAction, initialState);
  const [locationId, setLocationId] = useState<string>(() => selectedLocationId ?? locations[0]?.id ?? "");

  const selectedLocation = useMemo(
    () => locations.find((loc) => loc.id === locationId) ?? null,
    [locations, locationId]
  );

  const [hours, setHours] = useState<HoursOfOperation | null>(() => {
    return (selectedLocation?.hours_of_operation as HoursOfOperation) ?? null;
  });

  useEffect(() => {
    setTimeout(() => setHours((selectedLocation?.hours_of_operation as HoursOfOperation) ?? null), 0);
  }, [selectedLocation]);

  useEffect(() => {
    if (!state.success) return;
    router.refresh();
  }, [router, state.success]);

  if (locations.length === 0) return null;

  return (
    <section className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-[var(--tf-text-primary)]">Hours of operation</h2>
      <p className="mt-1 text-sm text-[var(--tf-text-muted)]">
        Update hours here to immediately affect reservation availability.
      </p>

      <form action={formAction} className="mt-4 space-y-4">
        <input type="hidden" name="businessId" value={businessId} />
        <input type="hidden" name="locationId" value={locationId} />

        <div className="space-y-1">
          <label className="block text-xs font-medium text-[var(--tf-text-muted)]">Location</label>
          <select
            value={locationId}
            onChange={(e) => setLocationId(e.target.value)}
            className="mt-1 w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)]"
          >
            {locations.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name}
              </option>
            ))}
          </select>
        </div>

        <LocationHoursEditor name="hoursOfOperation" value={hours} onChange={setHours} />

        {state.error ? <p className="text-sm text-[var(--tf-error)]">{state.error}</p> : null}
        {state.success ? <p className="text-sm text-[var(--tf-success)]">{state.success}</p> : null}
        <SubmitButton />
      </form>
    </section>
  );
}

