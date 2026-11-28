import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { requireUser } from "@/lib/auth";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Choose a new password" };

// Reached from the reset email (which signs the person in) or by a signed-in
// person who wants to change their password.
export default async function ResetPasswordPage() {
  const user = await requireUser("/reset-password");
  return (
    <AuthShell title="Choose a new password" intro={<>For {user.email}.</>}>
      <ResetForm />
    </AuthShell>
  );
}
