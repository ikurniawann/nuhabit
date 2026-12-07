"use client";

import type { ReactNode } from "react";
import type { BranchSummary, SocialContent } from "../types";
import { SitePanelsProvider } from "./panels";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { LandingFooter } from "../components/landing/landing-footer";
import { LandingHeader } from "../components/landing/landing-header";

export type SiteVariant = "default" | "landing";

/** The public site's chrome: header, popup panels and footer. The landing variant is the dark home page chrome. */
export function SiteShell({
  branches,
  social,
  memberLinked,
  variant = "default",
  children,
}: {
  branches: BranchSummary[];
  social: SocialContent;
  memberLinked: boolean;
  variant?: SiteVariant;
  children: ReactNode;
}) {
  if (variant === "landing") {
    return (
      <SitePanelsProvider>
        <div lang="en" className="flex min-h-dvh flex-col bg-black text-white">
          <LandingHeader />
          <main id="content" className="flex-1">
            {children}
          </main>
          <LandingFooter />
        </div>
      </SitePanelsProvider>
    );
  }
  return (
    <SitePanelsProvider>
      <div lang="en" className="flex min-h-dvh flex-col bg-background text-foreground">
        <SiteHeader memberLinked={memberLinked} />
        <main id="content" className="flex-1">
          {children}
        </main>
        <SiteFooter branches={branches} social={social} />
      </div>
    </SitePanelsProvider>
  );
}
