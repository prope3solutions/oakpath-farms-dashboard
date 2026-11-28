import { NextResponse, type NextRequest } from "next/server";
import { emailConfigured, sendEmail } from "@/lib/email";
import { type ReminderSalary, type ReminderVaccine, remindersEmail } from "@/lib/email/templates";
import { createClient } from "@/lib/supabase/server";

// Daily reminder emails to farm owners: salaries due or late, vaccines due.
//
// Called by Vercel Cron (see vercel.json), which sends
// "Authorization: Bearer <CRON_SECRET>". The same secret unlocks the
// database's due_reminders() function (its hash is stored in app.cron_keys),
// so no service-role key is needed.
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || secret.length < 24) {
    return NextResponse.json({ error: "CRON_SECRET is not set (needs 24+ characters)." }, { status: 500 });
  }
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  }
  if (!emailConfigured()) {
    return NextResponse.json({ error: "Email (SMTP) is not set up." }, { status: 500 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("due_reminders", { p_key: secret });
  if (error) return NextResponse.json({ error: "Could not read reminders." }, { status: 500 });

  let sent = 0;
  let failed = 0;
  for (const farm of data ?? []) {
    const salaries = (farm.salaries as ReminderSalary[] | null) ?? [];
    const vaccines = (farm.vaccines as ReminderVaccine[] | null) ?? [];
    for (const [i, email] of (farm.owner_emails ?? []).entries()) {
      const name = farm.owner_names?.[i] ?? email;
      const r = await sendEmail(remindersEmail(email, { firstName: name.split(" ")[0], farmName: farm.farm_name, salaries, vaccines }));
      if (r.sent) sent++;
      else failed++;
    }
  }
  return NextResponse.json({ farms: (data ?? []).length, sent, failed });
}
