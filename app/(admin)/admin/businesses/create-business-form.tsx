"use client";

import { useActionState } from "react";
import { createBusinessAction, type CreateBusinessState } from "@/app/actions/admin-business";

const initialState: CreateBusinessState = {};

export function CreateBusinessForm() {
  const [state, formAction] = useActionState(createBusinessAction, initialState);

  return (
    <form
      action={formAction}
      className="space-y-4 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6 shadow-sm"
    >
      <div className="space-y-1">
        <label className="block text-sm font-medium text-[var(--tf-text-primary)]" htmlFor="name">
          Business name
        </label>
        <input
          id="name"
          name="name"
          required
          className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
          placeholder="Example Golf Sim Co."
        />
      </div>
      <div className="space-y-1">
        <label className="block text-sm font-medium text-[var(--tf-text-primary)]" htmlFor="slug">
          Slug (optional)
        </label>
        <input
          id="slug"
          name="slug"
          className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
          placeholder="example-golf-sim"
        />
        <p className="text-xs text-[var(--tf-text-muted)]">If blank, it will be generated from the name.</p>
      </div>
      <div className="space-y-1">
        <label className="block text-sm font-medium text-[var(--tf-text-primary)]" htmlFor="ownerEmail">
          Owner email
        </label>
        <input
          id="ownerEmail"
          name="ownerEmail"
          type="email"
          required
          className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
          placeholder="owner@example.com"
        />
        <p className="text-xs text-[var(--tf-text-muted)]">
          Must match an existing Supabase Auth user; profile will be updated to OWNER.
        </p>
      </div>
      {state.error ? <p className="text-sm text-[var(--tf-error)]">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-[var(--tf-success)]">{state.success}</p> : null}
      <button
        type="submit"
        className="inline-flex items-center justify-center rounded-md bg-[var(--tf-accent)] px-4 py-2 text-sm font-medium text-[var(--tf-accent-contrast)] hover:opacity-90"
      >
        Create business
      </button>
    </form>
  );
}
