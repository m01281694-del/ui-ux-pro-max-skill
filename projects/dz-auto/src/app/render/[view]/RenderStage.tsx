"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import type { RenderPreset } from "@/components/three/HeroScene";

const HeroScene = dynamic(() => import("@/components/three/HeroScene"), { ssr: false });

/** Scène figée utilisée par scripts/render-visuals.mjs pour produire les visuels de synthèse. */
export default function RenderStage({ preset }: { preset: RenderPreset }) {
  const play = useRef(true);
  const scroll = useRef(0);
  return (
    <div style={{ position: "fixed", inset: 0, background: "#08090B" }}>
      <HeroScene
        quality="high"
        phase="settled"
        layout="desktop"
        playRef={play}
        scrollRef={scroll}
        active
        preset={preset}
        onReady={() => {
          (window as unknown as { __renderReady: boolean }).__renderReady = true;
        }}
      />
    </div>
  );
}
