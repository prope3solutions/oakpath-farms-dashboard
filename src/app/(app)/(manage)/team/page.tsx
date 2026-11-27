import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { requireFarm } from "@/lib/farm";
import { createClient } from "@/lib/supabase/server";
import { cancelInviteAction } from "./actions";
import { InviteForm } from "./invite-form";

export const metadata: Metadata = { title: "Staff" };

const ROLE = { owner: "Owner", manager: "Manager", worker: "Staff" } as const;

// Phase 1: invite people and see who is in the farm. Changing roles and the
// full Team and tasks screen come in Phase 2.
export default async function TeamPage() {
  const { farm } = await requireFarm({ roles: ["owner"] });
  const supabase = await createClient();

  const [{ data: members }, { data: invites }] = await Promise.all([
    supabase
      .from("memberships")
      .select("id, role, job_title, person:profiles!memberships_user_id_fkey(full_name, email)")
      .eq("farm_id", farm.id)
      .is("deleted_at", null)
      .order("created_at"),
    supabase
      .from("invites")
      .select("id, email, role, expires_at")
      .eq("farm_id", farm.id)
      .is("accepted_at", null)
      .is("deleted_at", null)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false }),
  ]);

  return (
    <main className="p-4 sm:p-8">
      <PageHeader title="Staff" subtitle="Invite your staff and choose what each person can do." />
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border bg-card p-5 sm:p-6">
          <h2 className="mb-4 text-2xl">Invite someone</h2>
          <InviteForm farmName={farm.name} />
        </section>

        <div className="grid min-w-0 grid-cols-1 gap-5">
          <section className="rounded-2xl border bg-card p-5 sm:p-6">
            <h2 className="mb-3 text-2xl">People in the farm</h2>
            <ul className="divide-y">
              {(members ?? []).map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 py-3">
                  <span className="min-w-0">
                    <b className="block truncate font-semibold">{m.person?.full_name || m.person?.email}</b>
                    <span className="block truncate text-sm text-muted-foreground">
                      {[m.job_title, m.person?.email].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-tint px-2.5 py-1 text-sm font-semibold">{ROLE[m.role]}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border bg-card p-5 sm:p-6">
            <h2 className="mb-3 text-2xl">Waiting to join</h2>
            {invites && invites.length > 0 ? (
              <ul className="divide-y">
                {invites.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-3 py-3">
                    <span className="min-w-0">
                      <b className="block truncate font-semibold">{i.email}</b>
                      <span className="text-sm text-muted-foreground">
                        {ROLE[i.role]} · link expires {new Date(i.expires_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                      </span>
                    </span>
                    <form action={cancelInviteAction.bind(null, i.id)}>
                      <button className="min-h-11 rounded-lg px-2 text-sm font-semibold text-bad hover:underline">Cancel</button>
                    </form>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">No open invites.</p>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
