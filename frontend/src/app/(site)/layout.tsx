import type { Metadata } from "next";
import { SITE_DESCRIPTION, siteOrigin } from "@/features/site/lib/seo";
import { SiteLayout } from "@/features/site/site-layout";

/** metadataBase turns the relative canonical and share image paths of each page absolute. */
export async function generateMetadata(): Promise<Metadata> {
  const origin = await siteOrigin();
  return {
    metadataBase: origin ? new URL(origin) : undefined,
    title: { default: "NüHabit", template: "%s | NüHabit" },
    description: SITE_DESCRIPTION,
    openGraph: { siteName: "NüHabit", type: "website" },
  };
}

export const dynamic = "force-dynamic";

export default function PublicSiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <SiteLayout>{children}</SiteLayout>;
}
