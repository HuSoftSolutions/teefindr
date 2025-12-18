"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const searchParams = useSearchParams();
  const show = searchParams.get("recovery") === "1";
  const next = searchParams.get("next") || "/profile";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);

    if (!password || password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setPending(true);
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      setPending(false);
      setError("Your reset link is invalid or expired. Please request a new one.");
      return;
    }

    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setError(updateError.message);
      setPending(false);
      return;
    }

    setMessage("Password reset. Redirecting...");
    setPassword("");
    setConfirm("");
    setTimeout(() => {
      window.location.href = next;
    }, 800);
    setPending(false);
  };

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-10">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-semibold text-[var(--tf-text-primary)]">Reset password</h1>
        <p className="text-sm text-[var(--tf-text-muted)]">
          {show ? "Choose a new password for your account." : "Use the link from your email to reset your password."}
        </p>
      </div>

      <form
        onSubmit={onSubmit}
        className="space-y-4 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6 shadow-sm"
      >
        <div className="space-y-1">
          <label className="block text-sm font-medium text-[var(--tf-text-primary)]" htmlFor="password">
            New password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] shadow-inner focus:border-[var(--tf-accent)] focus:outline-none"
            placeholder="********"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-sm font-medium text-[var(--tf-text-primary)]" htmlFor="confirmPassword">
            Confirm password
          </label>
          <input
            id="confirmPassword"
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] shadow-inner focus:border-[var(--tf-accent)] focus:outline-none"
            placeholder="********"
          />
        </div>
        {error ? <p className="text-sm text-[var(--tf-error)]">{error}</p> : null}
        {message ? <p className="text-sm text-[var(--tf-success)]">{message}</p> : null}
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-md bg-[var(--tf-accent)] px-4 py-2 text-sm font-medium text-[var(--tf-accent-contrast)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pending ? "Saving..." : "Set new password"}
        </button>
      </form>
    </div>
  );
}

