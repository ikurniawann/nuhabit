import type { Metadata } from "next";
import { OsDesktopLoader } from "@/features/os-desktop/components/os-desktop-loader";
import { redirect } from "next/navigation";
import { HomePage } from "@/features/site/components/home-page";
import { fetchContent } from "@/features/site/lib/public-api";
import { SITE_DESCRIPTION, siteOrigin } from "@/features/site/lib/seo";
import { SiteLayout } from "@/features/site/site-layout";
import { getUser } from "@/lib/auth/require-user";
import { isEssOnlyUser } from "@/lib/iam/get-user-menus";

export const dynamic = "force-dynamic";

/** Search engines see the public home; signed-in staff never reach a crawler. */
export async function generateMetadata(): Promise<Metadata> {
  const origin = await siteOrigin();
  return {
    metadataBase: origin ? new URL(origin) : undefined,
    description: SITE_DESCRIPTION,
    alternates: { canonical: "/" },
    openGraph: { siteName: "NüHabit", type: "website", title: "NüHabit", description: SITE_DESCRIPTION, url: "/" },
  };
}

/** Signed-in staff keep the OS desktop; visitors and members get the public home. */
export default async function HomeRoute() {
  const { user } = await getUser();

  if (!user) {
    const [content, location, social] = await Promise.all([fetchContent("landing"), fetchContent("location"), fetchContent("social")]);
    return (
      <SiteLayout variant="landing">
        <HomePage content={content} location={location} social={social} />
      </SiteLayout>
    );
  }
  // User ESS-only (per IAM) tidak punya desktop NüHabit OS → langsung ke Area Karyawan.
  if (await isEssOnlyUser(user.id, user.role)) {
    redirect("/dashboard/me");
  }

  return <OsDesktopLoader />;
}
