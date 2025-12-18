"use client";

import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { createBusinessAction, type CreateBusinessState } from "@/app/actions/admin-business";
import { slugify } from "@/lib/utils/slugify";

const initialState: CreateBusinessState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center justify-center rounded-md bg-[var(--tf-accent)] px-4 py-2 text-sm font-medium text-[var(--tf-accent-contrast)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? "Creating..." : "Create business"}
    </button>
  );
}

export function CreateBusinessForm() {
  const [state, formAction] = useActionState(createBusinessAction, initialState);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [ownerEmails, setOwnerEmails] = useState("");
  const [localSuccess, setLocalSuccess] = useState("");
  const [hasSubmitted, setHasSubmitted] = useState(false);

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugEdited) {
      setSlug(slugify(value));
    }
  };

  useEffect(() => {
    if (!state.success) return;
    const success = state.success;
    // Reset form after a success message shows up.
    setTimeout(() => {
      setName("");
      setSlug("");
      setSlugEdited(false);
      setOwnerEmails("");
      setLocalSuccess(success);
      setHasSubmitted(false);
    }, 0);
  }, [state.success]);

  return (
    <form
      action={async (formData) => {
        setHasSubmitted(true);
        await formAction(formData);
      }}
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
          value={name}
          onChange={(e) => handleNameChange(e.target.value)}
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
          value={slug}
          onChange={(e) => {
            setSlug(e.target.value);
            setSlugEdited(true);
          }}
          className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
          placeholder="example-golf-sim"
        />
        <p className="text-xs text-[var(--tf-text-muted)]">
          If blank, it will be generated from the name. Preview: <code className="text-[var(--tf-text-primary)]">/{slug || slugify(name) || "your-slug"}</code>
        </p>
      </div>
      <div className="space-y-1">
        <label className="block text-sm font-medium text-[var(--tf-text-primary)]" htmlFor="ownerEmails">
          Owner emails (optional)
        </label>
        <textarea
          id="ownerEmails"
          name="ownerEmails"
          value={ownerEmails}
          onChange={(e) => setOwnerEmails(e.target.value)}
          className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
          placeholder="owner@example.com, manager@example.com"
          rows={2}
        />
        <p className="text-xs text-[var(--tf-text-muted)]">
          Optional. Comma or newline separated. Existing users are added immediately; others receive an invite and are linked on sign-up.
        </p>
      </div>
      <div className="flex items-center gap-3 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2">
        <input
          id="isActive"
          name="isActive"
          type="checkbox"
          defaultChecked
          className="h-4 w-4 rounded border-[var(--tf-border)] text-[var(--tf-accent)] focus:ring-[var(--tf-accent)]"
        />
        <div className="space-y-0.5">
          <label htmlFor="isActive" className="text-sm font-medium text-[var(--tf-text-primary)]">
            Active
          </label>
          <p className="text-xs text-[var(--tf-text-muted)]">Control whether this business is enabled immediately.</p>
        </div>
      </div>
      {hasSubmitted && state.error ? <p className="text-sm text-[var(--tf-error)]">{state.error}</p> : null}
      {(state.success || localSuccess) ? (
        <p className="text-sm text-[var(--tf-success)]">{state.success || localSuccess}</p>
      ) : null}
      <SubmitButton />
    </form>
  );
}
