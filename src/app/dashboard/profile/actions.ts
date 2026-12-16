"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { profileSchema, toFieldErrors, type FormState } from "@/schemas/auth";

export async function updateProfileAction(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "আবার লগইন করুন।" };

  // Runs as the user: RLS + column grants only allow own full_name / phone / avatar_url.
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, phone: parsed.data.phone || null })
    .eq("id", user.id);
  if (error) return { error: "প্রোফাইল সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।" };
  revalidatePath("/dashboard", "layout");
  return { message: "প্রোফাইল আপডেট হয়েছে।" };
}
