import Link from "next/link";
import { getUserContext, nextRouteForContext } from "@/lib/auth/get-user-context";
import { InviteAuthHandler } from "@/app/public/invite-auth-handler";

export default async function Home() {
  const ctx = await getUserContext();
  const authedDestination = ctx ? nextRouteForContext(ctx) : null;
  const ctaLabel = authedDestination === "/management/dashboard" ? "Go to your dashboard" : "View your profile";

  return (
    <div className="min-h-screen bg-[var(--tf-bg)]">
      <InviteAuthHandler />
      <main className="mx-auto flex max-w-4xl flex-col gap-10 px-4 py-12">
        <section className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-8 shadow-sm">
          <div className="flex flex-col gap-3">
            <h1 className="text-3xl font-semibold text-[var(--tf-text-primary)]">
              Welcome to TeeFindr
            </h1>
            <p className="text-sm text-[var(--tf-text-muted)]">
              Multi-tenant golf simulator reservation & management. Sign in or create an account to get started.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              {ctx && authedDestination ? (
                <Link
                  href={authedDestination}
                  className="inline-flex items-center justify-center rounded-md bg-[var(--tf-accent)] px-4 py-2 text-sm font-medium text-[var(--tf-accent-contrast)] hover:opacity-90"
                >
                  {ctaLabel}
                </Link>
              ) : (
                <>
                  <Link
                    href="/auth/sign-in"
                    className="inline-flex items-center justify-center rounded-md border border-[var(--tf-border)] px-4 py-2 text-sm font-medium text-[var(--tf-text-primary)] hover:bg-[var(--tf-surface)]/70"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/auth/sign-up"
                    className="inline-flex items-center justify-center rounded-md bg-[var(--tf-accent)] px-4 py-2 text-sm font-medium text-[var(--tf-accent-contrast)] hover:opacity-90"
                  >
                    Create account
                  </Link>
                </>
              )}
            </div>
            {ctx ? (
              <p className="text-xs text-[var(--tf-text-muted)]">
                Signed in as {ctx.fullName || ctx.email}.{" "}
                {authedDestination === "/management/dashboard" ? "Head to your dashboard." : "Manage your profile anytime."}
              </p>
            ) : null}
          </div>
        </section>

        <section className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-8 shadow-sm">
          <div className="flex flex-col gap-3">
            <h2 className="text-xl font-semibold text-[var(--tf-text-primary)]">What you can do</h2>
            <ul className="space-y-2 text-sm text-[var(--tf-text-muted)]">
              <li>• Browse participating businesses and locations</li>
              <li>• View availability for simulator bays</li>
              <li>• Create and manage your reservations</li>
              <li>• Business users manage locations, bays, and operations</li>
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}
