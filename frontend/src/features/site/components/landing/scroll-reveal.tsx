"use client";

import { useEffect } from "react";

/**
 * Fades [data-reveal] blocks up as they scroll into view. The page marks
 * <html data-reveal-ready> only once this runs, so without JS (or before
 * hydration) every block stays visible. globals.css holds the styles and
 * skips them under prefers-reduced-motion.
 */
export function ScrollReveal() {
  useEffect(() => {
    const root = document.documentElement;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-revealed", "");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.12 },
    );
    document.querySelectorAll("[data-reveal]:not([data-revealed])").forEach((el) => observer.observe(el));
    root.setAttribute("data-reveal-ready", "");
    return () => {
      observer.disconnect();
      root.removeAttribute("data-reveal-ready");
    };
  }, []);
  return null;
}
