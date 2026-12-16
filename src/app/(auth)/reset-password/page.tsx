import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { ResetForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "নতুন পাসওয়ার্ড" };

export default function ResetPage() {
  return (
    <AuthCard title="নতুন পাসওয়ার্ড দিন">
      <ResetForm />
    </AuthCard>
  );
}
