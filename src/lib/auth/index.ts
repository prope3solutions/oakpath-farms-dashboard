// The app's only door to the auth provider. Pages and actions call these
// functions and never the provider directly, so swapping Supabase Auth for
// something else means rewriting this folder only.

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type SessionUser = { id: string; email: string };

export type AuthResult = { ok: true; needsEmailConfirmation?: boolean } | { ok: false; error: string };

/** The signed-in user, or null. Verified against the auth server's keys. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return { id: claims.sub, email: String(claims.email ?? "") };
}

/** The signed-in user, or a redirect to the login page. */
export async function requireUser(next?: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  return user;
}

export async function signInWithPassword(email: string, password: string): Promise<AuthResult> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "email_not_confirmed") {
      return { ok: false, error: "Please confirm your email first. Check your inbox for the link." };
    }
    return { ok: false, error: "That email and password don't match. Try again." };
  }
  return { ok: true };
}

/**
 * Creates a login. If the project requires email confirmation, the person
 * gets an email and is not signed in until they click the link.
 */
export async function signUpWithPassword(input: {
  email: string;
  password: string;
  fullName: string;
  /** Where the confirmation link should land, e.g. /setup or /invite/<token>. */
  next: string;
}): Promise<AuthResult> {
  const supabase = await createClient();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: { full_name: input.fullName },
      // The confirmation template links to /auth/confirm and passes this as "next".
      emailRedirectTo: `${site}${input.next}`,
    },
  });
  if (error) {
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      return { ok: false, error: "There is already an account with this email. Sign in instead." };
    }
    if (error.code === "weak_password") {
      return { ok: false, error: "Choose a longer password (at least 8 characters)." };
    }
    return { ok: false, error: error.message };
  }
  // Some providers hide "already registered" by returning a user with no identities.
  if (data.user && data.user.identities?.length === 0) {
    return { ok: false, error: "There is already an account with this email. Sign in instead." };
  }
  return { ok: true, needsEmailConfirmation: !data.session };
}

/**
 * Emails a "choose a new password" link. Always reports success so the form
 * never reveals which emails have accounts.
 */
export async function sendPasswordReset(email: string): Promise<void> {
  const supabase = await createClient();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${site}/reset-password` });
  if (error) console.error("[auth] password reset email failed:", error.message);
}

/** Sets a new password for the signed-in user (after a reset link). */
export async function updatePassword(password: string): Promise<AuthResult> {
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password") return { ok: false, error: "That is your current password. Choose a new one." };
    if (error.code === "weak_password") return { ok: false, error: "Choose a longer password (at least 8 characters)." };
    return { ok: false, error: "Could not change the password. Open the link from your email again." };
  }
  return { ok: true };
}

/** Finishes a link from a "?code=" redirect (PKCE flow, same browser only). */
export async function exchangeCode(code: string) {
  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  return !error;
}

/** Finishes an email link (token_hash flow, works in any browser). */
export async function confirmEmail(tokenHash: string, type: "signup" | "email" | "invite" | "recovery") {
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
  return !error;
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
}
