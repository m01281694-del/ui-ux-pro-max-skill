"use client";

import { useEffect, useRef, useState } from "react";

export interface Chapter {
  key: string;
  index: string;
  title: string;
  text: string;
  img: string; // nom de base dans /visuals (variantes -800 / -1400, .avif / .webp)
  alt: string;
}

/**
 * Récit au défilement : la photo reste fixée pendant que les chapitres défilent ; elle change en fondu
 * au chapitre actif. Un seul IntersectionObserver, aucune boucle d'animation. Sur mobile, chaque
 * chapitre porte sa propre photo (pas de zone collante sur petit écran).
 */
export function Story({ chapters }: { chapters: Chapter[] }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  const picture = (c: Chapter, cls: string, lazy = true) => (
    <picture className={cls}>
      <source type="image/avif" srcSet={`/visuals/${c.img}-800.avif 800w, /visuals/${c.img}-1400.avif 1400w`} sizes="(max-width: 900px) 100vw, 55vw" />
      <img
        src={`/visuals/${c.img}-1400.webp`}
        srcSet={`/visuals/${c.img}-800.webp 800w, /visuals/${c.img}-1400.webp 1400w`}
        sizes="(max-width: 900px) 100vw, 55vw"
        alt={c.alt}
        width={1400}
        height={933}
        loading={lazy ? "lazy" : undefined}
        decoding="async"
      />
    </picture>
  );

  return (
    <div className="story">
      <div className="story__stage" aria-hidden="true">
        {chapters.map((c, i) => (
          <div key={c.key} className="story__frame" data-on={i === active}>
            {picture(c, "story__pic")}
          </div>
        ))}
        <div className="story__count">
          <span>{String(active + 1).padStart(2, "0")}</span> / {String(chapters.length).padStart(2, "0")}
        </div>
      </div>
      <div className="story__chapters">
        {chapters.map((c, i) => (
          <article
            key={c.key}
            ref={(el) => {
              refs.current[i] = el;
            }}
            data-i={i}
            className="story__chapter"
            data-on={i === active}
          >
            {picture(c, "story__inline")}
            <span className="index">{c.index}</span>
            <h3 className="title-lg">{c.title}</h3>
            <p className="lead">{c.text}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
