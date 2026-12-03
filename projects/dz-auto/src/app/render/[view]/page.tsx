import { notFound } from "next/navigation";
import type { RenderPreset } from "@/components/three/HeroScene";
import RenderStage from "./RenderStage";

const VIEWS: RenderPreset[] = ["hero-desktop", "hero-mobile", "profile", "rear", "front", "detail", "top"];

export const metadata = { robots: { index: false, follow: false } };

// Outil interne : disponible uniquement si DZ_ENABLE_RENDER=1 (jamais en production).
export default async function RenderPage({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;
  if (process.env.DZ_ENABLE_RENDER !== "1" || !VIEWS.includes(view as RenderPreset)) notFound();
  return <RenderStage preset={view as RenderPreset} />;
}
