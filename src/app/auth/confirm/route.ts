import { NextResponse, type NextRequest } from "next/server";
import { confirmEmail } from "@/lib/auth";
import { safeNext } from "@/lib/validation";

// Landing point for the "confirm your email" link.
// (In the Supabase email template, link to:
//   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next={{ .RedirectTo }} )
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = safeNext(searchParams.get("next")) ?? "/";

  if (tokenHash && (type === "signup" || type === "email")) {
    if (await confirmEmail(tokenHash, type)) {
      return NextResponse.redirect(new URL(next, request.url));
    }
  }
  return NextResponse.redirect(new URL("/login?error=link", request.url));
}
