import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";

export default async function DashboardHome() {
  const { profile } = await requireUser();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl">স্বাগতম, {profile.full_name || "শিক্ষার্থী"}</h1>
      <Card>
        <p>আপনার অ্যাকাউন্ট চালু আছে। কোর্স, ভিডিও লেসন, পেমেন্ট ও প্রগ্রেস সেকশন পরবর্তী ধাপগুলোতে যোগ হবে।</p>
      </Card>
    </div>
  );
}
