import { redirect } from "next/navigation";

// Sign-up is by invite only. New farms book a demo; staff use their invite link.
export default function SignupPage() {
  redirect("/demo");
}
