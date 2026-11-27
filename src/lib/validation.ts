import { z } from "zod";

// Shared between the browser (instant feedback) and the server (the real check).

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address.");
export const passwordSchema = z.string().min(8, "Use at least 8 characters.").max(72, "That password is too long.");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});

export const signupSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name.").max(80),
  email: emailSchema,
  password: passwordSchema,
});

export const farmNameSchema = z.object({
  name: z.string().trim().min(1, "Enter the farm's name.").max(120),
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
