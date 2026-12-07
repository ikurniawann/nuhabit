"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, ShoppingBag, X } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useCartCount } from "../../lib/cart-count";
import { useSitePanels } from "../../shell/panels";
import { HEADER_NAV, JOIN_LINK, MORE_NAV } from "./content";

export function Wordmark({ className }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/brand/wordmark-nuhabit-white.png" alt="NUHABIT" width={1200} height={157} className={className} />;
}

export function OrangeButton({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      className={cn("inline-flex h-10 items-center justify-center rounded-full bg-nh-orange px-10 font-display text-sm font-extrabold whitespace-nowrap text-black uppercase transition-colors hover:bg-[#f09a1c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white", className)}
    >
      {children}
    </Link>
  );
}

/** The cart button; it shows only once the cart holds something, so the bar matches the design. */
function CartButton() {
  const panels = useSitePanels();
  const count = useCartCount();
  if (count === 0) return null;
  return (
    <button
      type="button"
      onClick={() => panels.open("cart")}
      aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
      className="relative flex size-10 shrink-0 items-center justify-center rounded-full text-[#f5f1e8] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-nh-orange"
    >
      <ShoppingBag className="size-5" />
      <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-nh-orange px-1 text-[11px] font-bold text-black">
        {count > 99 ? "99+" : count}
      </span>
    </button>
  );
}

/** The floating translucent bar of the site (Website 2026 design); a sheet holds the links on small screens. */
export function LandingHeader({ memberLinked = false }: { memberLinked?: boolean }) {
  const [open, setOpen] = useState(false);
  const account = memberLinked
    ? { href: "/member", label: "Member Area" }
    : { href: "/member/auth/login", label: "Member login" };
  return (
    <header className="fixed inset-x-0 top-0 z-30 px-4 pt-4 md:px-10 md:pt-[21px]">
      <div className="mx-auto flex h-[70px] max-w-[1360px] items-center gap-4 rounded-[5px] bg-nh-panel/50 pr-4 pl-5 backdrop-blur-md lg:pr-9 lg:pl-[21px]">
        <Link href="/" aria-label="NUHABIT, go to the home page" className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-nh-orange">
          <Wordmark className="h-5 w-auto" />
        </Link>
        <nav aria-label="Main navigation" className="ml-auto hidden items-center gap-[clamp(1.25rem,3.4vw,3.125rem)] lg:flex">
          {HEADER_NAV.map((item) => (
            <Link key={item.label} href={item.href} className="py-2 font-display text-base whitespace-nowrap text-[#f5f1e8] uppercase transition-colors hover:text-nh-orange focus-visible:text-nh-orange focus-visible:outline-none">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 lg:ml-[clamp(1rem,2.4vw,2.2rem)]">
          <CartButton />
          <OrangeButton href={JOIN_LINK.href} className="hidden px-6 sm:inline-flex lg:px-10">
            {JOIN_LINK.label}
          </OrangeButton>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          className="flex size-10 items-center justify-center rounded-full text-[#f5f1e8] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-nh-orange sm:ml-0 lg:hidden"
        >
          <Menu className="size-6" />
        </button>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" showCloseButton={false} aria-describedby={undefined} className="border-none bg-nh-night text-nh-paper">
          <SheetHeader className="flex-row items-center justify-between">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <Wordmark className="h-5 w-auto" />
            <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="flex size-10 items-center justify-center rounded-full hover:bg-white/10">
              <X className="size-5" />
            </button>
          </SheetHeader>
          <nav aria-label="Navigation" className="flex flex-col overflow-y-auto px-4">
            {HEADER_NAV.map((item) => (
              <Link key={item.label} href={item.href} onClick={() => setOpen(false)} className="border-b border-white/10 py-4 font-display text-lg uppercase hover:text-nh-orange">
                {item.label}
              </Link>
            ))}
            <ul className="grid grid-cols-2 gap-x-4 pt-4">
              {MORE_NAV.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} onClick={() => setOpen(false)} className="block py-2.5 font-display text-sm text-nh-paper/70 uppercase hover:text-nh-orange">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-auto flex flex-col gap-2 p-4">
            <Link href={account.href} onClick={() => setOpen(false)} className="inline-flex h-10 items-center justify-center rounded-full border border-white/20 font-display text-sm font-bold text-nh-paper uppercase hover:border-nh-orange hover:text-nh-orange">
              {account.label}
            </Link>
            <OrangeButton href={JOIN_LINK.href} className="w-full">{JOIN_LINK.label}</OrangeButton>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
