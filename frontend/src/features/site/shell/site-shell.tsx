"use client";

import { useEffect, type ReactNode } from "react";
import { SitePanelsProvider } from "./panels";
import { LandingFooter } from "../components/landing/landing-footer";
import { LandingHeader } from "../components/landing/landing-header";
import type { FooterContent } from "../types";

export type SiteVariant = "default" | "landing";

/**
 * Puts the site theme (.nh-site, dark) on <body> as well, so dialogs and
 * sheets that portal out of the shell get the same colours.
 */
function useBodyTheme() {
  useEffect(() => {
    const body = document.body;
    const previous = body.dataset.theme;
    body.classList.add("nh-site");
    body.dataset.theme = "dark";
    return () => {
      body.classList.remove("nh-site");
      if (previous === undefined) delete body.dataset.theme;
      else body.dataset.theme = previous;
    };
  }, []);
}

/**
 * The public site's chrome (Website 2026 design): the floating dark header,
 * popup panels and the newsletter footer. The home page ("landing") runs its
 * hero under the fixed header; other pages start below it.
 */
export function SiteShell({
  memberLinked,
  variant = "default",
  footer,
  children,
}: {
  memberLinked: boolean;
  variant?: SiteVariant;
  footer?: FooterContent;
  children: ReactNode;
}) {
  useBodyTheme();
  return (
    <SitePanelsProvider>
      <div lang="en" data-theme="dark" className="nh-site flex min-h-dvh flex-col bg-black text-white">
        <LandingHeader memberLinked={memberLinked} />
        <main id="content" className={variant === "landing" ? "flex-1" : "flex-1 pt-[106px] md:pt-[111px]"}>
          {children}
        </main>
        <LandingFooter content={footer} />
      </div>
    </SitePanelsProvider>
  );
}
