import type { Metadata } from "next";
import { TrainingPage } from "@/features/site/components/training-page";
import { fetchContent, fetchTraining } from "@/features/site/lib/public-api";

export const metadata: Metadata = { title: "Training" };

export default async function Page() {
  const [training, intro] = await Promise.all([fetchTraining(), fetchContent("training_intro")]);
  return <TrainingPage training={training} intro={intro} />;
}
