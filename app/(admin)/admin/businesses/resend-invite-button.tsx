"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { resendInviteAction, type ResendInviteState } from "@/app/actions/admin-business";

const initialState: ResendInviteState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-md border border-[var(--tf-border)] px-2 py-1 text-xs font-medium text-[var(--tf-text-primary)] hover:bg-[var(--tf-surface)]/70 disabled:opacity-50"
    >
      {pending ? "Sending..." : "Resend invite"}
    </button>
  );
}

export function ResendInviteButton({ userId }: { userId: string }) {
  const [state, formAction] = useActionState(resendInviteAction, initialState);

  return (
    <form action={formAction} className="flex flex-col items-start gap-1">
      <input type="hidden" name="userId" value={userId} />
      <SubmitButton />
      {state.error ? <p className="text-xs text-[var(--tf-error)]">{state.error}</p> : null}
      {state.success ? <p className="text-xs text-[var(--tf-text-muted)]">{state.success}</p> : null}
    </form>
  );
}

