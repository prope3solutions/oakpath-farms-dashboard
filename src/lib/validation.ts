import { z } from "zod";
import { FARM_TYPES, NG_STATES, TEAM_SIZES } from "@/lib/farm-request";

// Shared between the browser (instant feedback) and the server (the real check).

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address.");
export const passwordSchema = z.string().min(8, "Use at least 8 characters.").max(72, "That password is too long.");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const newPasswordSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "The two passwords don't match.", path: ["confirm"] });

export const signupSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name.").max(80),
  email: emailSchema,
  password: passwordSchema,
});


/** Only follow same-site paths after sign-in, never another website. */
export function safeNext(next: unknown): string | null {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : null;
}

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

export const inviteSchema = z.object({
  email: emailSchema,
  role: z.enum(["manager", "worker"]),
  jobTitle: z.string().trim().max(60).optional(),
});

// ---------------------------------------------------------------------------
// Worker entries. Form fields arrive as strings (what was typed) and are
// turned into numbers / kobo here, so the browser and server agree.
// Each entry carries a client-made id so a retry on a bad connection can
// never save the same thing twice.
// ---------------------------------------------------------------------------

const entryId = z.string().uuid();
/** The day an entry is for (YYYY-MM-DD). Blank means today. The database checks it is not in the future or too far back. */
const entryDay = z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date.")]);
const pickId = (what: string) => z.string({ error: `Choose ${what}.` }).uuid(`Choose ${what}.`);
const note = z.string().trim().max(500, "Keep the note under 500 characters.").optional();

export const quantityField = z
  .string()
  .trim()
  .min(1, "Enter how many.")
  .regex(/^\d+(\.\d{1,3})?$/, "Enter a number, like 5 or 2.5.")
  .transform(Number)
  .refine((n) => n > 0, "Must be more than 0.")
  .refine((n) => n <= 1_000_000_000, "That number is too big.");

export const nairaField = z
  .string()
  .trim()
  .min(1, "Enter the amount.")
  .transform((s, ctx) => {
    const kobo = parseKobo(s);
    if (kobo === null) {
      ctx.addIssue({ code: "custom", message: "Enter an amount in naira, like 4800." });
      return z.NEVER;
    }
    return kobo;
  });

// Same rule as parseNairaToKobo in lib/money (kept here so this file has no imports beyond zod).
function parseKobo(input: string): number | null {
  const cleaned = input.replace(/[₦,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, frac = ""] = cleaned.split(".");
  const kobo = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  return Number.isSafeInteger(kobo) ? kobo : null;
}



/** Several items in or out at once (multi-select). One ledger row per item. */
export const stockBatchSchema = z.object({
  kind: z.enum(["in", "out"]),
  note,
  date: entryDay.optional(),
  lines: z
    .array(z.object({ id: entryId, itemId: pickId("an item"), quantity: quantityField }))
    .min(1, "Pick at least one item.")
    .max(30, "Save up to 30 items at a time."),
});

/** One order with one or more products (multi-select). One sales row per product. */
export const saleOrderSchema = z.object({
  id: entryId,
  customer: z.string().trim().max(120).optional(),
  payment: z.enum(["paid", "later"]),
  date: entryDay.optional(),
  lines: z
    .array(z.object({ id: entryId, productId: pickId("what you sold"), quantity: quantityField, unitPrice: nairaField }))
    .min(1, "Pick what you sold.")
    .max(30, "Save up to 30 products at a time."),
});

const wholeOrBlank = (what: string) =>
  z
    .string()
    .trim()
    .regex(/^\d{0,7}$/, `Enter ${what} as a whole number.`)
    .transform((v) => (v === "" ? null : Number(v)));
const numberOrBlank = z
  .string()
  .trim()
  .regex(/^(\d{1,7}(\.\d{1,3})?)?$/, "Enter a number, like 5 or 2.5.")
  .transform((v) => (v === "" ? null : Number(v)));

/** A day's record for a pen, house, pond or batch. Every number is optional. */
export const livestockDaySchema = z
  .object({
    id: entryId,
    groupId: pickId("which animals"),
    eggs: wholeOrBlank("eggs"),
    eggsBroken: wholeOrBlank("broken eggs"),
    deaths: wholeOrBlank("deaths"),
    feedItemId: z.union([z.literal(""), z.string().uuid()]),
    feedQuantity: numberOrBlank,
    feedStage: z.string().trim().max(40),
    avgWeight: numberOrBlank,
    note,
    date: entryDay,
  })
  .refine((v) => !v.feedItemId || (v.feedQuantity ?? 0) > 0, { message: "Enter how much feed.", path: ["feedQuantity"] })
  .refine((v) => v.eggs !== null || v.eggsBroken !== null || v.deaths !== null || v.feedItemId || v.feedStage || v.avgWeight !== null || v.note, {
    message: "Enter at least one number.",
    path: ["eggs"],
  });

export const expenseSchema = z.object({
  id: entryId,
  category: z.string().trim().min(1, "Choose what kind of spending.").max(60),
  description: z.string().trim().min(1, "Say what it was for.").max(200),
  amount: nairaField.refine((k) => k > 0, "Must be more than 0."),
  note,
  date: entryDay.optional(),
});

export const adHocTaskSchema = z.object({
  id: entryId,
  title: z.string().trim().min(1, "Say what you did.").max(200),
  date: entryDay.optional(),
});

export const newItemSchema = z.object({
  name: z.string().trim().min(1, "Enter the item's name.").max(80),
  unit: z.string().trim().min(1, "Enter the unit, like bags or litres.").max(40),
  reorderLevel: z
    .string()
    .trim()
    .regex(/^\d*(\.\d{1,3})?$/, "Enter a number.")
    .transform((s) => (s === "" ? 0 : Number(s))),
});

export const newProductSchema = z.object({
  name: z.string().trim().min(1, "Enter the product's name.").max(80),
  unit: z.string().trim().min(1, "Enter how it is sold, like crate or kg.").max(40),
  price: nairaField,
});

// ---------------------------------------------------------------------------
// Owner / manager edits
// ---------------------------------------------------------------------------

/** A count of what is physically there; 0 is allowed. */
export const stockCountSchema = z.object({
  counted: z
    .string()
    .trim()
    .min(1, "Enter how many you counted.")
    .regex(/^\d+(\.\d{1,3})?$/, "Enter a number, like 40 or 12.5.")
    .transform(Number),
  note: z.string().trim().max(500).optional(),
});

const optionalDate = z
  .string()
  .trim()
  .refine((s) => s === "" || /^\d{4}-\d{2}-\d{2}$/.test(s), "Pick a date.")
  .optional();
const optionalNumber = (msg: string) =>
  z
    .string()
    .trim()
    .refine((s) => s === "" || /^\d+(\.\d{1,2})?$/.test(s), msg)
    .optional();

export const fieldSchema = z
  .object({
    name: z.string().trim().min(1, "Give the field a name or code, like A1.").max(60),
    crop: z.string().trim().max(80).optional(),
    area: optionalNumber("Enter the size in hectares, like 4.2."),
    stage: z.enum(["growing", "ready", "fallow", "attention"]),
    plantedOn: optionalDate,
    harvestOn: optionalDate,
    issue: z.string().trim().max(300).optional(),
  })
  .refine((f) => !f.plantedOn || !f.harvestOn || f.plantedOn <= f.harvestOn, {
    message: "Harvest should be after planting.",
    path: ["harvestOn"],
  });

export const workLogSchema = z.object({
  title: z.string().trim().min(1, "Say what was done.").max(200),
});

export const livestockSchema = z.object({
  name: z.string().trim().min(1, "Give the group a name, like Layer house 1.").max(80),
  kind: z.string().trim().min(1, "Say what animals, like Layers or Goats.").max(60),
  headCount: z.string().trim().regex(/^\d+$/, "Enter a whole number."),
  status: z.enum(["healthy", "watch", "attention"]),
  notes: z.string().trim().max(300).optional(),
  feedStage: z.string().trim().max(40).optional(),
});

const optionalId = z.string().refine((s) => s === "" || /^[0-9a-f-]{36}$/i.test(s)).optional();

export const taskSchema = z.object({
  title: z.string().trim().min(1, "Say what needs doing.").max(200),
  assignedTo: optionalId,
  fieldId: optionalId,
  groupId: optionalId,
  dueDate: z.string().trim().refine((s) => s === "" || /^\d{4}-\d{2}-\d{2}$/.test(s), "Pick a date.").optional(),
  dueTime: z.string().trim().refine((s) => s === "" || /^\d{2}:\d{2}$/.test(s), "Pick a time.").optional(),
  priority: z.enum(["high", "medium", "low"]),
});

/** WCAG contrast of a #RRGGBB colour against white. */
export function contrastWithWhite(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const lum = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  return 1.05 / (lum + 0.05);
}

const hexColour = z.string().trim().refine((s) => s === "" || /^#[0-9a-fA-F]{6}$/.test(s), "Pick a colour.");

export const TIMEZONES = ["Africa/Lagos", "Africa/Accra", "Africa/Nairobi", "Africa/Johannesburg", "Africa/Cairo", "Europe/London"] as const;

export const farmSettingsSchema = z.object({
  name: z.string().trim().min(1, "Enter the farm's name.").max(120),
  logoUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (s) => s === "" || s.startsWith("/") || /^https:\/\/\S+$/.test(s) || s.startsWith(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/logos/`),
      "Use a web address starting with https://",
    ),
  colorPrimary: hexColour.refine((s) => s === "" || contrastWithWhite(s) >= 4.5, "This colour is too light for white text. Pick a darker one."),
  colorAccent: hexColour,
  timezone: z.enum(TIMEZONES),
});

// ---------------------------------------------------------------------------
// Public "Book a demo" form
// ---------------------------------------------------------------------------
export const farmRequestSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name.").max(120),
  farmName: z.string().trim().min(2, "Enter your farm's name.").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
  phone: z
    .string()
    .trim()
    .max(20, "That phone number is too long.")
    .regex(/^[+\d\s()-]+$/, "Use numbers only, like 0803 000 0000.")
    .refine((s) => {
      const n = s.replace(/\D/g, "").length;
      return n >= 10 && n <= 15;
    }, "Enter a phone number with 10 to 15 digits."),
  state: z.enum(NG_STATES, { error: "Choose your state." }),
  city: z.string().trim().max(80),
  farmTypes: z.array(z.enum(FARM_TYPES)).min(1, "Pick at least one.").max(12),
  teamSize: z.union([z.enum(TEAM_SIZES), z.literal("")]),
  colorPrimary: hexColour.refine((s) => s === "" || contrastWithWhite(s) >= 4.5, "This colour is too light for white text. Pick a darker one."),
  colorAccent: hexColour,
  contactVia: z.enum(["whatsapp", "phone", "email"]),
  bestTime: z.string().trim().max(80),
  message: z.string().trim().max(1000, "Keep it under 1,000 characters."),
});

// ---------------------------------------------------------------------------
// Vaccination and medication programs
// ---------------------------------------------------------------------------
const dayOfAge = z.string().trim().regex(/^\d{1,4}$/, "Enter the day of age, like 9.");
const isoDateOrBlank = z.string().trim().refine((s) => s === "" || /^\d{4}-\d{2}-\d{2}$/.test(s), "Pick a date.");
const idOrBlank = z.union([z.literal(""), z.string().uuid()]);

export const programSchema = z.object({ name: z.string().trim().min(1, "Give the program a name.").max(80) });

export const programStepSchema = z
  .object({
    dayFrom: dayOfAge,
    dayTo: z.string().trim().refine((s) => s === "" || /^\d{1,4}$/.test(s), "Enter a day, or leave empty."),
    title: z.string().trim().min(1, "Say what is given, like 1st Gumboro vaccine.").max(120),
    route: z.string().trim().max(40),
    remark: z.string().trim().max(300),
    itemId: idOrBlank,
    kind: z.enum(["vaccine", "medicine", "care"]),
  })
  .refine((v) => v.dayTo === "" || Number(v.dayTo) >= Number(v.dayFrom), { message: "The last day can't be before the first.", path: ["dayTo"] });

export const assignProgramSchema = z
  .object({ programId: idOrBlank, startedOn: isoDateOrBlank })
  .refine((v) => !v.programId || v.startedOn, { message: "Pick the hatch or arrival date.", path: ["startedOn"] });

export const doseSchema = z
  .object({
    id: entryId,
    groupId: z.string().uuid(),
    stepId: z.string().uuid(),
    itemId: idOrBlank,
    quantity: numberOrBlank,
    note,
    date: entryDay,
  })
  .refine((v) => !v.itemId || (v.quantity ?? 0) > 0, { message: "Enter how much was used.", path: ["quantity"] });

// ---------------------------------------------------------------------------
// Salaries
// ---------------------------------------------------------------------------
export const payrollPersonSchema = z
  .object({
    name: z.string().trim().min(1, "Enter the person's name.").max(120),
    jobTitle: z.string().trim().max(80),
    // monthly = fixed salary; as_you_go = paid each time they work (casual labour)
    payType: z.enum(["monthly", "as_you_go"]),
    monthly: z.string().trim(),
    usual: z.string().trim(),
    payDay: z.string().trim(),
    startedOn: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick the start date."),
    userId: z.union([z.literal(""), z.string().uuid()]),
  })
  .superRefine((v, ctx) => {
    if (v.payType === "monthly") {
      const k = parseKobo(v.monthly);
      if (k === null || k <= 0) ctx.addIssue({ code: "custom", path: ["monthly"], message: "Enter the monthly salary." });
      if (!/^([1-9]|[12]\d|3[01])$/.test(v.payDay)) ctx.addIssue({ code: "custom", path: ["payDay"], message: "Pick a day from 1 to 31." });
    } else if (v.usual && (parseKobo(v.usual) ?? 0) <= 0) {
      ctx.addIssue({ code: "custom", path: ["usual"], message: "Enter an amount in naira, like 5000." });
    }
  })
  .transform((v) => ({
    ...v,
    monthly: v.payType === "monthly" ? (parseKobo(v.monthly) as number) : 0,
    usual: v.payType === "as_you_go" && v.usual ? (parseKobo(v.usual) as number) : null,
    payDay: v.payType === "monthly" ? v.payDay : "28",
  }));

export const labourPaymentSchema = z.object({
  id: entryId,
  personId: z.string().uuid(),
  amount: nairaField.refine((k) => k > 0, "Enter the amount paid."),
  paidOn: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick the date paid."),
  forWhat: z.string().trim().max(120),
  method: z.enum(["transfer", "cash", "other"]),
  note: z.string().trim().max(300),
});

export const salaryPaymentSchema = z.object({
  id: entryId,
  personId: z.string().uuid(),
  month: z.string().regex(/^\d{4}-\d{2}$/, "Pick the month."),
  amount: nairaField.refine((k) => k > 0, "Enter the amount paid."),
  paidOn: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick the date paid."),
  method: z.enum(["transfer", "cash", "other"]),
  note: z.string().trim().max(300),
});

// ---------------------------------------------------------------------------
// Rent and lease
// ---------------------------------------------------------------------------
const dayField = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date.");

export const leaseSchema = z
  .object({
    name: z.string().trim().min(1, "What are you renting? For example: Farm land.").max(120),
    landlord: z.string().trim().max(120),
    landlordPhone: z.string().trim().max(30).regex(/^[+\d\s()-]*$/, "Use numbers only, like 0803 000 0000."),
    amount: nairaField.refine((k) => k > 0, "Enter the rent amount."),
    frequency: z.enum(["monthly", "quarterly", "yearly"]),
    startsOn: dayField,
    endsOn: z.union([z.literal(""), dayField]),
    note: z.string().trim().max(500),
  })
  .refine((v) => !v.endsOn || v.endsOn >= v.startsOn, { message: "The end date must be after the start date.", path: ["endsOn"] });

export const leasePaymentSchema = z.object({
  id: entryId,
  leaseId: z.string().uuid(),
  period: dayField,
  amount: nairaField.refine((k) => k > 0, "Enter the amount paid."),
  paidOn: dayField,
  method: z.enum(["transfer", "cash", "other"]),
  note: z.string().trim().max(300),
});

/** A one-off treatment that is not on any schedule (a sick pen). */
export const medicineSchema = z
  .object({
    id: entryId,
    groupId: pickId("which animals"),
    title: z.string().trim().min(1, "Say which medicine.").max(120),
    reason: z.string().trim().max(200),
    itemId: idOrBlank,
    quantity: numberOrBlank,
    note,
    date: entryDay,
  })
  .refine((v) => !v.itemId || (v.quantity ?? 0) > 0, { message: "Enter how much was used.", path: ["quantity"] });
