import { redirect } from "next/navigation";
import { getUserContext } from "@/lib/auth/get-user-context";

export default async function ManagementDashboardPage() {
  const ctx = await getUserContext();

  if (!ctx) {
    redirect("/auth/sign-in");
  }

  const isBusinessUser = ctx.businessMemberships.length > 0 || ctx.primaryRole === "SUPERADMIN";
  if (!isBusinessUser) {
    redirect("/");
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4 px-4 py-10">
      <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6 shadow-sm">
        <h1 className="text-2xl font-semibold text-[var(--tf-text-primary)]">Management dashboard</h1>
        <p className="text-sm text-[var(--tf-text-muted)]">
          Placeholder: show upcoming reservations, bays, and quick actions for your businesses.
        </p>
      </div>
    </div>
  );
}
