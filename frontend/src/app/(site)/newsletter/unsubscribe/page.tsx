import type { Metadata } from "next";
import { UnsubscribePage } from "@/features/site/components/unsubscribe-page";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams;
  return <UnsubscribePage token={typeof token === "string" ? token : ""} />;
}
