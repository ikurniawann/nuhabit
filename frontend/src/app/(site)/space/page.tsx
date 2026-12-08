import type { Metadata } from "next";
import { SpacePage } from "@/features/site/components/space-page";
import { fetchContent } from "@/features/site/lib/public-api";

export const metadata: Metadata = { title: "The Space" };

export default async function Page() {
  const [venue, location] = await Promise.all([fetchContent("venue"), fetchContent("location")]);
  return <SpacePage venue={venue} location={location} />;
}
