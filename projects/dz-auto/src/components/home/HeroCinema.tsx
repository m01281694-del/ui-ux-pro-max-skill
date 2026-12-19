import Link from "next/link";
import { Fragment } from "react";
import { AlertIcon, ArrowRight } from "../icons";

// Titre découpé mot par mot : chaque mot porte son rang (--i) pour une révélation en cascade.
let n = 0;
const TITLE: [string, number][][] = [["Votre", "voiture,"], ["on", "la"], ["rachète."]].map((line) => line.map((w) => [w, n++] as [string, number]));

const TABS = [
  { href: "#presentation", label: "Présentation" },
  { href: "#selection", label: "On rachète tout" },
  { href: "#demarche", label: "Démarche" },
  { href: "#accompagnement", label: "Estimation" },
];

/**
 * Héros cinématique : une vraie photographie haute définition (AVIF/WebP, recadrage dédié mobile),
 * lente poussée de caméra, balayage de lumière, logo qui se dessine et titre révélé ligne par ligne.
 * Aucun rideau d'introduction : on atterrit directement sur l'accueil. Animations 100 % CSS, aucun JavaScript.
 */
export function HeroCinema() {
  return (
    <section className="hero" aria-labelledby="hero-title">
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
            <path className="hero__mark-path" d="M4 6h34L6 42h34 M50 6h18c12 0 20 7 20 18s-8 18-20 18H50z" pathLength={1} />
            <path className="hero__mark-dash" d="M96 24h20" pathLength={1} />
          </svg>
          <span className="hero__tagline">On rachète tout</span>
        </div>
        <p className="hero__kicker">
          <span className="hero__kicker-line" aria-hidden="true" />
          Rachat · Tous états · Marseille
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
        <p className="hero__alert">
          <AlertIcon width={18} height={18} aria-hidden="true" /> Attention&nbsp;: ZD AUTO rachète tout&nbsp;!
        </p>
        <p className="hero__lead">
          Accidentée, en panne, à réparer, ancienne ou très kilométrée&nbsp;: ZD AUTO rachète votre voiture, quel que soit son état, à
          Marseille et dans les Bouches-du-Rhône.
        </p>
        <div className="hero__ctas">
          <Link href="/estimation" className="btn btn--primary" data-magnetic data-umami-event="cta-heros-estimation">
            Estimer mon véhicule
            <span className="btn__icon">
              <ArrowRight width={18} height={18} />
            </span>
          </Link>
          <Link href="/contact" className="btn btn--ghost" data-magnetic>
            Contacter ZD AUTO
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
          <p className="hero__note">Photo d&apos;illustration</p>
        </div>
      </div>

    </section>
  );
}
