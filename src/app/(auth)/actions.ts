"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/env";
import { ipFromHeaders, rateLimit } from "@/lib/rate-limit";
import { safeNext } from "@/lib/auth/routes";
import {
  forgotSchema, loginSchema, registerSchema, resetSchema, toFieldErrors, type FormState,
} from "@/schemas/auth";

const HOUR = 60 * 60 * 1000;
const TOO_MANY: FormState = { error: "অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।" };
const raw = (fd: FormData) => Object.fromEntries(fd) as Record<string, string>;
const ip = async () => ipFromHeaders(await headers());

export async function registerAction(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse(raw(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  if (!rateLimit(`register:${await ip()}`, 5, HOUR).ok) return TOO_MANY;

  const { fullName, email, phone, password } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName }, emailRedirectTo: `${siteUrl()}/auth/confirm?next=/dashboard` },
  });
  if (error) return { error: "রেজিস্ট্রেশন সম্পন্ন করা যায়নি। তথ্য যাচাই করে আবার চেষ্টা করুন।" };

  // A repeated signup for an existing email returns a user with no identities: say nothing different (no enumeration).
  const isNew = !!data.user && (data.user.identities?.length ?? 0) > 0;
  if (isNew && data.user) {
    try {
      const admin = createAdminClient();
      if (phone) await admin.from("profiles").update({ phone }).eq("id", data.user.id);
      await admin.from("notifications").insert({
        user_id: data.user.id,
        type: "registration",
        title: "Mission ঢাবি-তে স্বাগতম!",
        body: "আপনার রেজিস্ট্রেশন সফল হয়েছে। ইমেইল ভেরিফাই করে লগইন করুন।",
      });
    } catch {
      // Profile extras are best-effort; the account itself is already created.
    }
  }
  return { message: "আপনার ইমেইলে একটি ভেরিফিকেশন লিংক পাঠানো হয়েছে। লিংকে ক্লিক করে অ্যাকাউন্ট চালু করুন।" };
}

export async function loginAction(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(raw(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const { email, password, next } = parsed.data;
  if (!rateLimit(`login:${await ip()}:${email}`, 8, 15 * 60 * 1000).ok) return TOO_MANY;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    if (error?.code === "email_not_confirmed") return { error: "আগে ইমেইল ভেরিফাই করুন। আপনার ইনবক্স (ও স্প্যাম) দেখুন।" };
    return { error: "ইমেইল বা পাসওয়ার্ড সঠিক নয়।" };
  }
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  redirect(safeNext(next, profile?.role === "admin" ? "/admin" : "/dashboard"));
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function forgotPasswordAction(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = forgotSchema.safeParse(raw(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  if (!rateLimit(`forgot:${await ip()}`, 5, HOUR).ok) return TOO_MANY;

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo: `${siteUrl()}/auth/confirm?next=/reset-password` });
  // Same answer whether or not the account exists.
  return { message: "ইমেইলটি নিবন্ধিত থাকলে পাসওয়ার্ড রিসেটের লিংক পাঠানো হয়েছে।" };
}

export async function resetPasswordAction(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = resetSchema.safeParse(raw(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "রিসেট লিংকের মেয়াদ শেষ হয়েছে। নতুন লিংক চেয়ে নিন।" };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: "পাসওয়ার্ড বদলানো যায়নি। আবার চেষ্টা করুন।" };
  redirect("/dashboard");
}
