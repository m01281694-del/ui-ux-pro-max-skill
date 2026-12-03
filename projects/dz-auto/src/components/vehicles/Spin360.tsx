"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SpinFrame } from "@/lib/vehicles/constants";

type Frame = Pick<SpinFrame, "id" | "url_lg" | "url_md" | "url_sm" | "width" | "height">;
type Status = "idle" | "loading" | "ready" | "error";

const CONCURRENCY = 4;

/** Ordre de chargement « grossier puis fin » : 1 image sur 8, puis 1 sur 4, 1 sur 2, puis le reste.
 *  La rotation devient utilisable très vite (images voisines affichées en attendant), puis s'affine. */
function loadOrder(n: number) {
  const out: number[] = [];
  const seen = new Set<number>();
  for (let s = 2 ** Math.floor(Math.log2(Math.max(1, n / 2))); s >= 1; s = Math.floor(s / 2)) {
    for (let i = 0; i < n; i += s) {
      if (seen.has(i)) continue;
      seen.add(i);
      out.push(i);
    }
    if (s === 1) break;
  }
  return out;
}

/**
 * Vue 360° à partir d'une séquence de VRAIES photos (aucune image de synthèse).
 * Glisser à la souris ou au doigt, flèches du clavier. Chargement progressif, différé jusqu'à l'approche
 * de la zone, indicateur de progression, gestion d'erreur, inertie désactivée si « réduire les animations ».
 */
export function Spin360({ frames, title }: { frames: Frame[]; title: string }) {
  const n = frames.length;
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgs = useRef<(HTMLImageElement | null)[]>([]);
  const pos = useRef(0); // position continue en « images »
  const drawn = useRef(-1);
  const raf = useRef(0);
  const [status, setStatus] = useState<Status>("idle");
  const [loaded, setLoaded] = useState(0);
  const [current, setCurrent] = useState(0);
  const [touched, setTouched] = useState(false);
  const [askToLoad, setAskToLoad] = useState(false);
  const ratio = frames[0] ? frames[0].width / frames[0].height : 3 / 2;

  const index = (p: number) => ((Math.round(p) % n) + n) % n;

  /** Dessine l'image demandée, ou la plus proche déjà chargée. */
  const draw = useCallback(
    (force = false) => {
      const c = canvasRef.current;
      const ctx = c?.getContext("2d");
      if (!c || !ctx) return;
      const want = index(pos.current);
      let pick = -1;
      for (let d = 0; d <= n / 2 && pick < 0; d++) {
        if (imgs.current[(want + d) % n]) pick = (want + d) % n;
        else if (imgs.current[(want - d + n) % n]) pick = (want - d + n) % n;
      }
      if (pick < 0 || (pick === drawn.current && !force)) return;
      drawn.current = pick;
      ctx.drawImage(imgs.current[pick]!, 0, 0, c.width, c.height);
      setCurrent(want);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [n],
  );

  // Taille du canevas = taille affichée × densité d'écran (plafonnée à 2 pour la mémoire).
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ro = new ResizeObserver(([e]) => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(e.contentRect.width * dpr);
      c.height = Math.round((e.contentRect.width / ratio) * dpr);
      draw(true);
    });
    ro.observe(c);
    return () => ro.disconnect();
  }, [ratio, draw]);

  // Chargement : seulement à l'approche de la zone ; sur « économie de données », à la demande.
  const start = useCallback(() => setStatus((s) => (s === "idle" ? "loading" : s)), []);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || status !== "idle") return;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        if (saveData) setAskToLoad(true);
        else start();
      },
      { rootMargin: "400px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [status, start]);

  useEffect(() => {
    if (status !== "loading") return;
    let cancelled = false;
    const width = (wrapRef.current?.clientWidth ?? 800) * Math.min(2, window.devicePixelRatio || 1);
    const urlOf = (f: Frame) => (width <= 700 ? f.url_sm : width <= 1400 ? f.url_md : f.url_lg);
    const queue = loadOrder(n);
    const pending: HTMLImageElement[] = [];
    let failed = 0;
    let done = 0;
    const coarse = Math.min(n, 8);

    const fetchOne = async (i: number, attempt = 0): Promise<void> => {
      const img = new Image();
      img.decoding = "async";
      pending.push(img);
      img.src = urlOf(frames[i]);
      try {
        await img.decode();
        if (cancelled) return;
        imgs.current[i] = img;
        done++;
        setLoaded(done);
        if (done === 1) draw(true);
        if (done >= coarse) setStatus((s) => (s === "loading" ? "ready" : s));
      } catch {
        if (cancelled) return;
        if (attempt < 1) return fetchOne(i, attempt + 1);
        failed++;
        if (failed > n * 0.25) setStatus("error");
      }
    };
    const worker = async () => {
      while (!cancelled && queue.length) await fetchOne(queue.shift()!);
    };
    Promise.all(Array.from({ length: CONCURRENCY }, worker)).then(() => {
      if (!cancelled && done > 0 && failed <= n * 0.25) setStatus("ready");
    });
    return () => {
      cancelled = true;
      for (const img of pending) if (!img.complete) img.src = "";
    };
  }, [status, n, frames, draw]);

  // Glisser + inertie.
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dragging = false;
    let lastX = 0;
    let lastT = 0;
    let velocity = 0; // images par ms
    const perPx = () => n / Math.max(320, el.clientWidth * 1.15); // un tour ≈ largeur de la zone

    const glide = () => {
      velocity *= 0.94;
      pos.current += velocity * 16;
      draw();
      if (Math.abs(velocity) > 0.0015) raf.current = requestAnimationFrame(glide);
    };
    const down = (e: PointerEvent) => {
      if (status === "idle") start();
      dragging = true;
      cancelAnimationFrame(raf.current);
      lastX = e.clientX;
      lastT = performance.now();
      velocity = 0;
      el.setPointerCapture(e.pointerId);
      setTouched(true);
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const now = performance.now();
      const dx = e.clientX - lastX;
      const delta = -dx * perPx();
      pos.current += delta;
      velocity = delta / Math.max(1, now - lastT);
      lastX = e.clientX;
      lastT = now;
      draw();
    };
    const up = () => {
      if (!dragging) return;
      dragging = false;
      if (!reduce && performance.now() - lastT < 80) raf.current = requestAnimationFrame(glide);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(raf.current);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [n, draw, status, start]);

  // Libère la mémoire des images décodées au démontage.
  useEffect(() => {
    const list = imgs.current;
    return () => {
      list.forEach((img) => img && (img.src = ""));
      list.length = 0;
    };
  }, []);

  const onKey = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : e.key === "PageUp" ? n / 8 : e.key === "PageDown" ? -n / 8 : 0;
    if (!step && e.key !== "Home") return;
    e.preventDefault();
    if (status === "idle") start();
    pos.current = e.key === "Home" ? 0 : Math.round(pos.current) + Math.round(step);
    setTouched(true);
    draw();
  };

  const pct = Math.round((loaded / n) * 100);
  const poster = frames[0];

  return (
    <div className="spin" ref={wrapRef} data-status={status} style={{ aspectRatio: String(ratio) }}>
      {poster ? (
        // L'image 1 sert d'affiche tant que la séquence n'est pas prête (pas de zone vide).
        <img className="spin__poster" src={poster.url_md} srcSet={`${poster.url_sm} 640w, ${poster.url_md} 1280w`} sizes="(max-width: 900px) 100vw, 60vw" alt="" loading="lazy" decoding="async" />
      ) : null}
      <canvas
        ref={canvasRef}
        className="spin__canvas"
        tabIndex={0}
        role="slider"
        aria-label={`Vue 360° — ${title}. Glissez ou utilisez les flèches gauche et droite pour faire tourner le véhicule.`}
        aria-valuemin={1}
        aria-valuemax={n}
        aria-valuenow={current + 1}
        aria-valuetext={`Angle ${current + 1} sur ${n}`}
        onKeyDown={onKey}
      />
      {status === "loading" || (status === "ready" && loaded < n) ? (
        <div className="spin__progress" aria-hidden="true">
          <span style={{ transform: `scaleX(${loaded / n})` }} />
        </div>
      ) : null}
      <div className="spin__hud" aria-live="polite">
        {status === "error" ? (
          <span className="spin__msg spin__msg--error">
            La vue 360° n&apos;a pas pu être chargée.{" "}
            <button
              type="button"
              className="spin__retry"
              onClick={() => {
                imgs.current = [];
                setLoaded(0);
                setStatus("loading");
              }}
            >
              Réessayer
            </button>
          </span>
        ) : askToLoad && status === "idle" ? (
          <button type="button" className="btn btn--primary btn--sm" onClick={start}>
            Charger la vue 360° ({n} photos)
          </button>
        ) : status === "loading" ? (
          <span className="spin__msg">Chargement de la vue 360°… {pct} %</span>
        ) : !touched && status === "ready" ? (
          <span className="spin__msg spin__hint">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              <path d="M7 9l-4 3 4 3M17 9l4 3-4 3M3 12h18" />
            </svg>
            Glissez pour faire tourner
          </span>
        ) : null}
      </div>
      <span className="spin__badge" aria-hidden="true">
        360°
      </span>
    </div>
  );
}
