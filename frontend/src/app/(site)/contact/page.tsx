import type { Metadata } from "next";
import { ContactPage } from "@/features/site/components/contact-page";
import { fetchBranches, fetchContent } from "@/features/site/lib/public-api";

export const metadata: Metadata = { title: "Contact" };

export default async function Page() {
  const [social, branches, location] = await Promise.all([fetchContent("social"), fetchBranches(), fetchContent("location")]);
  return <ContactPage social={social} branches={branches} location={location} />;
}
