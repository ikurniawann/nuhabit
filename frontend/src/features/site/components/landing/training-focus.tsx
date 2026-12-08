"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import type { LandingContent } from "../../types";
import { ContentLink } from "./content-link";

const LINK_CLASS = "mt-5 inline-flex items-center gap-1.5 font-display text-sm text-white hover:text-nh-orange focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-nh-orange";

/**
 * "Train with purpose" panel: the training formats as tabs. The open one is
 * white with its text and link, the rest stay dimmed as in the design, and
 * the photo follows the open tab. Arrow keys move between tabs.
 */
export function TrainingFocus({ kicker, items }: LandingContent["training"]) {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();
  if (items.length === 0) return null;

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = items.length - 1;
    const next =
      event.key === "ArrowDown" || event.key === "ArrowRight" ? (index === last ? 0 : index + 1)
      : event.key === "ArrowUp" || event.key === "ArrowLeft" ? (index === 0 ? last : index - 1)
      : event.key === "Home" ? 0
      : event.key === "End" ? last
      : null;
    if (next === null) return;
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="grid gap-8 rounded-[5px] bg-nh-panel/50 p-6 backdrop-blur-sm md:p-9 lg:min-h-[600px] lg:grid-cols-[minmax(0,1fr)_minmax(0,655px)] lg:gap-10 lg:py-[39px] lg:pr-[25px] lg:pl-9">
      <div>
        <p className="font-display text-xl leading-7 text-nh-orange uppercase">{kicker}</p>
        <div role="tablist" aria-orientation="vertical" aria-label="Training formats" className="mt-6 flex flex-col gap-7 md:mt-[18px] md:gap-10">
          {items.map((item, i) => {
            const open = i === active;
            return (
              <div key={`${i}-${item.title}`}>
                <button
                  ref={(el) => {
                    tabs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`${baseId}-tab-${i}`}
                  aria-selected={open}
                  aria-controls={`${baseId}-panel`}
                  tabIndex={open ? 0 : -1}
                  onClick={() => setActive(i)}
                  onKeyDown={(e) => onKeyDown(e, i)}
                  className={cn(
                    "text-left font-display text-[28px] leading-none uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-nh-orange sm:text-[40px]",
                    open ? "font-bold text-white" : "cursor-pointer font-medium text-white/35 hover:text-white/70",
                  )}
                >
                  {item.title}
                </button>
                {open ? (
                  <div className="motion-rise-in">
                    <p className="mt-3 max-w-[428px] font-display text-base leading-tight text-white">{item.text}</p>
                    {item.link_label ? (
                      <ContentLink href={item.link_href} className={LINK_CLASS}>
                        {item.link_label} <span aria-hidden>↗</span>
                      </ContentLink>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
      <div role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-tab-${active}`} className="relative overflow-hidden rounded-[5px]">
        {items.map((item, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`${i}-${item.image_url}`}
            src={item.image_url}
            alt={i === active ? item.title : ""}
            aria-hidden={i !== active}
            loading="lazy"
            className={cn(
              "aspect-[655/523] h-full w-full object-cover transition-[opacity,scale] duration-700 ease-(--ease-standard) motion-reduce:transition-none",
              i === 0 ? "relative" : "absolute inset-0",
              i === active ? "scale-100 opacity-100" : "scale-105 opacity-0",
            )}
          />
        ))}
      </div>
    </div>
  );
}
