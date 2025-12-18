"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function InvitePasswordForm() {
  const searchParams = useSearchParams();
  const show = searchParams.get("invite") === "1";
  const next = searchParams.get("next") || "/management/dashboard";
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!show) return;
    const supabase = createClient();
    let cancelled = false;
    (async () => {
      const { data } = await supabase.from("profiles").select("full_name").single();
      if (cancelled) return;
      if (data?.full_name) setFullName(data.full_name);
    })();
    return () => {
      cancelled = true;
    };
  }, [show]);

  if (!show) return null;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);

    if (!fullName.trim()) {
      setError("Name is required.");
      return;
    }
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
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setError(updateError.message);
      setPending(false);
      return;
    }

    const { error: profileError } = await supabase
      .from("profiles")
      .update({ full_name: fullName.trim() })
      .eq("id", (await supabase.auth.getUser()).data.user?.id ?? "");

    if (profileError) {
      setError(profileError.message);
      setPending(false);
      return;
    }

    setMessage("Password and name saved. Redirecting...");
    setFullName("");
    setPassword("");
    setConfirm("");
    setTimeout(() => {
      window.location.href = next;
    }, 800);
    setPending(false);
  };

  return (
    <section className="rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] p-4 shadow-sm">
      <h2 className="text-sm font-semibold text-[var(--tf-text-primary)]">Finish setting your account</h2>
      <p className="mt-1 text-xs text-[var(--tf-text-muted)]">
        You joined via an invite link. Set a password and your name to complete your account setup.
      </p>
      <form className="mt-3 space-y-3" onSubmit={onSubmit}>
        <div className="space-y-1">
          <label className="text-xs font-medium text-[var(--tf-text-primary)]" htmlFor="fullName">
            Full name
          </label>
          <input
            id="fullName"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
            placeholder="Your name"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-[var(--tf-text-primary)]" htmlFor="password">
            New password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
            placeholder="********"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-[var(--tf-text-primary)]" htmlFor="confirmPassword">
            Confirm password
          </label>
          <input
            id="confirmPassword"
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full rounded-md border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm text-[var(--tf-text-primary)] focus:border-[var(--tf-accent)] focus:outline-none"
            placeholder="********"
          />
        </div>
        {error ? <p className="text-xs text-[var(--tf-error)]">{error}</p> : null}
        {message ? <p className="text-xs text-[var(--tf-success)]">{message}</p> : null}
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center justify-center rounded-md bg-[var(--tf-accent)] px-3 py-2 text-sm font-medium text-[var(--tf-accent-contrast)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pending ? "Saving..." : "Set password"}
        </button>
        <button
          type="button"
          onClick={() => {
            window.location.href = next;
          }}
          className="inline-flex items-center justify-center rounded-md border border-[var(--tf-border)] px-3 py-2 text-sm font-medium text-[var(--tf-text-primary)] hover:bg-[var(--tf-surface)]/70"
        >
          Skip for now
        </button>
      </form>
    </section>
  );
}
