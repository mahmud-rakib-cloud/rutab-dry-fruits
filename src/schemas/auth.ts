import { z } from "zod";

const email = z.string().trim().toLowerCase().min(1, "ইমেইল দিন").email("সঠিক ইমেইল দিন").max(254);

const password = z
  .string()
  .min(8, "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে")
  .max(72, "পাসওয়ার্ড সর্বোচ্চ ৭২ অক্ষরের হতে পারে")
  .regex(/[A-Za-z]/, "পাসওয়ার্ডে অন্তত একটি ইংরেজি অক্ষর থাকতে হবে")
  .regex(/[0-9]/, "পাসওয়ার্ডে অন্তত একটি সংখ্যা থাকতে হবে");

/** Accepts 01XXXXXXXXX, 8801XXXXXXXXX, +8801XXXXXXXXX; stores +8801XXXXXXXXX. Empty is allowed. */
export function normalizeBdPhone(input: string): string | null {
  const v = input.replace(/[\s-]/g, "");
  if (v === "") return "";
  const m = v.match(/^(?:\+?88)?(01[3-9][0-9]{8})$/);
  return m ? `+88${m[1]}` : null;
}

const phone = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const n = normalizeBdPhone(v);
    if (n === null) {
      ctx.addIssue({ code: "custom", message: "সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন 01712345678)" });
      return z.NEVER;
    }
    return n;
  });

const fullName = z.string().trim().min(2, "নাম কমপক্ষে ২ অক্ষরের হতে হবে").max(120, "নাম অনেক বড়");

export const registerSchema = z
  .object({ fullName, email, phone, password, confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "পাসওয়ার্ড দুটি মিলছে না" });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "পাসওয়ার্ড দিন").max(72),
  next: z.string().max(500).optional(),
});

export const forgotSchema = z.object({ email });

export const resetSchema = z
  .object({ password, confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "পাসওয়ার্ড দুটি মিলছে না" });

export const profileSchema = z.object({ fullName, phone });

export type FormState = { error?: string; message?: string; fieldErrors?: Record<string, string> };

export function toFieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const k = String(issue.path[0] ?? "form");
    if (!out[k]) out[k] = issue.message;
  }
  return out;
}
