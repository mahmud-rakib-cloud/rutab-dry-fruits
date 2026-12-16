import Link from "next/link";
import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "লগইন" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  return (
    <AuthCard
      title="লগইন"
      subtitle="আপনার অ্যাকাউন্টে প্রবেশ করুন"
      footer={<>নতুন? <Link href="/register" className="font-semibold text-jade underline">অ্যাকাউন্ট তৈরি করুন</Link></>}
    >
      {error === "link" && (
        <p role="alert" className="mb-4 rounded-control border border-red-700/30 bg-red-50 px-3 py-2 text-sm text-red-800">
          লিংকটি সঠিক নয় বা মেয়াদ শেষ হয়েছে। আবার চেষ্টা করুন।
        </p>
      )}
      <LoginForm next={next} />
    </AuthCard>
  );
}
