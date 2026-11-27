import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { getSessionUser } from "@/lib/auth";
import { safeNext } from "@/lib/validation";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, email } = await searchParams;
  const target = safeNext(next) ?? undefined;
  if (await getSessionUser()) redirect(target ?? "/");

  return (
    <AuthShell title="Partner login" intro="Use the email and password you set from your invite link.">
      <LoginForm next={target} defaultEmail={typeof email === "string" ? email : undefined} />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to the platform?{" "}
        <Link href="/demo" className="font-semibold text-forest underline underline-offset-4">
          Book a demo
        </Link>
      </p>
    </AuthShell>
  );
}
