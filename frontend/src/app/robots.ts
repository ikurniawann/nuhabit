import type { MetadataRoute } from "next";
import { siteOrigin } from "@/features/site/lib/seo";

export const dynamic = "force-dynamic";

/** The same host serves the staff apps; crawlers get the public site only. */
const PRIVATE = ["/api/", "/dashboard", "/os", "/arkiv-os", "/pos", "/coach", "/member", "/login", "/portal", "/share", "/table-order", "/photobooth", "/wholesale", "/join/status", "/shop/order/", "/newsletter/"];

export default async function robots(): Promise<MetadataRoute.Robots> {
  const origin = await siteOrigin();
  return {
    // Cover and share images live under /api/files/, so that path stays open.
    rules: { userAgent: "*", allow: ["/", "/api/files/"], disallow: PRIVATE },
    sitemap: `${origin}/sitemap.xml`,
  };
}
