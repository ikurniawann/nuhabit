/** Shapes served by the Go site module (/api/public/site, /api/site). */

export interface HomeContent {
  hero: { kicker: string; title: string; subtitle: string; video_url: string; image_url: string; cta_label: string };
  partners: { name: string; logo_url: string }[];
  pillars: { code: string; title: string; text: string }[];
  mission: { quote: string; author: string };
  reel: { image_url: string; caption: string }[];
  stories: { name: string; role: string; quote: string; outcome: string; image_url: string }[];
}

/** A class type; the optional fields are missing from content saved before they existed. */
export interface ClassTypeContent {
  name: string;
  slug?: string;
  duration: string;
  level?: string;
  text: string;
  focus?: string[];
  image_url?: string;
}

export interface StationContent {
  name: string;
  slug?: string;
  spec: string;
  text: string;
  tips?: string[];
  image_url: string;
}

/** A coach profile; `name` must match the coach name on scheduled classes. */
export interface CoachContent {
  name: string;
  slug?: string;
  role: string;
  bio: string;
  quote?: string;
  specialties?: string[];
  certifications?: string[];
  instagram?: string;
  image_url: string;
}

export interface TrainingContent {
  intro: { title: string; text: string };
  class_types: ClassTypeContent[];
  block: { title: string; text: string; phases: { name: string; weeks: string; text: string; items?: string[] }[] };
  laws: { title: string; items: string[] };
  stations: StationContent[];
  coaches: CoachContent[];
  faq: { question: string; answer: string }[];
}

export interface SpaceContent {
  title: string;
  intro: string;
  sections: { title: string; text: string; image_url: string }[];
}

export interface BrandContent {
  title: string;
  intro: string;
  story_md: string;
  values: { title: string; text: string }[];
  image_url: string;
}

export interface SocialContent {
  instagram: string;
  tiktok: string;
  youtube: string;
  whatsapp: string;
  email: string;
}

export interface LegalContent {
  title: string;
  body_md: string;
}

export interface AnalyticsContent {
  gtm_id: string;
  meta_pixel_id: string;
}

/* The 2026 site (Galo's Website Design 2026). Links are site paths or http(s)
   URLs; "/#trial" opens the free-trial form. */

export interface LinkedItem {
  link_label: string;
  link_href: string;
}

export interface LandingContent {
  hero: { title: string; image_url: string };
  intro: { kicker: string; title: string; lead: string; text: string; cta_label: string; cta_href: string; image_url: string };
  approach: { title: string; items: ({ title: string; lead: string; text: string; image_url: string } & LinkedItem)[] };
  routine: { line_1: string; line_2: string; image_url: string };
  training: { kicker: string; items: ({ title: string; text: string; image_url: string } & LinkedItem)[] };
  facilities: { title: string; items: { title: string; text: string; image_url: string }[] };
  community: { title: string; lead: string; text: string; cta_label: string; image_url: string };
  location: { title: string };
  socials: { title: string; photos: { image_url: string }[] };
}

export interface FooterContent {
  newsletter_title: string;
  newsletter_placeholder: string;
  newsletter_submit: string;
  newsletter_success: string;
  copyright: string;
}

export interface StoryContent {
  kicker: string;
  title: string;
  text: string;
  image_url: string;
  shift: { kicker: string; title: string; text: string };
  habits: { kicker: string; title: string; items: { title: string; points: string[] }[] };
  day: { kicker: string; title: string; text: string; moments: { time: string; label: string; image_url: string }[] };
  cta: { title: string; label: string; href: string };
}

export interface VenueContent {
  kicker: string;
  title: string;
  text: string;
  image_url: string;
  zones: { title: string; text: string; image_url: string }[];
  gallery: { image_url: string }[];
}

export interface LocationContent {
  name: string;
  address: string[];
  map_query: string;
  map_label: string;
  kicker: string;
  title: string;
  distances: { place: string; km: string }[];
  entrances: string[];
}

export interface TrainingIntroContent {
  kicker: string;
  title: string;
  text: string;
  image_url: string;
  portfolio: string[];
}

export interface ContentByKey {
  landing: LandingContent;
  footer: FooterContent;
  story: StoryContent;
  venue: VenueContent;
  location: LocationContent;
  training_intro: TrainingIntroContent;
  /** Earlier site; no page reads it any more. */
  home: HomeContent;
  training: TrainingContent;
  /** Earlier site; no page reads it any more. */
  space: SpaceContent;
  /** Earlier site; no page reads it any more. */
  brand: BrandContent;
  social: SocialContent;
  legal_privacy: LegalContent;
  legal_terms: LegalContent;
  analytics: AnalyticsContent;
}

export type ContentKey = keyof ContentByKey;

export interface BranchSummary {
  slug: string;
  name: string;
  address: string | null;
  city: string | null;
  postcode: string | null;
  lat: number | null;
  lng: number | null;
  phone: string | null;
  instagram: string | null;
  hero_image_url: string | null;
}

export interface BranchProfile extends BranchSummary {
  email: string | null;
  directions: string | null;
  benefits: { title: string; text: string }[];
  accordions: { facilities: string[]; parking: string[]; team: string[]; community: string[] };
  extras: { name: string; blurb: string }[];
  testimonials: { name: string; quote: string; role: string }[];
}

export const ARTICLE_CATEGORIES = ["training", "events", "apparel", "news"] as const;
export type ArticleCategory = (typeof ARTICLE_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<ArticleCategory, string> = {
  training: "Training",
  events: "Events",
  apparel: "Apparel",
  news: "News",
};

export type PublishStatus = "draft" | "published";

export interface Article {
  id: string;
  slug: string;
  title: string;
  category: ArticleCategory;
  excerpt: string | null;
  cover_image_url: string | null;
  body_md: string;
  status: PublishStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  /** SEO overrides; empty falls back to title, excerpt and cover. */
  seo_title: string | null;
  seo_description: string | null;
  og_image_url: string | null;
  noindex: boolean;
}

export interface SiteEvent {
  id: string;
  slug: string;
  title: string;
  starts_at: string;
  ends_at: string | null;
  location_text: string | null;
  cover_image_url: string | null;
  body_md: string;
  form_slug: string | null;
  status: PublishStatus;
  branch_id: string | null;
  branch_name: string | null;
  area: string | null;
  coach_id: string | null;
  coach_name: string | null;
  organiser_user_id: string | null;
  organiser_name: string | null;
  /** The CRM event this page represents, when linked. */
  crm_event_id: string | null;
  created_at: string;
  updated_at: string;
}

/** One package of the public price list (GET /api/public/site/plans). */
export interface PublicPlan {
  id: string;
  name: string;
  kind: "credits" | "pass";
  description: string;
  credits: number;
  validity_days: number;
  price_idr: number;
  badge: string | null;
  sort_order: number;
}

export interface PublicPlanBranch {
  id: string;
  name: string;
  slug: string | null;
}

export interface PublicPlansView {
  branch: PublicPlanBranch | null;
  plans: PublicPlan[];
}

export type SubscriberStatus = "subscribed" | "unsubscribed";

/** A newsletter subscriber as Situs → Newsletter lists it. */
export interface Subscriber {
  id: string;
  email: string;
  status: SubscriberStatus;
  source: string | null;
  referrer: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  consent_at: string;
  unsubscribed_at: string | null;
  created_at: string;
}

export interface SubscriberPage {
  items: Subscriber[];
  total: number;
  page: number;
  limit: number;
  counts: Record<SubscriberStatus, number>;
}
