/** The full link a person opens to join a farm. */
export function inviteLink(token: string) {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return `${site.replace(/\/$/, "")}/invite/${token}`;
}

/** A Nigerian phone number as wa.me wants it: 0803 123 4567 -> 2348031234567. */
export function whatsappNumber(phone: string): string {
  const d = phone.replace(/\D/g, "");
  if (d.startsWith("234")) return d;
  if (d.startsWith("0")) return `234${d.slice(1)}`;
  return d;
}
