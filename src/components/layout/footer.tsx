import Link from "next/link";
import { site } from "@/lib/site";
import { Container } from "@/components/ui/container";
import { Logo } from "./logo";

export function Footer() {
  return (
    <footer className="mt-24 bg-forest text-cream">
      <Container className="grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-3">
          <Logo light />
          <p className="max-w-sm text-cream/75">{site.tagline}</p>
        </div>
        <nav aria-label="দ্রুত লিংক">
          <h2 className="mb-3 text-base text-gold">দ্রুত লিংক</h2>
          <ul className="space-y-1.5">
            {site.nav.map((i) => (
              <li key={i.href}>
                <Link href={i.href} className="text-cream/80 hover:text-cream">{i.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="আইনি">
          <h2 className="mb-3 text-base text-gold">নীতিমালা</h2>
          <ul className="space-y-1.5">
            {site.legal.map((i) => (
              <li key={i.href}>
                <Link href={i.href} className="text-cream/80 hover:text-cream">{i.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
      <div className="border-t border-cream/15 py-5 text-center text-sm text-cream/60">
        © {new Date().getFullYear()} Mission ঢাবি। সর্বস্বত্ব সংরক্ষিত।
      </div>
    </footer>
  );
}
