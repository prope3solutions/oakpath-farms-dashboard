import { NextResponse, type NextRequest } from "next/server";
import { refreshSession } from "@/lib/supabase/proxy";

// Pages anyone can open without signing in.
const PUBLIC_PATHS = ["/login", "/signup", "/demo", "/forgot-password", "/invite", "/auth", "/api/cron", "/mockup.html"];

export async function proxy(request: NextRequest) {
  const { response, signedIn } = await refreshSession(request);
  const path = request.nextUrl.pathname;
  const isPublic = path === "/" || PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

  if (!signedIn && !isPublic) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", path);
    return NextResponse.redirect(login);
  }
  return response;
}

export const config = {
  // Skip static files and images.
  matcher: ["/((?!_next/static|_next/image|icons/|brand/|icon.png|apple-icon.png|manifest.webmanifest|.*\.(?:png|jpg|svg|ico|webp)$).*)"],
};
