import { MapPin, Phone, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PlatformMark } from "@/components/site/platform-mark";
import { requireUser } from "@/lib/auth";
import { isPlatformAdmin } from "@/lib/farm";
import { inviteLink } from "@/lib/invite-link";
import { logoUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "../(auth)/actions";
import { RequestActions } from "./request-actions";

export const metadata: Metadata = { title: "Farm requests" };

const TABS = [
  { key: "new", label: "New" },
  { key: "approved", label: "Approved" },
  { key: "declined", label: "Declined" },
] as const;
type Status = (typeof TABS)[number]["key"];

const CONTACT: Record<string, string> = { whatsapp: "WhatsApp", phone: "a phone call", email: "email" };

function ago(iso: string, now: number) {
  const mins = Math.round((Date.parse(iso) - now) / 60000);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (Math.abs(mins) < 60) return rtf.format(mins, "minute");
  if (Math.abs(mins) < 60 * 24) return rtf.format(Math.round(mins / 60), "hour");
  return rtf.format(Math.round(mins / 1440), "day");
}

/** Platform admins only: "Book a demo" requests, and approving them. */
export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const user = await requireUser("/admin");
  if (!(await isPlatformAdmin(user.id))) redirect("/");

  const { status: raw, done, emailed } = await searchParams;
  const status: Status = TABS.find((t) => t.key === raw)?.key ?? "new";

  const supabase = await createClient();
  const [{ data: rows, error }, { data: counts }, { data: invites }] = await Promise.all([
    supabase.from("farm_requests").select("*").eq("status", status).is("deleted_at", null).order("created_at", { ascending: false }).limit(200),
    supabase.from("farm_requests").select("status").is("deleted_at", null),
    supabase.rpc("farm_request_invites"),
  ]);
  if (error) throw new Error(error.message);
  const count = (s: Status) => (counts ?? []).filter((r) => r.status === s).length;
  const inviteFor = new Map((invites ?? []).map((i) => [i.request_id, i]));
  const now = new Date().getTime();

  return (
    <div className="flex min-h-full flex-col bg-canvas">
      <header className="bg-forest text-white">
        <div className="mx-auto flex h-[68px] max-w-[1000px] items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/admin" aria-label="Farm requests" className="min-w-0">
            <PlatformMark />
          </Link>
          <form action={signOutAction}>
            <button className="rounded-lg px-3 py-2 text-[15px] font-medium text-[#dcebd8] hover:text-white">Sign out</button>
          </form>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1000px] flex-1 px-4 py-8 sm:px-6">
        <h1 className="text-[34px] text-forest">Farm requests</h1>
        <p className="mt-1 text-muted-foreground">
          From the Book a demo form. Approving creates the farm with its name and colours, and gives you the owner&apos;s link to send.
        </p>

        <nav aria-label="Filter" className="mt-6 flex gap-1.5 overflow-x-auto">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={t.key === "new" ? "/admin" : `/admin?status=${t.key}`}
              aria-current={status === t.key ? "page" : undefined}
              className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[15px] font-semibold ${status === t.key ? "bg-forest text-white" : "bg-white text-ink ring-1 ring-border"}`}
            >
              {t.label}
              <span className={`rounded-full px-2 text-[12px] ${status === t.key ? "bg-white/20" : "bg-tint"}`}>{count(t.key)}</span>
            </Link>
          ))}
        </nav>

        <ul className="mt-6 grid gap-4">
          {(rows ?? []).length === 0 ? <li className="rounded-2xl border border-dashed bg-white p-8 text-center text-muted-foreground">Nothing here yet.</li> : null}
          {(rows ?? []).map((r) => {
            const inv = inviteFor.get(r.id);
            const open = inv && !inv.accepted && Date.parse(inv.expires_at) > now;
            return (
              <li key={r.id} className={`grid gap-4 rounded-2xl border bg-white p-5 sm:p-6 ${done === r.id ? "ring-2 ring-leaf" : ""}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {r.logo_path ? (
                      // Uploaded logo from the request.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={logoUrl(r.logo_path)} alt="" className="size-12 shrink-0 rounded-lg border object-contain p-1" />
                    ) : (
                      <span className="flex h-11 w-14 shrink-0 overflow-hidden rounded-lg border" title="Requested colours">
                        <span className="flex-[2]" style={{ background: r.color_primary ?? "#0D3B1E" }} />
                        <span className="flex-1" style={{ background: r.color_accent ?? "#FFC954" }} />
                      </span>
                    )}
                    <div className="min-w-0">
                      <h2 className="truncate text-[24px] leading-tight text-forest">{r.farm_name}</h2>
                      <p className="text-[15px] break-all text-muted-foreground">
                        {r.full_name} · {r.email}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm text-muted-foreground">{ago(r.created_at, now)}</span>
                </div>

                <dl className="grid gap-2 text-[15px] sm:grid-cols-3">
                  <div className="flex items-start gap-2">
                    <Phone className="mt-1 size-4 shrink-0 text-leaf" />
                    <dt className="sr-only">Phone</dt>
                    <dd>
                      <a href={`tel:${r.phone.replace(/\s/g, "")}`} className="font-semibold text-forest underline-offset-4 hover:underline">
                        {r.phone}
                      </a>
                      {r.contact_via ? <span className="text-muted-foreground"> · prefers {CONTACT[r.contact_via]}</span> : null}
                    </dd>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-1 size-4 shrink-0 text-leaf" />
                    <dt className="sr-only">Location</dt>
                    <dd>{[r.city, r.state].filter(Boolean).join(", ")}</dd>
                  </div>
                  <div className="flex items-start gap-2">
                    <Users className="mt-1 size-4 shrink-0 text-leaf" />
                    <dt className="sr-only">Staff</dt>
                    <dd>{r.team_size ? `${r.team_size} staff` : "Staff not given"}</dd>
                  </div>
                </dl>

                {r.farm_types.length ? (
                  <ul className="flex flex-wrap gap-1.5">
                    {r.farm_types.map((t) => (
                      <li key={t} className="rounded-full bg-tint px-3 py-1 text-[13.5px] font-medium text-forest">
                        {t}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {r.message ? <p className="rounded-xl bg-canvas px-4 py-3 text-[15px] italic">&ldquo;{r.message}&rdquo;</p> : null}
                {r.best_time ? <p className="text-sm text-muted-foreground">Best time: {r.best_time}</p> : null}

                <RequestActions
                  id={r.id}
                  status={r.status}
                  firstName={r.full_name.split(" ")[0]}
                  farmName={r.farm_name}
                  email={r.email}
                  phone={r.phone}
                  logoUrl={r.logo_path ? logoUrl(r.logo_path) : null}
                  primary={r.color_primary ?? "#0D3B1E"}
                  accent={r.color_accent ?? "#FFC954"}
                  link={open ? inviteLink(inv.token) : undefined}
                  joined={inv?.accepted}
                  emailed={done === r.id ? emailed === "1" : undefined}
                />
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
