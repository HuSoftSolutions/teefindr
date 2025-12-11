import { getUserContext } from "@/lib/auth/get-user-context";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { CreateBusinessForm } from "./create-business-form";

export default async function AdminBusinessesPage() {
  const ctx = await getUserContext();

  if (!ctx) {
    redirect("/auth/sign-in");
  }

  if (ctx.primaryRole !== "SUPERADMIN") {
    redirect("/");
  }

  const supabase = await createServerSupabaseClient();
  const { data: businesses } = await supabase
    .from("businesses")
    .select("id, name, slug, is_active, created_at")
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4 px-4 py-10">
      <section className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6 shadow-sm">
        <h1 className="text-2xl font-semibold text-[var(--tf-text-primary)]">Superadmin • Businesses</h1>
        <p className="text-sm text-[var(--tf-text-muted)]">Create a business and assign an owner.</p>
      </section>

      <CreateBusinessForm />

      <section className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-[var(--tf-text-primary)]">Existing businesses</h2>
        {businesses && businesses.length > 0 ? (
          <div className="mt-4 overflow-hidden rounded-lg border border-[var(--tf-border)]">
            <table className="min-w-full text-sm">
              <thead className="bg-[var(--tf-bg)] text-left text-[var(--tf-text-muted)]">
                <tr>
                  <th className="px-4 py-2 font-medium">Name</th>
                  <th className="px-4 py-2 font-medium">Slug</th>
                  <th className="px-4 py-2 font-medium">Status</th>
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-3 text-sm text-[var(--tf-text-muted)]">No businesses yet.</p>
        )}
      </section>
			
    </div>
  );
}
