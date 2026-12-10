import type { MetadataRoute } from "next";
import { fetchArticles, fetchBranches, fetchEvents } from "@/features/site/lib/public-api";
import { siteOrigin } from "@/features/site/lib/seo";

// Articles change whenever staff publish; read them on every request.
export const dynamic = "force-dynamic";

/** Public site pages that take no slug. */
const PAGES = ["", "/training", "/training/block", "/space", "/brand", "/locations", "/news", "/join", "/apparel", "/franchise", "/equipment", "/contact", "/career", "/privacy", "/terms"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [origin, articles, events, branches] = await Promise.all([siteOrigin(), fetchArticles(), fetchEvents(), fetchBranches()]);
  return [
    ...PAGES.map((path) => ({ url: `${origin}${path || "/"}` })),
    ...articles
      .filter((a) => !a.noindex)
      .map((a) => ({ url: `${origin}/news/${a.slug}`, lastModified: a.updated_at })),
    ...events.map((e) => ({ url: `${origin}/events/${e.slug}`, lastModified: e.updated_at })),
    ...branches.map((b) => ({ url: `${origin}/locations/${b.slug}` })),
  ];
}
