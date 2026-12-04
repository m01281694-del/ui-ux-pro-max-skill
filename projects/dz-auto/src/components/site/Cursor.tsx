"use client";

import { useEffect, useRef } from "react";

/**
 * Anneau de curseur + halo lumineux + boutons magnétiques (ordinateur uniquement).
 * Le curseur natif reste visible : l'anneau est un accompagnement, jamais un remplacement.
 * Modes : data-cursor="view" | "drag" sur un élément ; liens et boutons → "link".
 */
export function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const glow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;
    document.body.dataset.cursor = "on";

    const pos = { x: -100, y: -100 };
    const ringPos = { x: -100, y: -100 };
    const glowPos = { x: -100, y: -100 };
    let raf = 0;
    let magnet: HTMLElement | null = null;

    // La boucle ne tourne que pendant le mouvement : au repos, zéro calcul par image.
    const tick = () => {
      ringPos.x += (pos.x - ringPos.x) * 0.22;
      ringPos.y += (pos.y - ringPos.y) * 0.22;
      glowPos.x += (pos.x - glowPos.x) * 0.08;
      glowPos.y += (pos.y - glowPos.y) * 0.08;
      if (ring.current) ring.current.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0)`;
      if (glow.current) glow.current.style.transform = `translate3d(${glowPos.x}px, ${glowPos.y}px, 0)`;
      const settled = Math.abs(pos.x - glowPos.x) < 0.3 && Math.abs(pos.y - glowPos.y) < 0.3 && Math.abs(pos.x - ringPos.x) < 0.3 && Math.abs(pos.y - ringPos.y) < 0.3;
      raf = settled ? 0 : requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const releaseMagnet = () => {
      if (magnet) magnet.style.transform = "";
      magnet = null;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pos.x = e.clientX;
      pos.y = e.clientY;
      wake();
      const target = e.target as HTMLElement | null;
      const el = target?.closest<HTMLElement>("[data-cursor], a, button, [role='button'], label, summary");
      const mode = el?.dataset.cursor ?? (el ? "link" : "default");
      if (ring.current && ring.current.dataset.mode !== mode) {
        ring.current.dataset.mode = mode;
        if (label.current) label.current.textContent = mode === "view" ? el?.dataset.cursorLabel ?? "VOIR" : mode === "drag" ? "GLISSER" : "";
      }
      // Bouton magnétique : léger déplacement vers le curseur.
      const m = target?.closest<HTMLElement>("[data-magnetic]") ?? null;
      if (m !== magnet) releaseMagnet();
      if (m) {
        magnet = m;
        const r = m.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.28;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.38;
        m.style.transform = `translate(${dx}px, ${dy}px)`;
      }
      // Halo directionnel des cartes « parcours ».
      const card = target?.closest<HTMLElement>(".track");
      if (card) {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - r.left}px`);
        card.style.setProperty("--my", `${e.clientY - r.top}px`);
      }
    };
    const onLeave = () => {
      pos.x = -100;
      pos.y = -100;
      wake();
      releaseMagnet();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      releaseMagnet();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      delete document.body.dataset.cursor;
    };
  }, []);

  return (
    <>
      <div ref={glow} className="cursor-glow" aria-hidden="true" />
      <div ref={ring} className="cursor-ring" data-mode="default" aria-hidden="true">
        <span ref={label} />
      </div>
    </>
  );
}
