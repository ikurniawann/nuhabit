"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useSitePanels } from "../../shell/panels";
import { TRIAL_HREF } from "./content";

/**
 * A link from CMS content: "/#trial" opens the free-trial form, an http(s)
 * URL opens in a new tab, anything else is a site route. The API only
 * accepts site paths and http(s) URLs, so href is never a script.
 */
export function ContentLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const panels = useSitePanels();
  if (href === TRIAL_HREF) {
    return (
      <button type="button" onClick={() => panels.open("trial")} className={className}>
        {children}
      </button>
    );
  }
  if (/^https?:\/\//.test(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href || "/"} className={className}>
      {children}
    </Link>
  );
}
