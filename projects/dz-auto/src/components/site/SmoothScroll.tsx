"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Défilement inertiel « fluide comme de l'eau » (ordinateur uniquement).
 * - Le défilement reste natif (position réelle de la fenêtre) : en-tête collant, sections épinglées,
 *   IntersectionObserver et ScrollFx continuent de fonctionner sans adaptation.
 * - Tactile : désactivé, le défilement natif des téléphones est déjà fluide.
 * - « Réduire les animations » : désactivé.
 * - Quand une fenêtre recouvre la page (menu, filtres, galerie : body en overflow hidden),
 *   la molette repasse au navigateur pour que ces panneaux défilent normalement.
 */
export function SmoothScroll() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;

    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.085,
      wheelMultiplier: 1,
      smoothWheel: true,
      syncTouch: false,
      // Ancres : Lenis applique déjà scroll-padding-top (html) et scroll-margin-top (cible), comme le navigateur.
      anchors: true,
      prevent: (node) =>
        document.body.style.overflow === "hidden" ||
        Boolean(node.closest?.("[data-lenis-prevent], textarea, select, .mobile-menu, dialog")),
    });
    lenisRef.current = lenis;
    document.documentElement.classList.add("has-smooth");

    return () => {
      lenis.destroy();
      lenisRef.current = null;
      document.documentElement.classList.remove("has-smooth");
    };
  }, []);

  // Nouvelle page : la hauteur change. La position (haut de page, ou retour arrière restauré)
  // est celle que Next.js applique nativement ; Lenis s'y resynchronise sans animation.
  useEffect(() => {
    lenisRef.current?.resize();
  }, [pathname]);

  return null;
}
