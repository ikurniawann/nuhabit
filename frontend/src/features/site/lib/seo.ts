import "server-only";
import { headers } from "next/headers";
import { appOrigin } from "@/lib/app-origin";
import type { Article } from "../types";

/**
 * The absolute origin for canonical links, share images and the sitemap:
 * NEXT_PUBLIC_APP_URL when set, else the host the visitor asked for. Behind
 * the Cloudflare tunnel every public host is https; only local hosts are not.
 */
export async function siteOrigin(): Promise<string> {
  const configured = appOrigin();
  if (configured) return configured;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return "";
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(host);
  return `${local ? "http" : "https"}://${host}`;
}

export const SITE_DESCRIPTION = "A HYROX gym with a measurable 8-week program. Start a free trial at your nearest branch.";

/** Google cuts descriptions near 160 characters. */
const DESCRIPTION_MAX = 160;

/** The markdown body as one line of plain text, for a description fallback. */
function plainText(markdown: string): string {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function articleDescription(article: Article): string | undefined {
  const text = article.seo_description || article.excerpt || plainText(article.body_md);
  if (!text) return undefined;
  return text.length <= DESCRIPTION_MAX ? text : `${text.slice(0, DESCRIPTION_MAX - 1).trimEnd()}…`;
}

export function articleImage(article: Article): string | undefined {
  return article.og_image_url || article.cover_image_url || undefined;
}

/** schema.org Article, so search results can show the date and image. */
export function articleJsonLd(article: Article, origin: string): string {
  const url = `${origin}/news/${article.slug}`;
  const image = articleImage(article);
  const data = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.seo_title || article.title,
    description: articleDescription(article),
    image: image ? [origin ? new URL(image, origin).href : image] : undefined,
    datePublished: article.published_at ?? undefined,
    dateModified: article.updated_at,
    mainEntityOfPage: url,
    author: { "@type": "Organization", name: "NüHabit" },
    publisher: { "@type": "Organization", name: "NüHabit", logo: { "@type": "ImageObject", url: `${origin}/brand/apple-touch-icon.png` } },
  };
  // "<" escaped so a title holding "</script>" cannot close the tag.
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
