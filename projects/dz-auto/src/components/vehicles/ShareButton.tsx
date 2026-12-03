"use client";

import { useState } from "react";
import { Check, LinkIcon, Share } from "../icons";

export function ShareButton({ title, url }: { title: string; url: string }) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");
  const share = async () => {
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
    if (nav.share) {
      try {
        await nav.share({ title, url });
        return;
      } catch (e) {
        if ((e as DOMException).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setState("copied");
    } catch {
      setState("error");
    }
    window.setTimeout(() => setState("idle"), 2500);
  };
  return (
    <button type="button" className="btn btn--ghost btn--sm" onClick={share}>
      {state === "copied" ? <Check width={16} height={16} /> : state === "error" ? <LinkIcon width={16} height={16} /> : <Share width={16} height={16} />}
      <span aria-live="polite">{state === "copied" ? "Lien copié" : state === "error" ? "Copie impossible" : "Partager"}</span>
    </button>
  );
}
