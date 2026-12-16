import Link from "next/link";
import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { RegisterForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "রেজিস্ট্রেশন" };

export default function RegisterPage() {
  return (
    <AuthCard
      title="অ্যাকাউন্ট তৈরি করুন"
      subtitle="ফ্রি ডেমো ক্লাস দেখুন ও কোর্সে ভর্তি হোন"
      footer={<>আগে থেকেই অ্যাকাউন্ট আছে? <Link href="/login" className="font-semibold text-jade underline">লগইন</Link></>}
    >
      <RegisterForm />
    </AuthCard>
  );
}
