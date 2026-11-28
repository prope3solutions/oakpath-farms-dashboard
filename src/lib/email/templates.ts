// Email bodies. Plain tables and inline styles so they look right in Gmail,
// Outlook and phone mail apps. Every value a person typed is escaped.

import { APP_LOGO, APP_LOGO_IS_FIRST_LETTER, APP_NAME, APP_NAME_AFTER_LOGO } from "@/lib/app-config";
import type { Email } from "./index";

const FOREST = "#0D3B1E";
const SUN = "#FFC954";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

function site() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

function absolute(url: string) {
  return /^https?:\/\//.test(url) ? url : `${site()}${url.startsWith("/") ? "" : "/"}${url}`;
}

/** Wraps body HTML in the branded frame. `body` must already be escaped. */
function frame(title: string, body: string): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#f3f7ec;font-family:Helvetica,Arial,sans-serif;color:#15271b;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f7ec;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e1e9d8;">
<tr><td style="background:${FOREST};padding:20px 28px;">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="padding-right:${APP_LOGO_IS_FIRST_LETTER ? 1 : 10}px;vertical-align:middle;"><img src="${esc(absolute(APP_LOGO))}" width="${APP_LOGO_IS_FIRST_LETTER ? 24 : 36}" height="${APP_LOGO_IS_FIRST_LETTER ? 24 : 36}" alt="${esc(APP_NAME)}" style="display:block;border:0;"></td>
<td style="vertical-align:middle;font-family:Georgia,'Times New Roman',serif;font-size:22px;color:#ffffff;">${esc(APP_NAME_AFTER_LOGO)}</td>
</tr></table>
</td></tr>
<tr><td style="padding:28px 28px 8px;font-size:16px;line-height:1.55;">${body}</td></tr>
<tr><td style="padding:8px 28px 28px;font-size:13px;color:#5b6f61;">You are getting this because someone used this email address on ${esc(APP_NAME)}. If that wasn't you, you can ignore it.</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

function button(href: string, label: string) {
  return `<p style="margin:24px 0;"><a href="${esc(href)}" style="display:inline-block;background:${FOREST};color:${SUN};text-decoration:none;font-weight:bold;font-size:16px;padding:14px 26px;border-radius:12px;">${esc(label)}</a></p>
<p style="font-size:13px;color:#5b6f61;word-break:break-all;">Or copy this link into your browser:<br>${esc(href)}</p>`;
}

const h1 = (t: string) => `<h1 style="margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-weight:normal;font-size:26px;color:${FOREST};">${esc(t)}</h1>`;
const p = (t: string) => `<p style="margin:0 0 12px;">${t}</p>`;

/** To the farmer, right after they book a demo. */
export function requestReceivedEmail(to: string, d: { firstName: string; farmName: string; contactVia: string }): Email {
  const subject = `We got your request for ${d.farmName}`;
  return {
    to,
    subject,
    html: frame(
      subject,
      h1(`Thank you, ${d.firstName}.`) +
        p(`We have your request for <b>${esc(d.farmName)}</b>. We will reach you by ${esc(d.contactVia)} within one working day to arrange your demo.`) +
        p("When your farm is ready, we will send you a link. Open it, choose a password, and you are in."),
    ),
    text: `Thank you, ${d.firstName}.\n\nWe have your request for ${d.farmName}. We will reach you by ${d.contactVia} within one working day to arrange your demo.\n\nWhen your farm is ready, we will send you a link. Open it, choose a password, and you are in.`,
  };
}

/** To the platform team when a request comes in. */
export function newRequestEmail(
  to: string,
  d: { fullName: string; farmName: string; email: string; phone: string; place: string; farmTypes: string[]; teamSize: string; message: string },
): Email {
  const subject = `New demo request: ${d.farmName}`;
  const rows: [string, string][] = [
    ["Name", d.fullName],
    ["Email", d.email],
    ["Phone", d.phone],
    ["Where", d.place],
    ["Runs", d.farmTypes.join(", ")],
    ["Staff", d.teamSize || "Not given"],
    ["Wants help with", d.message || "Not given"],
  ];
  const table = `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;font-size:15px;">${rows
    .map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#5b6f61;vertical-align:top;white-space:nowrap;">${esc(k)}</td><td style="padding:6px 0;">${esc(v)}</td></tr>`)
    .join("")}</table>`;
  return {
    to,
    subject,
    replyTo: d.email,
    html: frame(subject, h1(d.farmName) + table + button(`${site()}/admin`, "Review the request")),
    text: `${subject}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nReview it: ${site()}/admin`,
  };
}

/** To the new owner when their farm is approved. */
export function farmReadyEmail(to: string, d: { firstName: string; farmName: string; link: string }): Email {
  const subject = `Your farm ${d.farmName} is ready`;
  return {
    to,
    subject,
    html: frame(
      subject,
      h1(`Welcome, ${d.firstName}.`) +
        p(`<b>${esc(d.farmName)}</b> is set up on ${esc(APP_NAME)}. Tap the button to choose your password and sign in.`) +
        button(d.link, "Set up my account") +
        p("The link works once and lasts 30 days. After that, sign in any time with your email and password."),
    ),
    text: `Welcome, ${d.firstName}.\n\n${d.farmName} is set up on ${APP_NAME}. Open this link to choose your password and sign in:\n${d.link}\n\nThe link works once and lasts 30 days.`,
  };
}

/** To someone the farm owner invited. */
export function staffInviteEmail(to: string, d: { farmName: string; role: "manager" | "worker"; link: string }): Email {
  const as = d.role === "manager" ? "a manager" : "staff";
  const subject = `You're invited to ${d.farmName}`;
  return {
    to,
    subject,
    html: frame(
      subject,
      h1(`Join ${d.farmName}`) +
        p(`You have been invited to join <b>${esc(d.farmName)}</b> as ${as}. Tap the button, choose a password, and you can start recording.`) +
        button(d.link, "Join the farm") +
        p("The link works once and lasts 14 days."),
    ),
    text: `You have been invited to join ${d.farmName} as ${as}.\n\nOpen this link to choose a password and join:\n${d.link}\n\nThe link works once and lasts 14 days.`,
  };
}

export type ReminderSalary = { name: string; amount_kobo: number; due_on: string; status: "overdue" | "due" };
export type ReminderVaccine = { group: string; title: string; due_on: string; overdue: boolean };

/** The daily reminder to a farm's owner: salaries due and vaccines due. */
export function remindersEmail(to: string, d: { firstName: string; farmName: string; salaries: ReminderSalary[]; vaccines: ReminderVaccine[] }): Email {
  const nairaText = (k: number) => `₦${Math.round(k / 100).toLocaleString("en-NG")}`;
  const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  const parts: string[] = [];
  const text: string[] = [];
  if (d.salaries.length) {
    const total = d.salaries.reduce((t, s) => t + s.amount_kobo, 0);
    parts.push(`<h2 style="margin:16px 0 8px;font-size:18px;color:${FOREST};">Salaries to pay (${esc(nairaText(total))})</h2><ul style="margin:0 0 12px;padding-left:20px;">${d.salaries
      .map((s) => `<li>${esc(s.name)}: ${esc(nairaText(s.amount_kobo))}, ${s.status === "overdue" ? `<b style="color:#b63a27;">late since ${esc(day(s.due_on))}</b>` : `due ${esc(day(s.due_on))}`}</li>`)
      .join("")}</ul>`);
    text.push(`Salaries to pay (${nairaText(total)}):`, ...d.salaries.map((s) => `- ${s.name}: ${nairaText(s.amount_kobo)}, ${s.status === "overdue" ? `late since ${day(s.due_on)}` : `due ${day(s.due_on)}`}`), "");
  }
  if (d.vaccines.length) {
    parts.push(`<h2 style="margin:16px 0 8px;font-size:18px;color:${FOREST};">Vaccines and medicine due</h2><ul style="margin:0 0 12px;padding-left:20px;">${d.vaccines
      .map((v) => `<li>${esc(v.group)}: ${esc(v.title)}${v.overdue ? ` <b style="color:#b63a27;">(overdue)</b>` : ""}</li>`)
      .join("")}</ul>`);
    text.push("Vaccines and medicine due:", ...d.vaccines.map((v) => `- ${v.group}: ${v.title}${v.overdue ? " (overdue)" : ""}`), "");
  }
  const subject = `${d.farmName}: ${[d.salaries.length ? `${d.salaries.length} salar${d.salaries.length === 1 ? "y" : "ies"} due` : "", d.vaccines.length ? `${d.vaccines.length} vaccine${d.vaccines.length === 1 ? "" : "s"} due` : ""].filter(Boolean).join(", ")}`;
  return {
    to,
    subject,
    html: frame(subject, h1(`Good morning, ${d.firstName}.`) + p(`Here is what needs doing on <b>${esc(d.farmName)}</b> today.`) + parts.join("") + button(`${site()}/salaries`, "Open the app")),
    text: `Good morning, ${d.firstName}.\n\nHere is what needs doing on ${d.farmName} today.\n\n${text.join("\n")}\nOpen the app: ${site()}/salaries`,
  };
}
