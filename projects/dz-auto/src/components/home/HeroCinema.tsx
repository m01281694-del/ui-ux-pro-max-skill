"use client";

import Link from "next/link";
import { Fragment, useCallback, useEffect, useState } from "react";
import { ArrowRight } from "../icons";

type Curtain = "on" | "leaving" | "gone";
const CURTAIN_MS = 1900;
const LEAVE_MS = 900;

// Titre découpé mot par mot : chaque mot porte son rang (--i) pour une révélation en cascade.
let n = 0;
const TITLE: [string, number][][] = [["L'automobile,"], ["une", "autre"], ["dimension."]].map((line) => line.map((w) => [w, n++] as [string, number]));

const TABS = [
  { href: "#presentation", label: "Présentation" },
  { href: "#selection", label: "Sélection" },
  { href: "#demarche", label: "Démarche" },
  { href: "#accompagnement", label: "Accompagnement" },
];

/**
 * Héros cinématique : une vraie photographie haute définition (AVIF/WebP, recadrage dédié mobile),
 * lente poussée de caméra, balayage de lumière, logo qui se dessine et titre révélé ligne par ligne.
 * Aucune bibliothèque d'animation : CSS + ~1 Ko de JS pour l'introduction (une fois par session).
 */
export function HeroCinema() {
  const [curtain, setCurtain] = useState<Curtain>("gone");

  const end = useCallback(() => {
    setCurtain((c) => (c === "on" ? "leaving" : c));
    try {
      sessionStorage.setItem("dz-intro", "1");
    } catch {}
    window.setTimeout(() => {
      document.documentElement.classList.remove("intro-on");
      setCurtain("gone");
    }, LEAVE_MS);
  }, []);

  useEffect(() => {
    const d = document.documentElement;
    if (!d.classList.contains("intro-on")) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- état lu une seule fois après hydratation
    setCurtain("on");
    const t = window.setTimeout(end, CURTAIN_MS);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && end();
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("keydown", onKey);
    };
  }, [end]);

  return (
    <section className="hero" aria-labelledby="hero-title" data-curtain={curtain}>
      <div className="hero__media">
        <picture>
          <source media="(max-width: 760px)" type="image/avif" srcSet="/visuals/hero-m-720.avif 720w, /visuals/hero-m-1080.avif 1080w" sizes="100vw" />
          <source media="(max-width: 760px)" type="image/webp" srcSet="/visuals/hero-m-720.webp 720w, /visuals/hero-m-1080.webp 1080w" sizes="100vw" />
          <source type="image/avif" srcSet="/visuals/hero-1280.avif 1280w, /visuals/hero-1920.avif 1920w, /visuals/hero-2560.avif 2560w" sizes="100vw" />
          <img
            className="hero__img"
            src="/visuals/hero-1920.webp"
            srcSet="/visuals/hero-1280.webp 1280w, /visuals/hero-1920.webp 1920w, /visuals/hero-2560.webp 2560w"
            sizes="100vw"
            alt="Voiture noire dans l'obscurité, phare allumé — photo d'illustration"
            width={2560}
            height={1707}
            fetchPriority="high"
            decoding="async"
          />
        </picture>
        <div className="hero__light" aria-hidden="true" />
        <div className="hero__vignette" aria-hidden="true" />
      </div>

      <div className="container hero__content">
        <div className="hero__brand" aria-hidden="true">
          <svg className="hero__mark" viewBox="0 0 120 48" width="120" height="48">
            <path className="hero__mark-path" d="M4 6h18c12 0 20 7 20 18s-8 18-20 18H4z M52 6h34L54 42h34" pathLength={1} />
            <path className="hero__mark-dash" d="M96 24h20" pathLength={1} />
          </svg>
          <span className="hero__tagline">Drive the experience</span>
        </div>
        <p className="hero__kicker">
          <span className="hero__kicker-line" aria-hidden="true" />
          Achat · Revente · Marseille
        </p>
        <h1 id="hero-title" className="hero__title">
          {TITLE.map((line, l) => (
            <span key={l} className={`line${l === TITLE.length - 1 ? " line--metal" : ""}`}>
              {line.map(([word, i]) => (
                <Fragment key={i}>
                  <span className="w">
                    <span style={{ "--i": i } as React.CSSProperties}>{word}</span>
                  </span>{" "}
                </Fragment>
              ))}
            </span>
          ))}
        </h1>
        <p className="hero__lead">
          DZ AUTO achète et revend des véhicules automobiles à Marseille et dans ses environs. Parcourez les véhicules disponibles et
          échangez directement avec nous.
        </p>
        <div className="hero__ctas">
          <Link href="/vehicules" className="btn btn--primary" data-magnetic data-umami-event="cta-heros-vehicules">
            Découvrir les véhicules
            <span className="btn__icon">
              <ArrowRight width={18} height={18} />
            </span>
          </Link>
          <Link href="/contact" className="btn btn--ghost" data-magnetic>
            Contacter DZ AUTO
          </Link>
        </div>
      </div>

      <div className="hero__meta">
        <div className="container hero__bar">
          <nav className="hero__tabs" aria-label="Sections de la page">
            {TABS.map((t, i) => (
              <a key={t.href} href={t.href} className="hero__tab" style={{ "--i": i } as React.CSSProperties}>
                <span>0{i + 1}</span>
                {t.label}
              </a>
            ))}
          </nav>
          <p className="hero__note">Photo d&apos;illustration · véhicule hors stock</p>
        </div>
      </div>

      <div className="intro" data-state={curtain} aria-hidden="true">
        <div className="intro__sweep" />
        <div className="intro__brand">
          <p className="intro__word">
            {"DZ AUTO".split("").map((ch, i) => (
              <span key={i} style={{ "--i": i } as React.CSSProperties}>
                {ch === " " ? " " : ch}
              </span>
            ))}
          </p>
          <span className="intro__line" />
          <p className="intro__tag">Drive the experience</p>
        </div>
        {curtain === "on" ? (
          <button type="button" className="btn btn--ghost btn--sm intro__skip" onClick={end} aria-hidden="false">
            Passer l&apos;introduction
          </button>
        ) : null}
      </div>
    </section>
  );
}
