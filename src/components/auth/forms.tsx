"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "./submit-button";
import { FormAlert } from "./form-alert";
import type { FormState } from "@/schemas/auth";
import { forgotPasswordAction, loginAction, registerAction, resetPasswordAction } from "@/app/(auth)/actions";
import { updateProfileAction } from "@/app/dashboard/profile/actions";

const initial: FormState = {};

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(loginAction, initial);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormAlert state={state} />
      <input type="hidden" name="next" value={next ?? ""} />
      <Input label="ইমেইল" name="email" type="email" autoComplete="email" error={fe.email} required />
      <Input label="পাসওয়ার্ড" name="password" type="password" autoComplete="current-password" error={fe.password} required />
      <div className="text-right text-sm">
        <Link href="/forgot-password" className="text-jade underline">পাসওয়ার্ড ভুলে গেছেন?</Link>
      </div>
      <SubmitButton>লগইন করুন</SubmitButton>
    </form>
  );
}

export function RegisterForm() {
  const [state, action] = useActionState(registerAction, initial);
  const fe = state.fieldErrors ?? {};
  if (state.message) return <FormAlert state={state} />;
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormAlert state={state} />
      <Input label="পূর্ণ নাম" name="fullName" autoComplete="name" error={fe.fullName} required />
      <Input label="ইমেইল" name="email" type="email" autoComplete="email" error={fe.email} required />
      <Input label="মোবাইল নম্বর (ঐচ্ছিক)" name="phone" type="tel" autoComplete="tel" placeholder="01712345678" error={fe.phone} />
      <Input label="পাসওয়ার্ড" name="password" type="password" autoComplete="new-password" error={fe.password} required />
      <Input label="পাসওয়ার্ড আবার দিন" name="confirmPassword" type="password" autoComplete="new-password" error={fe.confirmPassword} required />
      <SubmitButton>অ্যাকাউন্ট তৈরি করুন</SubmitButton>
    </form>
  );
}

export function ForgotForm() {
  const [state, action] = useActionState(forgotPasswordAction, initial);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormAlert state={state} />
      <Input label="ইমেইল" name="email" type="email" autoComplete="email" error={fe.email} required />
      <SubmitButton>রিসেট লিংক পাঠান</SubmitButton>
    </form>
  );
}

export function ResetForm() {
  const [state, action] = useActionState(resetPasswordAction, initial);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormAlert state={state} />
      <Input label="নতুন পাসওয়ার্ড" name="password" type="password" autoComplete="new-password" error={fe.password} required />
      <Input label="পাসওয়ার্ড আবার দিন" name="confirmPassword" type="password" autoComplete="new-password" error={fe.confirmPassword} required />
      <SubmitButton>পাসওয়ার্ড বদলান</SubmitButton>
    </form>
  );
}

export function ProfileForm({ fullName, phone, email }: { fullName: string; phone: string; email: string }) {
  const [state, action] = useActionState(updateProfileAction, initial);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormAlert state={state} />
      <Input label="ইমেইল" value={email} readOnly disabled />
      <Input label="পূর্ণ নাম" name="fullName" defaultValue={fullName} error={fe.fullName} required />
      <Input label="মোবাইল নম্বর" name="phone" type="tel" defaultValue={phone} placeholder="01712345678" error={fe.phone} />
      <SubmitButton pendingText="সংরক্ষণ হচ্ছে…">সংরক্ষণ করুন</SubmitButton>
    </form>
  );
}
