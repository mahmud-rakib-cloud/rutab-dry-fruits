"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";

type Item = { href: string; label: string };

export function MobileNav({
  items,
  loggedIn,
  homeHref,
  logoutAction,
}: {
  items: readonly Item[];
  loggedIn: boolean;
  homeHref: string;
  logoutAction: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "মেনু বন্ধ করুন" : "মেনু খুলুন"}
        className="grid size-11 place-items-center rounded-control text-cream hover:bg-cream/10"
      >
        {open ? <X /> : <Menu />}
      </button>
      {open && (
        <nav
          id="mobile-menu"
          className="absolute inset-x-0 top-full border-t border-cream/15 bg-forest px-4 py-4"
        >
          <ul className="space-y-1">
            {items.map((i) => (
              <li key={i.href}>
                <Link
                  href={i.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-control px-3 py-2.5 text-cream hover:bg-cream/10"
                >
                  {i.label}
                </Link>
              </li>
            ))}
            {loggedIn ? (
              <li className="flex gap-2 pt-3">
                <Link href={homeHref} onClick={() => setOpen(false)} className="flex-1 rounded-control bg-gold py-2.5 text-center font-semibold text-forest">
                  ড্যাশবোর্ড
                </Link>
                <form action={logoutAction} className="flex-1">
                  <button type="submit" className="w-full rounded-control border border-cream/30 py-2.5 text-center text-cream">লগআউট</button>
                </form>
              </li>
            ) : (
              <li className="flex gap-2 pt-3">
                <Link href="/login" onClick={() => setOpen(false)} className="flex-1 rounded-control border border-cream/30 py-2.5 text-center text-cream">
                  লগইন
                </Link>
                <Link href="/register" onClick={() => setOpen(false)} className="flex-1 rounded-control bg-gold py-2.5 text-center font-semibold text-forest">
                  রেজিস্টার
                </Link>
              </li>
            )}
          </ul>
        </nav>
      )}
    </div>
  );
}
