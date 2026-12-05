import { redirect } from "next/navigation";

// Vaccines moved out of Livestock to their own page in the menu.
export default function OldHealthPage() {
  redirect("/vaccines");
}
