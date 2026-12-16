import Link from "next/link";
import { site } from "@/lib/site";
import { Container } from "@/components/ui/container";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";

export function Header() {
  return (
    <header className="sticky top-0 z-40 bg-forest">
      <Container className="relative flex h-16 items-center justify-between">
        <Logo light />
        <nav aria-label="প্রধান মেনু" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {site.nav.map((i) => (
              <li key={i.href}>
                <Link href={i.href} className="rounded-control px-3 py-2 text-cream/90 hover:bg-cream/10 hover:text-cream">
                  {i.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          <Link href="/login" className="rounded-control px-4 py-2 text-cream hover:bg-cream/10">
            লগইন
          </Link>
          <ButtonLink href="/register">রেজিস্টার</ButtonLink>
        </div>
        <MobileNav items={site.nav} />
      </Container>
    </header>
  );
}
