import Link from "next/link";
import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { ForgotForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "পাসওয়ার্ড রিসেট" };

export default function ForgotPage() {
  return (
    <AuthCard title="পাসওয়ার্ড ভুলে গেছেন?" subtitle="ইমেইল দিন, রিসেটের লিংক পাঠিয়ে দেব" footer={<Link href="/login" className="text-jade underline">লগইনে ফিরে যান</Link>}>
      <ForgotForm />
    </AuthCard>
  );
}
