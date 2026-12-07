import type { Metadata } from "next";
import { BrandPage } from "@/features/site/components/brand-page";

export const metadata: Metadata = { title: "Our Story" };

export default function Page() {
  return <BrandPage />;
}
