import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { signOutAction } from "@/app/actions/auth";

export default async function SiteHeader() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let fullName: string | null = null;
  let primaryRole: string | null = null;

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, primary_role")
      .eq("id", user.id)
      .maybeSingle();

    fullName = profile?.full_name ?? null;
    primaryRole = profile?.primary_role ?? null;
  }

  return (
    <header className="border-b border-[var(--tf-border)] bg-[color:var(--tf-surface)]/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          <Link href="/" className="text-lg font-semibold text-[var(--tf-text-primary)]">
            TeeFindr
          </Link>
          <span className="rounded-full bg-[var(--tf-badge)] px-2 py-0.5 text-xs font-medium text-[var(--tf-badge-text)]">
            Preview
          </span>
        </div>
        {user ? (
          <div className="flex items-center gap-3">
            <div className="text-sm text-[var(--tf-text-muted)]">
              <p className="font-medium text-[var(--tf-text-primary)]">{fullName || user.email}</p>
              {primaryRole ? <p className="text-[var(--tf-text-muted)]">{primaryRole}</p> : null}
            </div>
            <form action={signOutAction}>
              <button
                type="submit"
                className="rounded-md border border-[var(--tf-border)] px-3 py-1.5 text-sm font-medium text-[var(--tf-text-primary)] hover:bg-[var(--tf-surface)]"
              >
                Sign out
              </button>
            </form>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <Link
              href="/auth/sign-in"
              className="rounded-md border border-[var(--tf-border)] px-3 py-1.5 text-sm font-medium text-[var(--tf-text-primary)] hover:bg-[var(--tf-surface)]"
            >
              Sign in
            </Link>
            <Link
              href="/auth/sign-up"
              className="rounded-md bg-[var(--tf-accent)] px-3 py-1.5 text-sm font-medium text-[var(--tf-accent-contrast)] hover:opacity-90"
            >
              Sign up
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
