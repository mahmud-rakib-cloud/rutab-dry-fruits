import Link from "next/link";
import { Container } from "@/components/ui/container";
import { requireUser } from "@/lib/auth/session";

const links = [
  { href: "/dashboard", label: "ওভারভিউ" },
  { href: "/dashboard/profile", label: "আমার প্রোফাইল" },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireUser();
  return (
    <Container className="grid gap-8 py-10 lg:grid-cols-[220px_1fr]">
      <aside>
        <p className="mb-3 font-display text-lg">{profile.full_name || "শিক্ষার্থী"}</p>
        <nav aria-label="ড্যাশবোর্ড মেনু">
          <ul className="flex gap-2 overflow-x-auto lg:block lg:space-y-1">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="block whitespace-nowrap rounded-control px-3 py-2 hover:bg-forest/10">{l.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <div>{children}</div>
    </Container>
  );
}
