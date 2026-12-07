"use client";

import type { ReactNode } from "react";
import { useSitePanels } from "../../shell/panels";

/** An orange pill that opens the shell's trial panel. */
export function TrialButton({ children }: { children: ReactNode }) {
  const panels = useSitePanels();
  return (
    <button
      type="button"
      onClick={() => panels.open("trial")}
      className="inline-flex h-10 items-center justify-center rounded-full bg-nh-orange px-10 font-display text-sm font-extrabold whitespace-nowrap text-black uppercase transition-colors hover:bg-[#f09a1c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
    >
      {children}
    </button>
  );
}
