"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { updateLocationGeneralAction, type LocationFormState } from "@/app/actions/management-locations";

const initialState: LocationFormState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center justify-center rounded-md bg-[var(--tf-accent)] px-4 py-2 text-sm font-medium text-[var(--tf-accent-contrast)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? "Saving..." : "Save changes"}
    </button>
  );
}

export function GeneralForm({
  businessId,
  locationId,
  initial,
}: {
  businessId: string;
  locationId: string;
  initial: { name: string; timezone: string; address: string };
}) {
  const router = useRouter();
  const [state, formAction] = useActionState(updateLocationGeneralAction, initialState);
  const [name, setName] = useState(initial.name);
  const [timezone, setTimezone] = useState(initial.timezone);
  const [address, setAddress] = useState(initial.address);

  const tzOptions = useMemo(
    () => [
      "America/New_York",
      "America/Chicago",
      "America/Denver",
      "America/Los_Angeles",
      "America/Phoenix",
      "America/Toronto",
      "Europe/London",
    ],
    []
  );

  useEffect(() => {
    if (!state.success) return;
    router.refresh();
  }, [router, state.success]);

  return (
    <form action={formAction} className="space-y-4 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6 shadow-sm">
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
            value={name}
            onChange={(e) => setName(e.target.value)}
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
            list="tz-list-edit"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
          />
          <datalist id="tz-list-edit">
            {tzOptions.map((tz) => (
              <option key={tz} value={tz} />
            ))}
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
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
          placeholder="123 Main St, City, ST"
        />
      </div>

      {state.error ? <p className="text-sm text-[var(--tf-error)]">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-[var(--tf-success)]">{state.success}</p> : null}
      <SubmitButton />
    </form>
  );
}

