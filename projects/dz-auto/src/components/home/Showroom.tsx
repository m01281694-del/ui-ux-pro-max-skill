"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef } from "react";
import { ArrowRight } from "../icons";
import { Picture } from "../site/Picture";
import { mountShowroom } from "./showroom-engine";

export interface ShowroomChapter {
  tab: string;
  kicker: string;
  title: string;
  text: string;
  cta: { href: string; label: string; event: string };
  /** Point d'intérêt sur la photo (en % de l'image) et niveau de zoom de la caméra. */
  spot?: { x: number; y: number; zoom: number };
}

/**
 * Vitrine plein écran : une vraie photographie de profil sur fond studio, des onglets en haut à droite,
 * une légende en bas à gauche, et des points cliquables qui déclenchent un travelling de caméra.
 * Tout le contenu est rendu côté serveur ; le moteur (showroom-engine.ts) ne pilote que l'état et le mouvement.
 */
export function Showroom({ chapters, title }: { chapters: ShowroomChapter[]; title: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => (ref.current ? mountShowroom(ref.current) : undefined), []);
  const total = String(chapters.length).padStart(2, "0");

  return (
    <section ref={ref} className="vit" data-chapter="0" aria-labelledby="vit-titre" style={{ "--total": chapters.length } as React.CSSProperties}>
      <h1 id="vit-titre" className="sr-only">
        {title}
      </h1>

      <div className="vit__stage" data-vit-stage>
        <div className="vit__cam" data-vit-cam>
          <div className="vit__par" data-vit-par>
            <div className="vit__car" data-vit-car>
              <Picture
                name="profil"
                widths={[960, 1600, 2400]}
                sizes="(max-width: 900px) 240vw, 200vw"
                alt="Coupé sportif noir de profil sur fond de studio sombre (photo d'illustration, véhicule hors stock)"
                width={2796}
                height={1440}
                className="vit__pic"
                imgClassName="vit__img"
                priority
                draggable={false}
              />
              <span className="vit__sheen" aria-hidden="true" />
              {chapters.map((c, i) =>
                c.spot ? (
                  <button
                    key={c.tab}
                    type="button"
                    className="vit__spot"
                    data-vit-goto={i}
                    data-x={c.spot.x}
                    data-y={c.spot.y}
                    data-zoom={c.spot.zoom}
                    aria-pressed="false"
                    aria-controls={`vit-panel-${i}`}
                    style={{ left: `${c.spot.x}%`, top: `${c.spot.y}%`, "--d": `${i * 0.35}s` } as React.CSSProperties}
                  >
                    <span className="vit__dot" aria-hidden="true" />
                    <span className="vit__spot-label">{c.tab}</span>
                  </button>
                ) : null,
              )}
            </div>
          </div>
        </div>
        <span className="vit__line" aria-hidden="true" />
      </div>

      <div className="vit__ui">
        <div className="vit__tabs" role="tablist" aria-label="Chapitres de la vitrine">
          {chapters.map((c, i) => (
            <button
              key={c.tab}
              type="button"
              role="tab"
              id={`vit-tab-${i}`}
              aria-controls={`vit-panel-${i}`}
              aria-selected={i === 0}
              tabIndex={i === 0 ? 0 : -1}
              className="vit__tab"
            >
              {c.tab}
            </button>
          ))}
          <span className="vit__ink" data-vit-ink aria-hidden="true" />
        </div>

        <div className="vit__caps">
          {chapters.map((c, i) => (
            <div key={c.tab} role="tabpanel" id={`vit-panel-${i}`} aria-labelledby={`vit-tab-${i}`} hidden={i !== 0} className="vit__cap">
              <p className="vit__kicker">
                <span className="vit__num">
                  {String(i + 1).padStart(2, "0")} / {total}
                </span>
                {c.kicker}
              </p>
              <h2 className="vit__title">
                {c.title.split(" ").map((w, k) => (
                  <Fragment key={k}>
                    <span className="vit__w">
                      <span style={{ "--i": k } as React.CSSProperties}>{w}</span>
                    </span>{" "}
                  </Fragment>
                ))}
              </h2>
              <p className="vit__text">{c.text}</p>
              <div className="vit__actions">
                <Link href={c.cta.href} className="btn btn--primary" data-umami-event={c.cta.event}>
                  {c.cta.label}
                  <ArrowRight width={18} height={18} />
                </Link>
                {i > 0 ? (
                  <button type="button" className="vit__back" data-vit-back>
                    Vue d&apos;ensemble
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>

        <div className="vit__foot">
          <div className="vit__progress" aria-hidden="true">
            <span />
          </div>
          <p className="vit__hint">
            <span className="vit__hint-dot" aria-hidden="true" />
            Cliquez sur la voiture
          </p>
          <p className="vit__credit">Photo d&apos;illustration · véhicule hors stock</p>
        </div>
      </div>
    </section>
  );
}
