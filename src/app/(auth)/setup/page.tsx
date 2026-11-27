import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { requireUser } from "@/lib/auth";
import { getMyFarms, homeFor } from "@/lib/farm";
import { signOutAction } from "../actions";
import { SetupForm } from "./setup-form";

export const metadata: Metadata = { title: "Set up your farm" };

export default async function SetupPage() {
  const user = await requireUser("/setup");
  const farms = await getMyFarms(user.id);
  if (farms.length > 0) redirect(homeFor(farms[0].role));

  return (
    <AuthShell title="Set up your farm" intro="You will be the owner. You can invite your staff next.">
      <SetupForm />
      <form action={signOutAction} className="mt-6 text-center text-sm text-muted-foreground">
        Signed in as {user.email}.{" "}
        <button className="font-semibold text-forest underline underline-offset-4">Sign out</button>
      </form>
    </AuthShell>
  );
}
