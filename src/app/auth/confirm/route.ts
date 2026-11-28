import { NextResponse, type NextRequest } from "next/server";
import { confirmEmail, exchangeCode } from "@/lib/auth";
import { safeNext } from "@/lib/validation";

// Landing point for links in auth emails (confirm email, reset password).
// The email templates in supabase/templates link here with a token_hash, which
// works even if the person opens the email in another browser or app:
//   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password
// A "?code=" link (Supabase's default template) also works, in the same browser.
const TYPES = ["signup", "email", "recovery"] as const;

/** Templates pass {{ .RedirectTo }}, a full address. Keep only the path when it is our own site. */
function ownPath(next: string | null, here: string): string | null {
  if (!next || !/^https?:\/\//.test(next)) return next;
  try {
    const u = new URL(next);
    return u.origin === new URL(here).origin ? `${u.pathname}${u.search}` : null;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const code = searchParams.get("code");
  const fallback = type === "recovery" ? "/reset-password" : "/";
  const next = safeNext(ownPath(searchParams.get("next"), request.url)) ?? fallback;

  if (tokenHash && TYPES.includes(type as (typeof TYPES)[number])) {
    if (await confirmEmail(tokenHash, type as (typeof TYPES)[number])) {
      return NextResponse.redirect(new URL(next, request.url));
    }
  } else if (code && (await exchangeCode(code))) {
    return NextResponse.redirect(new URL(next, request.url));
  }
  const back = type === "recovery" ? "/forgot-password?error=link" : "/login?error=link";
  return NextResponse.redirect(new URL(back, request.url));
}
