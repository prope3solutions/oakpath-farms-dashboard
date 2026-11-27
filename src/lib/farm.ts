import { cookies } from "next/headers";
import { cache } from "react";
import { redirect } from "next/navigation";
import { requireUser, type SessionUser } from "@/lib/auth";
import type { Database } from "@/lib/db/types";
import { createClient } from "@/lib/supabase/server";

export type FarmRole = Database["public"]["Enums"]["farm_role"];

export type FarmContext = {
  user: SessionUser;
  farm: {
    id: string;
    name: string;
    logoUrl: string | null;
    colorPrimary: string | null;
    colorAccent: string | null;
    timezone: string;
  };
  role: FarmRole;
  jobTitle: string | null;
  fullName: string;
};

/** Which farm a multi-farm user is looking at. One farm is the normal case. */
const ACTIVE_FARM_COOKIE = "active_farm";

/** Where each role lands after signing in. */
export function homeFor(role: FarmRole): string {
  return role === "worker" ? "/home" : "/overview";
}

export function isManager(role: FarmRole): boolean {
  return role === "owner" || role === "manager";
}

/** Every farm the signed-in user belongs to (usually one). */
export async function getMyFarms(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("memberships")
    .select("role, job_title, created_at, farm:farms!inner(id, name, logo_url, color_primary, color_accent, timezone)")
    .eq("user_id", userId)
    .is("deleted_at", null)
    .order("created_at", { ascending: true });
  if (error) throw new Error(`Could not load your farms: ${error.message}`);
  return data ?? [];
}

/**
 * The signed-in user, their active farm and their role there.
 * Redirects to sign-in, to farm setup, or to the right home screen when the
 * user is not allowed on the page (pass `roles` to restrict it).
 */
export async function requireFarm(options: { roles?: FarmRole[]; next?: string } = {}): Promise<FarmContext> {
  const ctx = await loadFarmContext(options.next);
  if (options.roles && !options.roles.includes(ctx.role)) redirect(homeFor(ctx.role));
  return ctx;
}

// Loaded once per request even when the layout and the page both ask.
const loadFarmContext = cache(async (next?: string): Promise<FarmContext> => {
  const user = await requireUser(next);
  const farms = await getMyFarms(user.id);
  if (farms.length === 0) redirect("/setup");

  const wanted = (await cookies()).get(ACTIVE_FARM_COOKIE)?.value;
  const m = farms.find((f) => f.farm.id === wanted) ?? farms[0];

  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).single();

  return {
    user,
    farm: {
      id: m.farm.id,
      name: m.farm.name,
      logoUrl: m.farm.logo_url,
      colorPrimary: m.farm.color_primary,
      colorAccent: m.farm.color_accent,
      timezone: m.farm.timezone,
    },
    role: m.role,
    jobTitle: m.job_title,
    fullName: profile?.full_name || user.email,
  };
});

/** CSS variables that re-colour the app with the farm's own colours. */
export function farmThemeStyle(farm: FarmContext["farm"]): React.CSSProperties {
  const style: Record<string, string> = {};
  if (farm.colorPrimary) style["--brand"] = farm.colorPrimary;
  if (farm.colorAccent) style["--brand-accent"] = farm.colorAccent;
  return style as React.CSSProperties;
}

/** True when the signed-in user runs the platform (reviews farm requests). */
export async function isPlatformAdmin(userId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.from("platform_admins").select("user_id").eq("user_id", userId).maybeSingle();
  return Boolean(data);
}
