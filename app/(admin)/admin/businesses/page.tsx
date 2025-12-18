import { getUserContext } from "@/lib/auth/get-user-context";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { CreateBusinessForm } from "./create-business-form";
import { openBusinessInManagementAction } from "@/app/actions/admin-business";
import { ResendInviteButton } from "./resend-invite-button";

export const dynamic = "force-dynamic";

function isUserActive(user: { confirmed_at?: string; email_confirmed_at?: string; last_sign_in_at?: string } | null) {
  return Boolean(user?.confirmed_at || user?.email_confirmed_at || user?.last_sign_in_at);
}

export default async function AdminBusinessesPage() {
  const ctx = await getUserContext();

  if (!ctx) {
    redirect("/auth/sign-in");
  }

  if (ctx.primaryRole !== "SUPERADMIN") {
    redirect("/");
  }

  const supabase = await createServiceRoleClient();
  const { data: businesses } = await supabase
    .from("businesses")
    .select("id, name, slug, is_active, created_at, business_users(role, user_id)")
    .order("created_at", { ascending: false });

  const memberships = (businesses ?? []).flatMap((b) => b.business_users ?? []);
  const uniqueUserIds = Array.from(new Set(memberships.map((m) => m.user_id).filter(Boolean)));
  const authUsersById = new Map<string, { email?: string; invited_at?: string; confirmed_at?: string; email_confirmed_at?: string }>();

  const authUsers = await Promise.all(
    uniqueUserIds.map(async (id) => {
      const { data, error } = await supabase.auth.admin.getUserById(id);
      if (error || !data.user) return null;
      return { id, user: data.user };
    })
  );
  for (const row of authUsers) {
    if (!row) continue;
    authUsersById.set(row.id, row.user);
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4 px-4 py-10">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold text-[var(--tf-text-primary)]">Superadmin • Businesses</h1>
        <p className="text-sm text-[var(--tf-text-muted)]">Create a business and assign an owner.</p>
      </header>

      <CreateBusinessForm />

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[var(--tf-text-primary)]">Existing businesses</h2>
        {businesses && businesses.length > 0 ? (
          <div className="overflow-hidden rounded-lg border border-[var(--tf-border)]">
            <table className="min-w-full text-sm">
              <thead className="bg-[var(--tf-bg)] text-left text-[var(--tf-text-muted)]">
                <tr>
                  <th className="px-4 py-2 font-medium">Name</th>
                  <th className="px-4 py-2 font-medium">Slug</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium">Business users</th>
                  <th className="px-4 py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--tf-border)]">
                {businesses.map((biz) => (
                  <tr key={biz.id} className="text-[var(--tf-text-primary)]">
                    <td className="px-4 py-2">{biz.name}</td>
                    <td className="px-4 py-2">{biz.slug}</td>
                    <td className="px-4 py-2">
                      <span className="rounded-full bg-[var(--tf-badge)] px-2 py-0.5 text-xs font-medium text-[var(--tf-badge-text)]">
                        {biz.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-2">
                      {biz.business_users && biz.business_users.length > 0 ? (
                        <div className="flex flex-col gap-2">
	                          {biz.business_users.map((bu) => {
	                            const user = authUsersById.get(bu.user_id) ?? null;
	                            const email = user?.email ?? null;
	                            const active = isUserActive(user);
	                            const pendingInvite = Boolean(user?.invited_at) && !active;
	                            return (
	                              <div key={`${biz.id}:${bu.user_id}:${bu.role}`} className="flex flex-col gap-1">
	                                <div className="flex flex-wrap items-center gap-2">
	                                  <span className="font-medium">{email ?? bu.user_id}</span>
	                                  <span className="text-xs text-[var(--tf-text-muted)]">{bu.role}</span>
	                                  <span className="text-xs text-[var(--tf-text-muted)]">•</span>
	                                  <span className="text-xs text-[var(--tf-text-muted)]">
	                                    {active ? "Active" : pendingInvite ? "Invited" : "Pending"}
	                                  </span>
	                                </div>
                                {pendingInvite ? <ResendInviteButton userId={bu.user_id} /> : null}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <span className="text-sm text-[var(--tf-text-muted)]">None</span>
                      )}
                    </td>
                    <td className="px-4 py-2 text-right align-top">
                      <form action={openBusinessInManagementAction}>
                        <input type="hidden" name="businessId" value={biz.id} />
                        <button className="text-sm font-medium text-[var(--tf-text-primary)] underline">
                          Manage
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-[var(--tf-text-muted)]">No businesses yet.</p>
        )}
      </section>
			
    </div>
  );
}
