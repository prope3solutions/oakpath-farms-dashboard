// The app's only door to sending email (nodemailer over SMTP). Server-side only.
//
// Any SMTP service works: Gmail with an app password, Brevo, Zoho, or your
// domain's mail host. Locally it points at the Supabase mail catcher
// (http://127.0.0.1:55324) so nothing really leaves the laptop.
//
// Sending never throws. If email is not set up, or the send fails, callers get
// { sent: false } and fall back to showing a link to copy or share.

import nodemailer, { type Transporter } from "nodemailer";

export type Email = { to: string; subject: string; html: string; text: string; replyTo?: string };
export type SendResult = { sent: boolean };

let transport: Transporter | null | undefined;

function getTransport(): Transporter | null {
  if (transport !== undefined) return transport;
  const host = process.env.SMTP_HOST?.trim();
  if (!host) {
    transport = null;
    return null;
  }
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER?.trim();
  transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // 465 = TLS from the start; 587 upgrades with STARTTLS
    auth: user ? { user, pass: process.env.SMTP_PASS ?? "" } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return transport;
}

/** True when SMTP settings are present. */
export function emailConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST?.trim());
}

export async function sendEmail(email: Email): Promise<SendResult> {
  const t = getTransport();
  if (!t) {
    console.warn(`[email] SMTP is not set up; not sending "${email.subject}"`);
    return { sent: false };
  }
  try {
    await t.sendMail({
      from: process.env.EMAIL_FROM?.trim() || process.env.SMTP_USER,
      to: email.to,
      subject: email.subject,
      html: email.html,
      text: email.text,
      replyTo: email.replyTo,
    });
    return { sent: true };
  } catch (e) {
    console.error(`[email] Could not send "${email.subject}":`, e instanceof Error ? e.message : e);
    return { sent: false };
  }
}

/** Where "someone booked a demo" alerts go. Comma-separated for several people. */
export function adminInbox(): string | null {
  return process.env.ADMIN_NOTIFY_EMAIL?.trim() || null;
}
