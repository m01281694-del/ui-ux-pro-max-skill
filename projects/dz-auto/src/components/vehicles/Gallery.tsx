"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CarIcon, ChevronLeft, ChevronRight, Close, Expand } from "../icons";
import type { VehicleImage } from "@/lib/vehicles/constants";

interface Props {
  images: VehicleImage[];
  title: string;
  sold?: boolean;
}

/** Galerie : image principale, vignettes, clavier, balayage tactile et vue immersive plein écran. */
export function Gallery({ images, title, sold = false }: Props) {
  const [index, setIndex] = useState(0);
  const [immersive, setImmersive] = useState(false);
  const touchX = useRef<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const count = images.length;

  const go = useCallback((d: number) => setIndex((i) => (i + d + count) % count), [count]);

  useEffect(() => {
    thumbsRef.current?.querySelector<HTMLElement>(`[data-i="${index}"]`)?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [index]);

  useEffect(() => {
    if (!immersive) return;
    closeRef.current?.focus();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setImmersive(false);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    const opener = openerRef.current;
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [immersive, go]);

  if (!count) {
    return (
      <div className="gallery__main" style={{ cursor: "default", display: "grid", placeItems: "center" }}>
        <div className="vcard__noimg">
          <div style={{ textAlign: "center" }}>
            <CarIcon />
            Photos à venir
          </div>
        </div>
      </div>
    );
  }

  const img = images[index];
  const alt = (i: number) => images[i].alt || `${title} — photo ${i + 1} sur ${count}`;
  const swipe = {
    onTouchStart: (e: React.TouchEvent) => (touchX.current = e.touches[0].clientX),
    onTouchEnd: (e: React.TouchEvent) => {
      if (touchX.current === null) return;
      const dx = e.changedTouches[0].clientX - touchX.current;
      if (Math.abs(dx) > 45) go(dx < 0 ? 1 : -1);
      touchX.current = null;
    },
  };

  return (
    <div className="gallery" aria-roledescription="galerie" aria-label={`Photos — ${title}`}>
      <div style={{ position: "relative" }} {...swipe}>
        <button
          ref={openerRef}
          type="button"
          className="gallery__main"
          onClick={() => setImmersive(true)}
          aria-label={`Agrandir la photo ${index + 1} en vue immersive`}
          data-cursor="view"
          data-cursor-label="ZOOM"
        >
          <img
            key={img.id}
            src={img.url_md}
            srcSet={`${img.url_sm} 640w, ${img.url_md} 1280w, ${img.image_url} 2000w`}
            sizes="(max-width: 1020px) 100vw, 60vw"
            alt={alt(index)}
            width={img.width}
            height={img.height}
            fetchPriority={index === 0 ? "high" : undefined}
            style={{ filter: sold ? "grayscale(.6)" : undefined, ...(img.blur ? { backgroundImage: `url(${img.blur})`, backgroundSize: "cover" } : {}) }}
          />
        </button>
        {count > 1 ? (
          <>
            <button type="button" className="gallery__nav gallery__nav--prev" onClick={() => go(-1)} aria-label="Photo précédente">
              <ChevronLeft />
            </button>
            <button type="button" className="gallery__nav gallery__nav--next" onClick={() => go(1)} aria-label="Photo suivante">
              <ChevronRight />
            </button>
          </>
        ) : null}
        <span className="badge badge--plain gallery__count" aria-live="polite">
          <Expand width={14} height={14} /> {index + 1} / {count}
        </span>
      </div>
      {count > 1 ? (
        <div className="gallery__thumbs" ref={thumbsRef}>
          {images.map((im, i) => (
            <button key={im.id} type="button" className="gallery__thumb" data-i={i} aria-current={i === index} aria-label={`Afficher la photo ${i + 1}`} onClick={() => setIndex(i)}>
              <img src={im.url_sm} alt="" width={160} height={120} loading="lazy" decoding="async" />
            </button>
          ))}
        </div>
      ) : null}

      {immersive ? (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={`Vue immersive — ${title}`} {...swipe}>
          <div className="lightbox__bar">
            <span>
              {index + 1} / {count}
            </span>
            <button ref={closeRef} type="button" className="icon-btn" onClick={() => setImmersive(false)} aria-label="Fermer la vue immersive">
              <Close />
            </button>
          </div>
          <div className="lightbox__img">
            <img key={`lb-${img.id}`} src={img.image_url} alt={alt(index)} width={img.width} height={img.height} />
            {count > 1 ? (
              <>
                <button type="button" className="gallery__nav gallery__nav--prev" onClick={() => go(-1)} aria-label="Photo précédente">
                  <ChevronLeft />
                </button>
                <button type="button" className="gallery__nav gallery__nav--next" onClick={() => go(1)} aria-label="Photo suivante">
                  <ChevronRight />
                </button>
              </>
            ) : null}
          </div>
          <p className="hint" style={{ textAlign: "center" }}>
            Flèches du clavier ou balayage pour naviguer · Échap pour fermer
          </p>
        </div>
      ) : null}
    </div>
  );
}
