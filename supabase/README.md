# Supabase সেটআপ (Phase 2)

## ১. মাইগ্রেশন চালানো
**অপশন A – Supabase CLI (সুপারিশকৃত)**
```bash
npm i -g supabase
supabase login
supabase link --project-ref <আপনার-project-ref>
supabase db push
```
**অপশন B – SQL Editor:** `supabase/migrations/` এর ফাইলগুলো নামের ক্রম অনুযায়ী (0001 → 0004) একটি একটি করে চালান।

## ২. Auth সেটিংস (Dashboard → Authentication)
- Email provider চালু, **Confirm email** চালু।
- Site URL = আপনার সাইটের URL; Redirect URL-এ `/auth/callback` যোগ করুন (Phase 3-এ ব্যবহার হবে)।

## ৩. Main Admin তৈরি (একবারই)
`.env.local` এ Supabase URL ও service role key রাখুন, তারপর:
```bash
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='কমপক্ষে-১২-অক্ষরের-পাসওয়ার্ড' node scripts/create-admin.mjs
```
ডাটাবেসই এক জনের বেশি অ্যাডমিন হতে দেয় না। পাবলিক রেজিস্টার পেজ দিয়ে অ্যাডমিন হওয়া সম্ভব নয়।

## ৪. নিরাপত্তা নিয়ম (সংক্ষেপে)
- ব্রাউজারের `anon`/`authenticated` role শুধু নিজের ডাটা **পড়তে** পারে।
- টাকা, role, enrollment, কোর্স ও লেসনের সব **লেখা** সার্ভারে `service_role` দিয়ে হবে, অ্যাডমিন যাচাইয়ের পরে।
- `lessons.video_id` ও `notes_path` ব্রাউজারকে দেওয়া হয়নি। তাই `select *` ব্যর্থ হবে; সবসময় কলামের নাম লিখে select করতে হবে।
- পেইড লেসন খোলার নিয়ম একটাই জায়গায়: `public.can_access_lesson(user, lesson)`; শুধু সার্ভার কল করতে পারে।
- মেয়াদ শেষ হলে অ্যাক্সেস সাথে সাথেই বন্ধ হয় (সময় যাচাই হয়)। `expire_enrollments()` শুধু স্ট্যাটাস `expired` করে দেয়; Phase 11-এ নির্ধারিত জব হিসেবে চালানো হবে।

## ৫. টেস্ট চালানো (Supabase ছাড়াই)
```bash
npm run db:test
```
এটি PGlite (প্রসেসের ভেতরে Postgres) এ সব মাইগ্রেশন চালিয়ে ৪১টি নিরাপত্তা-নিয়ম যাচাই করে।
