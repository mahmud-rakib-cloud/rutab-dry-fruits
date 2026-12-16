import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { ProfileForm } from "@/components/auth/forms";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "আমার প্রোফাইল" };

export default async function ProfilePage() {
  const { user, profile } = await requireUser("/dashboard/profile");
  return (
    <div className="max-w-lg space-y-4">
      <h1 className="text-2xl">আমার প্রোফাইল</h1>
      <Card>
        <ProfileForm fullName={profile.full_name} phone={profile.phone ?? ""} email={user.email ?? ""} />
      </Card>
    </div>
  );
}
