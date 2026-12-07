"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { HEADER_NAV, JOIN_LINK } from "./content";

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

/** The floating translucent bar of the landing page; a sheet holds the links on small screens. */
export function LandingHeader() {
  const [open, setOpen] = useState(false);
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
        <OrangeButton href={JOIN_LINK.href} className="ml-auto hidden px-6 sm:inline-flex lg:ml-[clamp(1.5rem,3.8vw,3.4rem)] lg:px-10">
          {JOIN_LINK.label}
        </OrangeButton>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          className="ml-auto flex size-10 items-center justify-center rounded-full text-[#f5f1e8] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-nh-orange sm:ml-0 lg:hidden"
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
          <nav aria-label="Navigation" className="flex flex-col px-4">
            {HEADER_NAV.map((item) => (
              <Link key={item.label} href={item.href} onClick={() => setOpen(false)} className="border-b border-white/10 py-4 font-display text-lg uppercase hover:text-nh-orange">
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-auto p-4">
            <OrangeButton href={JOIN_LINK.href} className="w-full">{JOIN_LINK.label}</OrangeButton>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
