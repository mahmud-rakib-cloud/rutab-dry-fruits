import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseEnv } from "@/lib/env";

export type Profile = { id: string; full_name: string; phone: string | null; role: "student" | "admin" };

/** Verified user + profile for this request (deduplicated per render). Role always comes from the database. */
export const getCurrentUser = cache(async () => {
  if (!getSupabaseEnv()) return { user: null, profile: null };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { user: null, profile: null };
  const { data } = await supabase.from("profiles").select("id, full_name, phone, role").eq("id", user.id).maybeSingle();
  return { user, profile: (data as Profile | null) ?? null };
});

export async function requireUser(nextPath = "/dashboard") {
  const { user, profile } = await getCurrentUser();
  if (!user || !profile) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return { user, profile };
}

export async function requireAdmin() {
  const ctx = await requireUser("/admin");
  if (ctx.profile.role !== "admin") redirect("/dashboard");
  return ctx;
}
