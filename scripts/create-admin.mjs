// One-time, server-side creation of the single Main Admin.
// Usage (never commit credentials):
//   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='strong-password' \
//   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/create-admin.mjs
import { createClient } from "@supabase/supabase-js";

const { ADMIN_EMAIL, ADMIN_PASSWORD, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD || !NEXT_PUBLIC_SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error("Missing ADMIN_EMAIL, ADMIN_PASSWORD, NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
if (ADMIN_PASSWORD.length < 12) {
  console.error("ADMIN_PASSWORD must be at least 12 characters");
  process.exit(1);
}

const db = createClient(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data: existing, error: e1 } = await db.from("profiles").select("id").eq("role", "admin").maybeSingle();
if (e1) throw e1;
if (existing) {
  console.error("A Main Admin already exists. Version 1 allows exactly one. Aborting.");
  process.exit(1);
}

const { data: created, error: e2 } = await db.auth.admin.createUser({
  email: ADMIN_EMAIL,
  password: ADMIN_PASSWORD,
  email_confirm: true,
  user_metadata: { full_name: "Main Admin" },
});
if (e2) throw e2;

const { error: e3 } = await db.from("profiles").update({ role: "admin" }).eq("id", created.user.id);
if (e3) throw e3;

await db.from("admin_logs").insert({
  admin_id: created.user.id, action: "admin.bootstrap", entity_type: "profile", entity_id: created.user.id,
});
console.log(`Main Admin created: ${ADMIN_EMAIL}`);
