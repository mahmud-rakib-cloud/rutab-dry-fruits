import { Container } from "@/components/ui/container";
import { ButtonLink } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

// Phase 1 placeholder: proves the design system. The real homepage is built in Phase 4.
export default function Home() {
  return (
    <>
      <section className="bg-forest text-cream">
        <Container className="py-16 sm:py-24">
          <Badge>Phase 1 – ডিজাইন সিস্টেম</Badge>
          <h1 className="mt-5 max-w-3xl text-4xl sm:text-5xl">
            ঢাবির স্বপ্ন, সঠিক প্রস্তুতিতে সত্যি হোক
          </h1>
          <p className="mt-5 max-w-xl text-lg text-cream/80">
            রেকর্ডেড ক্লাস, নোট ও প্রগ্রেস ট্র্যাকিং — সব এক জায়গায়।
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/courses" size="lg">কোর্স দেখুন</ButtonLink>
            <ButtonLink href="/demo" size="lg" variant="ghost" className="text-cream hover:bg-cream/10">
              ফ্রি ডেমো ক্লাস
            </ButtonLink>
          </div>
        </Container>
      </section>

      <Container className="mt-12 grid gap-6 md:grid-cols-2">
        <Card>
          <h2 className="text-xl">কম্পোনেন্ট প্রিভিউ</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge tone="gold">Active</Badge>
            <Badge tone="jade">Published</Badge>
            <Badge tone="muted">Pending</Badge>
          </div>
        </Card>
        <Card>
          <Input label="ইমেইল" type="email" placeholder="you@example.com" />
        </Card>
      </Container>
    </>
  );
}
