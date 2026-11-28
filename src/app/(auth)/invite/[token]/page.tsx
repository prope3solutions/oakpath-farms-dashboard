import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { signOutAction, signupFromInviteAction } from "../../actions";
import { SignupForm } from "./signup-form";
import { JoinButton } from "./join-button";

export const metadata: Metadata = { title: "Join your farm" };

const ROLE_LABEL = { owner: "an owner", manager: "a manager", worker: "a staff member" } as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function InvitePage({ params }: PageProps<"/invite/[token]">) {
  const { token } = await params;
  const supabase = await createClient();
  const { data } = UUID.test(token) ? await supabase.rpc("get_invite", { p_token: token }) : { data: null };
  const invite = data?.[0];

  if (!invite || !invite.is_open) {
    return (
      <AuthShell title="This link has expired" intro="Invite links work once and expire after a while.">
        <p>Ask whoever sent it for a new link.</p>
        <p className="mt-4">
          Already joined?{" "}
          <Link href="/login" className="font-semibold text-forest underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </AuthShell>
    );
  }

  const isOwner = invite.role === "owner";
  const title = isOwner ? "Your farm is ready" : "Join your farm";
  const intro = isOwner ? (
    <>
      <b className="text-foreground">{invite.farm_name}</b> is set up. Choose a password to sign in as its owner.
    </>
  ) : (
    <>
      You have been invited to <b className="text-foreground">{invite.farm_name}</b> as {ROLE_LABEL[invite.role]}.
    </>
  );
  const user = await getSessionUser();

  if (user && user.email.toLowerCase() === invite.email.toLowerCase()) {
    return (
      <AuthShell title={title} intro={intro}>
        <JoinButton token={token} />
      </AuthShell>
    );
  }

  if (user) {
    return (
      <AuthShell title="Wrong account" intro={intro}>
        <p>
          This invite is for <b>{invite.email}</b>, but you are signed in as <b>{user.email}</b>.
        </p>
        <form action={signOutAction} className="mt-5">
          <button className="font-semibold text-forest underline underline-offset-4">Sign out and try again</button>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={title} intro={intro}>
      <SignupForm
        action={signupFromInviteAction.bind(null, token)}
        lockedEmail={invite.email}
        knownName={invite.invitee_name ?? undefined}
        submitLabel={isOwner ? "Create my account" : "Create login and join"}
      />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={`/login?next=${encodeURIComponent(`/invite/${token}`)}&email=${encodeURIComponent(invite.email)}`}
          className="font-semibold text-forest underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
