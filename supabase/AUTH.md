# অথেনটিকেশন সেটআপ (Phase 3)

## ১. `.env.local` (কমিট করবেন না)
```
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...   # শুধু সার্ভার
```

## ২. Supabase Dashboard সেটিংস
Authentication → URL Configuration:
- **Site URL:** আপনার সাইটের URL (লোকালে `http://localhost:3000`)
- **Redirect URLs:** `http://localhost:3000/**` এবং প্রোডাকশন ডোমেইন `/**`

Authentication → Providers → Email: **Confirm email** চালু রাখুন।

## ৩. ইমেইল টেমপ্লেট (Authentication → Email Templates)
**Confirm signup** এর লিংক বদলে দিন:
```
<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard">ইমেইল ভেরিফাই করুন</a>
```
**Reset password** এর লিংক:
```
<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password">পাসওয়ার্ড রিসেট করুন</a>
```

## ৪. কীভাবে কাজ করে
- রেজিস্টার, লগইন, রিসেট: সব Server Action। Zod দিয়ে ইনপুট যাচাই, আর IP/ইমেইল ভিত্তিক রেট লিমিট।
- Role কখনও ফর্ম বা ইউজার মেটাডেটা থেকে আসে না। ডাটাবেস ট্রিগার সবসময় `student` বানায়।
- `/dashboard` ও `/admin`: middleware এ প্রথম গেট, আর লেআউটে `requireUser()` / `requireAdmin()` দিয়ে চূড়ান্ত যাচাই (role ডাটাবেস থেকে)।
- লগইনের পর `next` প্যারামিটার শুধু একই সাইটের রিলেটিভ পাথ হলে মানা হয় (open redirect বন্ধ)।
- রেট লিমিটার এখন সার্ভার ইনস্ট্যান্সের মেমোরিতে চলে। ভার্সেলে বেশি ট্রাফিকে Upstash Redis-এ সরানো উচিত।

## ৫. টেস্ট
```bash
npm test          # স্কিমা, রুট গার্ড, রেট লিমিট
npm run db:test   # ডাটাবেস নিরাপত্তা নিয়ম
```
