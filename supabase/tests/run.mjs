// Runs every migration against an in-process Postgres (PGlite) and verifies security rules.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const db = new PGlite();
await db.exec(readFileSync(join(here, "stub-supabase.sql"), "utf8"));
const migDir = join(here, "..", "migrations");
for (const f of readdirSync(migDir).sort()) await db.exec(readFileSync(join(migDir, f), "utf8"));

const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const [ADMIN, ALICE, BOB] = [id(1), id(2), id(3)];
const [C1, C2, C3] = [id(11), id(12), id(13)];
const L = (n) => id(100 + n);

// ---- seed as superuser
await db.exec(`
 insert into auth.users (id,email,raw_user_meta_data) values
  ('${ADMIN}','admin@x.test','{"full_name":"Admin"}'),
  ('${ALICE}','alice@x.test','{"full_name":"Alice","role":"admin"}'),
  ('${BOB}','bob@x.test','{"full_name":"Bob"}');
 update public.profiles set role='admin' where id='${ADMIN}';
 insert into public.courses (id,slug,title,price_paisa,discount_price_paisa,status) values
  ('${C1}','du-a','Course A',500000,400000,'published'),
  ('${C2}','du-b','Course B',300000,null,'published'),
  ('${C3}','du-draft','Draft Course',100000,null,'draft');
 insert into public.lessons (id,course_id,title,position,video_id,is_demo,is_published) values
  ('${L(1)}','${C1}','Demo lesson',1,'vid-1',true,true),
  ('${L(2)}','${C1}','Paid lesson',2,'vid-2',false,true),
  ('${L(3)}','${C1}','Unpublished lesson',3,'vid-3',false,false),
  ('${L(4)}','${C2}','Paid B lesson',1,'vid-4',false,true),
  ('${L(5)}','${C3}','Lesson in draft course',1,'vid-5',true,true);
`);

// ---- harness
let pass = 0, fail = 0;
async function as(role, uid, fn) {
  await db.exec(`set role ${role}; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false);`);
  try { return await fn(); } finally { await db.exec(`reset role; select set_config('request.jwt.claim.sub','',false);`); }
}
async function check(name, fn) {
  try { await fn(); pass++; console.log("  ok   ", name); }
  catch (e) { fail++; console.log("  FAIL ", name, "\n        ", e.message); }
}
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m ?? ""} expected ${JSON.stringify(b)} got ${JSON.stringify(a)}`); };
async function denied(promise, label) {
  try { await promise; } catch { return; }
  throw new Error(`expected to be denied: ${label}`);
}
const q = async (sql) => (await db.query(sql)).rows;
const canAccess = async (u, l) => (await q(`select public.can_access_lesson('${u}','${l}') as ok`))[0].ok;
async function setEnrollment(user, course, status, startsExpr = "now() - interval '1 day'", expiresExpr = "null") {
  await db.exec(`delete from public.enrollments where user_id='${user}' and course_id='${course}';
    insert into public.enrollments (user_id,course_id,status,starts_at,expires_at) values ('${user}','${course}','${status}',${startsExpr},${expiresExpr});`);
}

console.log("Auth & roles");
await check("signup always creates a student, even if metadata says admin", async () => {
  eq((await q(`select role from public.profiles where id='${ALICE}'`))[0].role, "student");
});
await check("second admin is rejected (single Main Admin in v1)", async () => {
  await denied(db.exec(`update public.profiles set role='admin' where id='${BOB}'`), "second admin");
});
await check("student cannot change own role", async () => {
  await as("authenticated", ALICE, () => denied(db.exec(`update public.profiles set role='admin' where id='${ALICE}'`), "role update"));
});
await check("student can update own name/phone", async () => {
  await as("authenticated", ALICE, () => db.exec(`update public.profiles set full_name='Alice R', phone='+8801700000000' where id='${ALICE}'`));
});

console.log("Public access (visitor)");
await check("visitor sees only published courses", async () => {
  const r = await as("anon", null, () => q(`select slug from public.courses order by slug`));
  eq(r.map((x) => x.slug), ["du-a", "du-b"]);
});
await check("visitor sees lesson metadata of published courses only", async () => {
  const r = await as("anon", null, () => q(`select id from public.lessons order by position, title`));
  eq(r.length, 3); // L1, L2, L4 (L3 unpublished, L5 in draft course)
});
await check("visitor cannot read video_id / notes_path", async () => {
  await as("anon", null, () => denied(q(`select video_id from public.lessons`), "video_id"));
  await as("anon", null, () => denied(q(`select * from public.lessons`), "select *"));
  await as("anon", null, () => denied(q(`select notes_path from public.lessons`), "notes_path"));
});
await check("visitor can access demo lesson", async () => eq(await canAccess(ALICE, L(1)), true));
await check("visitor wrapper: demo true, paid false", async () => {
  eq((await as("anon", null, () => q(`select public.current_user_can_access_lesson('${L(1)}') ok`)))[0].ok, true);
  eq((await as("anon", null, () => q(`select public.current_user_can_access_lesson('${L(2)}') ok`)))[0].ok, false);
});
await check("browser roles cannot call can_access_lesson directly", async () => {
  await as("authenticated", ALICE, () => denied(q(`select public.can_access_lesson('${BOB}','${L(2)}')`), "direct call"));
});
await check("demo lesson inside a draft course is not accessible", async () => eq(await canAccess(ALICE, L(5)), false));
await check("sixth demo lesson is rejected", async () => {
  await db.exec(`insert into public.lessons (course_id,title,position,is_demo,is_published) values
    ('${C2}','d2',2,true,true),('${C2}','d3',3,true,true),('${C2}','d4',4,true,true);`); // seed has 2 demos -> now exactly 5
  await denied(db.exec(`insert into public.lessons (course_id,title,position,is_demo) values ('${C2}','d6',6,true)`), "6th demo");
  await db.exec(`delete from public.lessons where course_id='${C2}' and position between 2 and 4`);
});

console.log("Enrollment lock/unlock rules");
await check("no enrollment -> paid lesson blocked", async () => { await db.exec(`delete from public.enrollments`); eq(await canAccess(ALICE, L(2)), false); });
await check("pending enrollment blocks", async () => { await setEnrollment(ALICE, C1, "pending", "null"); eq(await canAccess(ALICE, L(2)), false); });
await check("active enrollment unlocks correct course", async () => { await setEnrollment(ALICE, C1, "active"); eq(await canAccess(ALICE, L(2)), true); });
await check("active enrollment of course A does not unlock course B", async () => eq(await canAccess(ALICE, L(4)), false));
await check("other student is not unlocked", async () => eq(await canAccess(BOB, L(2)), false));
await check("unpublished lesson blocked even when active", async () => eq(await canAccess(ALICE, L(3)), false));
await check("suspended blocks", async () => { await setEnrollment(ALICE, C1, "suspended"); eq(await canAccess(ALICE, L(2)), false); });
await check("revoked blocks", async () => { await setEnrollment(ALICE, C1, "revoked"); eq(await canAccess(ALICE, L(2)), false); });
await check("active but past expiry blocks (time check, no cron needed)", async () => {
  await setEnrollment(ALICE, C1, "active", "now() - interval '10 days'", "now() - interval '1 day'");
  eq(await canAccess(ALICE, L(2)), false);
});
await check("active with future start date blocks until start", async () => {
  await setEnrollment(ALICE, C1, "active", "now() + interval '1 day'");
  eq(await canAccess(ALICE, L(2)), false);
});
await check("expire_enrollments marks overdue as expired", async () => {
  await setEnrollment(ALICE, C1, "active", "now() - interval '10 days'", "now() - interval '1 day'");
  eq((await q(`select public.expire_enrollments() n`))[0].n, 1);
  eq((await q(`select status from public.enrollments where user_id='${ALICE}'`))[0].status, "expired");
});
await check("active enrollment requires a start date", async () => {
  await denied(db.exec(`insert into public.enrollments (user_id,course_id,status) values ('${BOB}','${C2}','active')`), "active w/o start");
});
await check("duplicate enrollment for same student+course rejected", async () => {
  await setEnrollment(ALICE, C1, "pending", "null");
  await denied(db.exec(`insert into public.enrollments (user_id,course_id) values ('${ALICE}','${C1}')`), "dup enrollment");
});

console.log("Student data isolation");
await setEnrollment(ALICE, C1, "active");
await setEnrollment(BOB, C2, "pending", "null");
await db.exec(`
 insert into public.orders (id,user_id,course_id,amount_paisa,status) values ('${id(21)}','${ALICE}','${C1}',400000,'paid'),('${id(22)}','${BOB}','${C2}',300000,'pending');
 insert into public.payments (order_id,provider,tran_id,gateway_ref,amount_paisa,status,verified_at,raw_response) values
  ('${id(21)}','sslcommerz','T-1','V-1',400000,'succeeded',now(),'{"secret":"x"}');
 insert into public.support_tickets (user_id,subject,message) values ('${BOB}','Bob ticket','hello');
 insert into public.notifications (user_id,type,title) values ('${BOB}','registration','welcome');
`);
await check("student sees only own profile/orders/enrollments/tickets/notifications", async () => {
  await as("authenticated", ALICE, async () => {
    eq((await q(`select id from public.profiles`)).length, 1);
    eq((await q(`select id from public.orders`)).map((r) => r.id), [id(21)]);
    eq((await q(`select user_id from public.enrollments`)).map((r) => r.user_id), [ALICE]);
    eq((await q(`select id from public.support_tickets`)).length, 0);
    eq((await q(`select id from public.notifications`)).length, 0);
  });
});
await check("student can read own payment but not raw_response", async () => {
  await as("authenticated", ALICE, async () => {
    eq((await q(`select tran_id from public.payments`)).length, 1);
    await denied(q(`select raw_response from public.payments`), "raw_response");
  });
});
await check("student cannot see another student's payment", async () => {
  await as("authenticated", BOB, async () => eq((await q(`select tran_id from public.payments`)).length, 0));
});
await check("student cannot change own enrollment status or create enrollments", async () => {
  await as("authenticated", ALICE, async () => {
    await denied(db.exec(`update public.enrollments set status='active' where user_id='${ALICE}'`), "enrollment update");
    await denied(db.exec(`insert into public.enrollments (user_id,course_id,status,starts_at) values ('${ALICE}','${C2}','active',now())`), "enrollment insert");
  });
});
await check("student cannot create orders or payments (server computes price)", async () => {
  await as("authenticated", ALICE, async () => {
    await denied(db.exec(`insert into public.orders (user_id,course_id,amount_paisa) values ('${ALICE}','${C2}',1)`), "order insert");
    await denied(db.exec(`insert into public.payments (order_id,provider,tran_id,amount_paisa) values ('${id(21)}','x','y',1)`), "payment insert");
  });
});
await check("student cannot edit courses or lessons", async () => {
  await as("authenticated", ALICE, async () => {
    await denied(db.exec(`update public.courses set price_paisa=0`), "course update");
    await denied(db.exec(`insert into public.lessons (course_id,title,position) values ('${C1}','x',9)`), "lesson insert");
  });
});
await check("student can mark own notification read but not others", async () => {
  await as("authenticated", BOB, async () => {
    await db.exec(`update public.notifications set read_at=now()`);
    await denied(db.exec(`update public.notifications set title='x'`), "title update");
  });
});
await check("tickets: create own as open; cannot impersonate or self-reply", async () => {
  await as("authenticated", ALICE, async () => {
    await db.exec(`insert into public.support_tickets (user_id,subject,message) values ('${ALICE}','Help me','please')`);
    await denied(db.exec(`insert into public.support_tickets (user_id,subject,message) values ('${BOB}','Fake','x y z')`), "impersonation");
    await denied(db.exec(`insert into public.support_tickets (user_id,subject,message,admin_reply) values ('${ALICE}','Hi','msg msg','fake reply')`), "admin_reply");
  });
});
await check("admin can read everything", async () => {
  await as("authenticated", ADMIN, async () => {
    eq((await q(`select id from public.profiles`)).length, 3);
    eq((await q(`select id from public.orders`)).length, 2);
    eq((await q(`select id from public.courses`)).length, 3);
  });
});

console.log("Progress");
await check("student can record progress on accessible lessons only", async () => {
  await as("authenticated", ALICE, async () => {
    await db.exec(`insert into public.lesson_progress (user_id,lesson_id,completed) values ('${ALICE}','${L(2)}',true)`);
    await denied(db.exec(`insert into public.lesson_progress (user_id,lesson_id) values ('${ALICE}','${L(4)}')`), "locked lesson");
    await denied(db.exec(`insert into public.lesson_progress (user_id,lesson_id) values ('${BOB}','${L(1)}')`), "other user");
  });
});

console.log("Payments & orders integrity");
await check("duplicate gateway transaction rejected", async () => {
  await denied(db.exec(`insert into public.payments (order_id,provider,tran_id,amount_paisa) values ('${id(22)}','sslcommerz','T-1',300000)`), "dup tran_id");
  await denied(db.exec(`insert into public.payments (order_id,provider,tran_id,gateway_ref,amount_paisa) values ('${id(22)}','sslcommerz','T-2','V-1',300000)`), "dup gateway_ref");
});
await check("payment cannot be 'succeeded' without server verification", async () => {
  await denied(db.exec(`insert into public.payments (order_id,provider,tran_id,amount_paisa,status) values ('${id(22)}','sslcommerz','T-3',300000,'succeeded')`), "unverified success");
});
await check("only one pending order per student+course", async () => {
  await denied(db.exec(`insert into public.orders (user_id,course_id,amount_paisa) values ('${BOB}','${C2}',300000)`), "dup pending order");
});
await check("discount above price rejected; negative money rejected", async () => {
  await denied(db.exec(`insert into public.courses (slug,title,price_paisa,discount_price_paisa) values ('bad','Bad course',100,200)`), "discount>price");
  await denied(db.exec(`insert into public.courses (slug,title,price_paisa) values ('neg','Neg course',-1)`), "negative");
});

console.log("Audit log");
await check("admin_logs is append-only", async () => {
  await db.exec(`insert into public.admin_logs (admin_id,action,entity_type) values ('${ADMIN}','test','course')`);
  await denied(db.exec(`update public.admin_logs set action='tampered'`), "update");
  await denied(db.exec(`delete from public.admin_logs`), "delete");
});
await check("students cannot read admin logs", async () => {
  await as("authenticated", ALICE, async () => eq((await q(`select id from public.admin_logs`)).length, 0));
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
