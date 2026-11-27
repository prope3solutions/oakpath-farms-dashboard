import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { requireUser } from "@/lib/auth";
import { getMyFarms, homeFor, isPlatformAdmin } from "@/lib/farm";
import { signOutAction } from "../actions";

export const metadata: Metadata = { title: "No farm yet" };

// Someone with a login but no farm: they haven't used their invite link yet,
// or were removed from their farm. Farms are created by the platform team.
export default async function SetupPage() {
  const user = await requireUser("/setup");
  const farms = await getMyFarms(user.id);
  if (farms.length > 0) redirect(homeFor(farms[0].role));
  if (await isPlatformAdmin(user.id)) redirect("/admin");

  return (
    <AuthShell title="You're not in a farm yet" intro={<>Signed in as {user.email}.</>}>
      <div className="grid gap-3 text-[15.5px]">
        <p>
          <b>Staff or manager:</b> open the invite link your farm owner sent you on WhatsApp or by email.
        </p>
        <p>
          <b>Farm owner:</b> open the link we sent when your farm was set up. New to the platform?{" "}
          <Link href="/demo" className="font-semibold text-forest underline underline-offset-4">
            Book a demo
          </Link>
          .
        </p>
      </div>
      <form action={signOutAction} className="mt-6 text-center text-sm text-muted-foreground">
        <button className="font-semibold text-forest underline underline-offset-4">Sign out</button>
      </form>
    </AuthShell>
  );
}
