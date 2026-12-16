import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-panel border border-forest/12 bg-paper p-6", className)}
      {...props}
    />
  );
}

export function Badge({
  tone = "gold",
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: "gold" | "jade" | "muted" }) {
  const tones = {
    gold: "bg-gold/25 text-gold-dark",
    jade: "bg-jade/15 text-jade",
    muted: "bg-forest/10 text-ink-soft",
  };
  return (
    <span
      className={cn("inline-flex rounded-full px-3 py-0.5 text-sm font-semibold", tones[tone], className)}
      {...props}
    />
  );
}
