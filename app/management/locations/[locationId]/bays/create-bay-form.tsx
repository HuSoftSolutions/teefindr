"use client";

import { useActionState, useEffect } from "react";
import { useFormStatus } from "react-dom";
import { createBayAction, type BayFormState } from "@/app/actions/management-bays";

const initialState: BayFormState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center justify-center rounded-md bg-[var(--tf-accent)] px-4 py-2 text-sm font-medium text-[var(--tf-accent-contrast)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? "Saving..." : "Add bay"}
    </button>
  );
}

export function CreateBayForm({ businessId, locationId }: { businessId: string; locationId: string }) {
  const [state, formAction] = useActionState(createBayAction, initialState);

  useEffect(() => {
    if (!state.success) return;
    const form = document.getElementById("create-bay-form") as HTMLFormElement | null;
    form?.reset();
  }, [state.success]);

  return (
    <form
      id="create-bay-form"
      action={formAction}
      className="space-y-4 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6 shadow-sm"
    >
      <input type="hidden" name="businessId" value={businessId} />
      <input type="hidden" name="locationId" value={locationId} />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-1 md:col-span-1">
          <label className="block text-sm font-medium text-[var(--tf-text-primary)]" htmlFor="name">
            Bay name
          </label>
          <input
            id="name"
            name="name"
            required
            className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
            placeholder="Bay 1"
          />
        </div>
        <div className="space-y-1 md:col-span-1">
          <label className="block text-sm font-medium text-[var(--tf-text-primary)]" htmlFor="playerLimit">
            Player limit
          </label>
          <input
            id="playerLimit"
            name="playerLimit"
            type="number"
            min={1}
            max={24}
            defaultValue={4}
            required
            className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
          />
        </div>
        <div className="space-y-1 md:col-span-1">
          <label
            className="block text-sm font-medium text-[var(--tf-text-primary)]"
            htmlFor="slotIntervalMinutes"
          >
            Slot interval (minutes)
          </label>
          <select
            id="slotIntervalMinutes"
            name="slotIntervalMinutes"
            defaultValue="15"
            className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
          >
            <option value="5">5</option>
            <option value="10">10</option>
            <option value="15">15</option>
            <option value="20">20</option>
            <option value="30">30</option>
            <option value="60">60</option>
          </select>
        </div>
      </div>
      <div className="space-y-1">
        <label className="block text-sm font-medium text-[var(--tf-text-primary)]" htmlFor="features">
          Features (optional)
        </label>
        <textarea
          id="features"
          name="features"
          rows={2}
          className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
          placeholder="Trackman, Left-handed, Auto-tee"
        />
        <p className="text-xs text-[var(--tf-text-muted)]">Comma or newline separated.</p>
      </div>
      {state.error ? <p className="text-sm text-[var(--tf-error)]">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-[var(--tf-success)]">{state.success}</p> : null}
      <SubmitButton />
    </form>
  );
}
