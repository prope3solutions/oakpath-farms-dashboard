import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Forgot password" };

export default async function ForgotPasswordPage({ searchParams }: PageProps<"/forgot-password">) {
  const { error } = await searchParams;
  return (
    <AuthShell title="Forgot your password?" intro="Enter your email. We will send you a link to choose a new one.">
      {error === "link" ? (
        <p role="alert" className="mb-4 rounded-lg bg-warn-bg px-3 py-2.5 text-sm font-medium text-warn-ink">
          That link has expired or was already used. Ask for a new one below.
        </p>
      ) : null}
      <ForgotForm />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Remembered it?{" "}
        <Link href="/login" className="font-semibold text-forest underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
