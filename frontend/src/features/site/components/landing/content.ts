/**
 * Navigation of the 2026 site (Galo's Website Design 2026). The copy and
 * photos are CMS content (Situs → Konten); their shipped values live in
 * ../../content-2026.ts.
 */

/** Anchors on the home page; the header and footer link to them. */
export const ANCHORS = {
  why: "why",
  approach: "approach",
  training: "training",
  recovery: "recovery",
  community: "community",
  location: "location",
  socials: "socials",
  newsletter: "newsletter",
} as const;

export interface LandingLink {
  label: string;
  href: string;
}

export const HEADER_NAV: LandingLink[] = [
  { label: "Why NUHABIT", href: `/#${ANCHORS.why}` },
  { label: "Training", href: "/training" },
  { label: "Recovery", href: `/#${ANCHORS.recovery}` },
  { label: "The Space", href: "/space" },
  { label: "Community", href: `/#${ANCHORS.community}` },
  { label: "Membership", href: "/join" },
];

export const JOIN_LINK: LandingLink = { label: "Join NUHABIT", href: "/join" };

/**
 * Existing pages the Figma navigation does not show. The mobile menu and a
 * fourth footer column keep them reachable until the client decides.
 */
export const MORE_NAV: LandingLink[] = [
  { label: "Locations", href: "/locations" },
  { label: "News", href: "/news" },
  { label: "Shop", href: "/apparel" },
  { label: "Equipment", href: "/equipment" },
  { label: "Careers", href: "/career" },
  { label: "Own a Gym", href: "/franchise" },
];

export const FOOTER_COLUMNS: LandingLink[][] = [
  HEADER_NAV,
  [
    { label: "Our Story", href: "/brand" },
    { label: "Newsletter", href: `/#${ANCHORS.newsletter}` },
    { label: "Social", href: `/#${ANCHORS.socials}` },
  ],
  [
    { label: "FAQ", href: "/training/faq" },
    { label: "Contact", href: "/contact" },
    { label: "Social", href: `/#${ANCHORS.socials}` },
  ],
  MORE_NAV,
];

/** The design's legal row; the copyright line comes from the footer content. */
export const LEGAL_LINKS: LandingLink[] = [
  { label: "Disclaimer Page", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy" },
];

/** A content link with this href opens the free-trial form instead of a page. */
export const TRIAL_HREF = "/#trial";

export function googleMapsUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function googleMapsEmbedUrl(query: string): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&z=16&output=embed`;
}
