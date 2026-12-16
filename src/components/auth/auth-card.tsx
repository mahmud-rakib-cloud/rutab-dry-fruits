import { Container } from "@/components/ui/container";

export function AuthCard({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <Container className="grid min-h-[70vh] place-items-center py-12">
      <div className="w-full max-w-md rounded-panel border border-forest/12 bg-paper p-6 sm:p-8">
        <h1 className="text-2xl">{title}</h1>
        {subtitle && <p className="mt-1 text-ink-soft">{subtitle}</p>}
        <div className="mt-6">{children}</div>
        {footer && <div className="mt-6 border-t border-forest/10 pt-4 text-center text-sm text-ink-soft">{footer}</div>}
      </div>
    </Container>
  );
}
