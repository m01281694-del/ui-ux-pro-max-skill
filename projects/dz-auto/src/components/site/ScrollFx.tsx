"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Moteur de mouvement au défilement (≈ 1 Ko, aucune bibliothèque).
 * Chaque élément `[data-scrub]` reçoit une variable CSS `--p` comprise entre 0 et 1 ; tout le rendu
 * (texte qui s'allume, panneaux horizontaux, ligne qui se trace…) est décrit en CSS à partir de `--p`.
 *
 *   data-scrub="pin"   : progression pendant qu'une zone « collante » est épinglée (hauteur − écran)
 *   data-scrub="read"  : de l'entrée par le bas jusqu'au passage au tiers supérieur de l'écran
 *   data-scrub         : traversée complète de l'écran (entrée par le bas → sortie par le haut)
 *
 * Un seul écouteur de défilement, regroupé par requestAnimationFrame, limité aux éléments visibles.
 * « Réduire les animations » : tout est figé à l'état final (--p = 1).
 */
export function ScrollFx() {
  const pathname = usePathname();

  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-scrub]"));
    if (!els.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      els.forEach((el) => el.style.setProperty("--p", "1"));
      return;
    }

    const active = new Set<HTMLElement>();
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      for (const el of active) {
        const r = el.getBoundingClientRect();
        const mode = el.dataset.scrub;
        let p: number;
        if (mode === "pin") p = -r.top / Math.max(1, r.height - vh);
        else if (mode === "read") p = (vh - r.top) / Math.max(1, r.height + vh * 0.55);
        else p = (vh - r.top) / Math.max(1, r.height + vh);
        const v = Math.min(1, Math.max(0, p)).toFixed(4);
        if (el.style.getPropertyValue("--p") !== v) el.style.setProperty("--p", v);
      }
    };
    const tick = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) active.add(e.target as HTMLElement);
          else {
            // Hors écran : on fige l'état le plus proche (début ou fin) pour éviter un saut au retour.
            const el = e.target as HTMLElement;
            el.style.setProperty("--p", e.boundingClientRect.top > 0 ? "0" : "1");
            active.delete(el);
          }
        }
        tick();
      },
      { rootMargin: "15% 0px" },
    );
    els.forEach((el) => io.observe(el));
    window.addEventListener("scroll", tick, { passive: true });
    window.addEventListener("resize", tick);
    tick();
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", tick);
      window.removeEventListener("resize", tick);
    };
  }, [pathname]);

  return null;
}
