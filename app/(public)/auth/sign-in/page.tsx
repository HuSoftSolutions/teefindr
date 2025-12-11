"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInAction, type AuthState } from "@/app/actions/auth";

const initialState: AuthState = {};

export default function SignInPage() {
  const [state, formAction] = useActionState(signInAction, initialState);

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-10">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-semibold text-[var(--tf-text-primary)]">Sign in</h1>
        <p className="text-sm text-[var(--tf-text-muted)]">Access your TeeFindr account.</p>
      </div>
      <form
        action={formAction}
        className="space-y-4 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6 shadow-sm"
      >
        <div className="space-y-1">
          <label className="block text-sm font-medium text-[var(--tf-text-primary)]" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] shadow-inner focus:border-[var(--tf-accent)] focus:outline-none"
            placeholder="you@example.com"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-sm font-medium text-[var(--tf-text-primary)]" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] shadow-inner focus:border-[var(--tf-accent)] focus:outline-none"
            placeholder="********"
          />
        </div>
        {state.error ? <p className="text-sm text-[var(--tf-error)]">{state.error}</p> : null}
        <button
          type="submit"
          className="w-full rounded-md bg-[var(--tf-accent)] px-4 py-2 text-sm font-medium text-[var(--tf-accent-contrast)] transition hover:opacity-90"
        >
          Sign in
        </button>
      </form>
      <p className="text-center text-sm text-[var(--tf-text-muted)]">
        No account?{" "}
        <Link href="/auth/sign-up" className="font-medium text-[var(--tf-text-primary)] underline">
          Sign up
        </Link>
      </p>
    </div>
  );
}
