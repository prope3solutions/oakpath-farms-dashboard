"use server";

import { redirect } from "next/navigation";
import { getSessionUser, sendPasswordReset, signInWithPassword, signOut, signUpWithPassword, updatePassword } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { type ActionResult, forgotPasswordSchema, loginSchema, newPasswordSchema, safeNext, signupSchema } from "@/lib/validation";

export async function loginAction(input: unknown, next?: string): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check your email and password." };
  const result = await signInWithPassword(parsed.data.email, parsed.data.password);
  if (!result.ok) return result;
  redirect(safeNext(next) ?? "/");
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

export async function forgotPasswordAction(input: unknown): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Enter a valid email address." };
  await sendPasswordReset(parsed.data.email);
  return { ok: true, message: `If ${parsed.data.email} has an account, we sent it a link. Open it to choose a new password. Check your spam folder too.` };
}

export async function newPasswordAction(input: unknown): Promise<ActionResult> {
  if (!(await getSessionUser())) return { ok: false, error: "This link has expired. Ask for a new one." };
  const parsed = newPasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the passwords." };
  const result = await updatePassword(parsed.data.password);
  if (!result.ok) return result;
  redirect("/");
}

export async function signOutAction() {
  await signOut();
  redirect("/login");
}
