"use client";

import { useRouter } from "next/navigation";
import { writeBranchCookie } from "../shell/panels";
import type { BranchSummary } from "../types";

/**
 * Picks the branch whose prices /join shows. It remembers the choice in the
 * branch cookie (the trial and timetable panels read it too) and reloads the
 * page on that branch.
 */
export function BranchPicker({ branches, current }: { branches: BranchSummary[]; current?: string }) {
  const router = useRouter();
  if (branches.length === 0) return null;
  return (
    <label className="flex w-full max-w-sm flex-col gap-2 font-display text-sm">
      <span className="font-medium text-white uppercase">Your branch</span>
      <select
        value={current ?? ""}
        onChange={(e) => {
          const slug = e.target.value;
          writeBranchCookie(slug);
          router.push(slug ? `/join?branch=${encodeURIComponent(slug)}` : "/join");
          router.refresh();
        }}
        className="h-11 rounded-full border border-white/15 bg-nh-panel px-5 text-base text-white outline-none focus-visible:border-nh-orange"
      >
        <option value="">All branches (base prices)</option>
        {branches.map((b) => (
          <option key={b.slug} value={b.slug}>
            {b.name}
            {b.city ? ` · ${b.city}` : ""}
          </option>
        ))}
      </select>
    </label>
  );
}
