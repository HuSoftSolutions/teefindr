"use client";

import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { updateLocationHoursAction, type LocationFormState } from "@/app/actions/management-locations";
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
      {pending ? "Saving..." : "Save hours"}
    </button>
  );
}

export function HoursForm({
  businessId,
  locationId,
  initialHours,
}: {
  businessId: string;
  locationId: string;
  initialHours: HoursOfOperation | null;
}) {
  const router = useRouter();
  const [state, formAction] = useActionState(updateLocationHoursAction, initialState);
  const [hours, setHours] = useState<HoursOfOperation | null>(initialHours);

  useEffect(() => {
    if (!state.success) return;
    router.refresh();
  }, [router, state.success]);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="businessId" value={businessId} />
      <input type="hidden" name="locationId" value={locationId} />

      <LocationHoursEditor name="hoursOfOperation" value={hours} onChange={setHours} />

      {state.error ? <p className="text-sm text-[var(--tf-error)]">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-[var(--tf-success)]">{state.success}</p> : null}
      <SubmitButton />
    </form>
  );
}
