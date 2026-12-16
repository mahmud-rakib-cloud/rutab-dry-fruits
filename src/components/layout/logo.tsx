import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className, light }: { className?: string; light?: boolean }) {
  return (
    <Link href="/" className={cn("inline-flex items-center gap-2.5", className)} aria-label="Mission ঢাবি – হোম">
      <span
        aria-hidden
        className="grid size-9 place-items-center rounded-control bg-gold font-display text-lg font-bold text-forest"
      >
        ঢা
      </span>
      <span className={cn("font-display text-xl font-bold", light ? "text-cream" : "text-forest")}>
        Mission ঢাবি
      </span>
    </Link>
  );
}
