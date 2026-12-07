/**
 * Copy, photos and links of the landing page (Galo's Website Design 2026).
 * Copy, photos and order follow the Figma file as the client sent it. Links
 * point at existing routes, home-page anchors or a site panel.
 */

const IMG = "/site/home";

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

/** The design's legal row; the copyright line is its placeholder text. */
export const COPYRIGHT = "2026 Copyright information goes here.";

export const LEGAL_LINKS: LandingLink[] = [
  { label: "Disclaimer Page", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy" },
];

export const HERO = {
  title: "NEW HABIT STARTS HERE.",
  image: `${IMG}/hero.webp`,
};

export const INTRO = {
  kicker: "Not your ordinary gym",
  title: "More Than a Workout.",
  lead: "NUHABIT is a performance lab designed around the way you live, move and work.",
  paragraphs: [
    "At NUHABIT, we believe fitness is more than just a workout — it's a way of life. Bringing together coached hybrid training, intentional recovery, functional spaces and a like-minded community, we create an environment where building healthier, stronger and more sustainable habits becomes part of your everyday routine.",
    "From performance-driven training and personalised coaching to dedicated recovery facilities, nutritious food and spaces designed for work and connection, every element of NUHABIT is built around the way you live, move and grow.",
    "Whether you're starting from zero, rediscovering your motivation or pushing for your next personal best, we're here to support every stage of your journey. It's not about being the best from day one, but about showing up, staying consistent and becoming a better version of yourself.\nThis is where performance meets purpose. This is where better habits begin.",
  ],
  cta: { label: "Get to know us", href: "/brand" } satisfies LandingLink,
  image: `${IMG}/intro-gym.webp`,
};

export type ApproachTone = "performance" | "recovery" | "community";

export const APPROACH: {
  title: string;
  items: { tone: ApproachTone; title: string; lead: string; text: string; bold: boolean; link: LandingLink; image: string }[];
} = {
  title: "The NUHABIT Approach",
  items: [
    {
      tone: "performance",
      title: "Performance",
      lead: "Built to Perform.",
      bold: false,
      text: "Purpose-driven training that challenges you at every level. From personal training to coach-led hybrid classes, every session is designed to help you move forward.",
      link: { label: "Explore Training", href: "/training" },
      image: `${IMG}/approach-performance.webp`,
    },
    {
      tone: "recovery",
      title: "Recovery",
      lead: "Reset. Recharge. Repeat.",
      bold: true,
      text: "Recovery is part of the process. Make time for sauna sessions, cold plunges and intentional recovery before getting back to your day.",
      link: { label: "Explore Training", href: "/training" },
      image: `${IMG}/approach-group.webp`,
    },
    {
      tone: "community",
      title: "Community",
      lead: "Better Together.",
      bold: true,
      text: "Surround yourself with people who show up, push forward and grow together. From group classes to sporting events, find your people and make consistency a habit.",
      link: { label: "Explore Training", href: "/training" },
      image: `${IMG}/approach-cold-plunge.webp`,
    },
  ],
};

export const ROUTINE = {
  lines: ["Change Your Routine.", "Change Your Game."],
  image: `${IMG}/routine-bg.webp`,
};

/**
 * "Train with purpose": the design draws Hybrid Training open and the other
 * three dimmed. Each one opens like a tab; the copy, photo and link of the
 * other three are ours (the design only has Hybrid Training's).
 */
export interface TrainingFormat {
  title: string;
  text: string;
  image: string;
  /** A page to open, or the trial panel. */
  link: { label: string; href: string } | { label: string; panel: "trial" };
}

export const TRAINING: { kicker: string; items: TrainingFormat[] } = {
  kicker: "Train With Purpose.",
  items: [
    {
      title: "Hybrid Training",
      text: "Build strength, endurance and overall fitness through structured, coach-led training.",
      image: `${IMG}/training-hybrid.webp`,
      link: { label: "Explore Training", href: "/training" },
    },
    {
      title: "Personal Training",
      text: "One-to-one sessions with a coach who plans around your goals, your schedule and your progress.",
      image: `${IMG}/approach-performance.webp`,
      link: { label: "Meet the coaches", href: "/training/coaches" },
    },
    {
      title: "Performance Classes",
      text: "Coach-led group classes built on an 8-week block, with a baseline test at the start and a race simulation at the end.",
      image: "/site/about/story-hero.webp",
      link: { label: "See the timetable", href: "/training/timetable" },
    },
    {
      title: "All Fitness Levels",
      text: "New to training or getting ready to race, every class scales to where you are. A coach sets your baseline on a free trial.",
      image: `${IMG}/intro-gym.webp`,
      link: { label: "Book a free trial", panel: "trial" },
    },
  ],
};

export const FACILITIES = {
  title: "Lifestyle & Facilities",
  items: [
    { title: "Sauna", text: "Slow down and unwind.", image: `${IMG}/facility-sauna.webp` },
    { title: "Shower Hub", text: "Refresh and get back to your day.", image: `${IMG}/facility-shower.webp` },
    { title: "Cold Plunge", text: "Reset and recharge.", image: `${IMG}/facility-sauna.webp` },
    { title: "The Workspace", text: "Catch up on work, take a meeting or stay productive between sessions.", image: `${IMG}/facility-workspace.webp` },
  ],
};

export const COMMUNITY = {
  title: "Find Your People.",
  lead: "Training is personal. Progress is shared.",
  text: "NUHABIT is home to people who believe in showing up, getting better and enjoying the process. Through community workouts, sporting events and shared experiences, we're building something bigger than fitness.",
  cta: "Be part of the movement",
  image: `${IMG}/community.webp`,
};

export const LOCATION = {
  title: "Location",
  name: "Pasaraya Blok M, 3rd Floor",
  lines: ["Jl. Iskandarsyah II No.2,", "RT.3/RW.1, Melawai, Kec. Kby. Baru, Kota Jakarta Selatan, Daerah Khusus Ibukota Jakarta 12160"],
  mapQuery: "Pasaraya Blok M, Jl. Iskandarsyah II No.2, Melawai, Kebayoran Baru, Jakarta Selatan",
  cta: "Open in Google Map",
};

export const SOCIALS = {
  title: "Socials",
  strips: [
    { src: `${IMG}/socials-1.webp`, width: 2132, height: 710 },
    { src: `${IMG}/socials-2.webp`, width: 1062, height: 706 },
  ],
};

export const NEWSLETTER = {
  title: "Good Habit Starts With You.",
  placeholder: "Your email here",
  submit: "Subscribe now",
  formSlug: "newsletter",
};

export function googleMapsUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function googleMapsEmbedUrl(query: string): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&z=16&output=embed`;
}
