"use server";

import { redirect } from "next/navigation";
import { getSessionUser, requireUser, signInWithPassword, signOut, signUpWithPassword } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { type ActionResult, farmNameSchema, loginSchema, safeNext, signupSchema } from "@/lib/validation";

export async function loginAction(input: unknown, next?: string): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check your email and password." };
  const result = await signInWithPassword(parsed.data.email, parsed.data.password);
  if (!result.ok) return result;
  redirect(safeNext(next) ?? "/");
}

/** Owner sign-up. They create their farm on the next screen. */
export async function signupAction(input: unknown): Promise<ActionResult> {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the details and try again." };
  const result = await signUpWithPassword({ ...parsed.data, next: "/setup" });
  if (!result.ok) return result;
  if (result.needsEmailConfirmation) {
    return { ok: true, message: `We sent a link to ${parsed.data.email}. Open it to finish signing up.` };
  }
  redirect("/setup");
}

export async function createFarmAction(input: unknown): Promise<ActionResult> {
  await requireUser("/setup");
  const parsed = farmNameSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Enter the farm's name." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("create_farm", { p_name: parsed.data.name });
  if (error) return { ok: false, error: "Could not create the farm. Please try again." };
  redirect("/overview");
}

/** Invited staff: create a login with the invited email, then join. */
export async function signupFromInviteAction(token: string, input: unknown): Promise<ActionResult> {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the details and try again." };
  const result = await signUpWithPassword({ ...parsed.data, next: `/invite/${token}` });
  if (!result.ok) return result;
  if (result.needsEmailConfirmation) {
    return { ok: true, message: `We sent a link to ${parsed.data.email}. Open it, then tap Join.` };
  }
  return acceptInviteAction(token);
}

export async function acceptInviteAction(token: string): Promise<ActionResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("accept_invite", { p_token: token });
  if (error) return { ok: false, error: error.message };
  redirect("/");
}

export async function signOutAction() {
  await signOut();
  redirect("/login");
}
