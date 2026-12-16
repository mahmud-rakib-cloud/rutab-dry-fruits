import { Container } from "@/components/ui/container";
import { requireAdmin } from "@/lib/auth/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <Container className="py-10">{children}</Container>;
}
