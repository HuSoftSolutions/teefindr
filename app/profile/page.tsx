import Link from "next/link";
import { redirect } from "next/navigation";
import { getUserContext, nextRouteForContext } from "@/lib/auth/get-user-context";
import { signOutAction } from "@/app/actions/auth";
import { InvitePasswordForm } from "@/app/profile/invite-password-form";

export default async function ProfilePage() {
  const ctx = await getUserContext();

  if (!ctx) {
    redirect("/auth/sign-in");
  }

  const dashboardHref = nextRouteForContext(ctx);
  const hasDashboard = dashboardHref !== "/" && dashboardHref !== "/profile";

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
      <section className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6 shadow-sm">
        <h1 className="text-2xl font-semibold text-[var(--tf-text-primary)]">Your profile</h1>
        <p className="text-sm text-[var(--tf-text-muted)]">Account details and quick links.</p>
      </section>

      <InvitePasswordForm />

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-[var(--tf-text-primary)]">Account</h2>
          <dl className="mt-3 space-y-2 text-sm text-[var(--tf-text-muted)]">
            <div>
              <dt className="font-medium text-[var(--tf-text-primary)]">Name</dt>
              <dd>{ctx.fullName || "Not set"}</dd>
            </div>
            <div>
              <dt className="font-medium text-[var(--tf-text-primary)]">Email</dt>
              <dd>{ctx.email || "Unknown"}</dd>
            </div>
            <div>
              <dt className="font-medium text-[var(--tf-text-primary)]">Role</dt>
              <dd>{ctx.primaryRole || "Public"}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-[var(--tf-text-primary)]">Shortcuts</h2>
          <div className="mt-3 flex flex-col gap-2 text-sm">
            {hasDashboard ? (
              <Link
                href={dashboardHref}
                className="inline-flex items-center justify-center rounded-md bg-[var(--tf-accent)] px-3 py-2 font-medium text-[var(--tf-accent-contrast)] hover:opacity-90"
              >
                Go to dashboard
              </Link>
            ) : (
              <p className="text-[var(--tf-text-muted)]">No dashboard access yet.</p>
            )}
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-md border border-[var(--tf-border)] px-3 py-2 font-medium text-[var(--tf-text-primary)] hover:bg-[var(--tf-surface)]/70"
            >
              Back to home
            </Link>
            <form action={signOutAction}>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center rounded-md border border-[var(--tf-border)] px-3 py-2 font-medium text-[var(--tf-text-primary)] hover:bg-[var(--tf-surface)]/70"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
