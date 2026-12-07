import type { Metadata } from "next";
import { SpacePage } from "@/features/site/components/space-page";

export const metadata: Metadata = { title: "The Space" };

export default function Page() {
  return <SpacePage />;
}
