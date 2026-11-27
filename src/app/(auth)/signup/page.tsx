import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { getSessionUser } from "@/lib/auth";
import { signupAction } from "../actions";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Create an account" };

// For farm owners. Staff join through an invite link from their owner instead.
export default async function SignupPage() {
  if (await getSessionUser()) redirect("/");
  return (
    <AuthShell title="Create an account" intro="For farm owners. Staff: use the invite link your farm sent you.">
      <SignupForm action={signupAction} submitLabel="Create account" />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-forest underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
