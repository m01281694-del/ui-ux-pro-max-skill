"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Rotate } from "../icons";
import type { Quality } from "../three/CarModel";
import type { SceneLayout, ScenePhase } from "../three/HeroScene";

const HeroScene = dynamic(() => import("../three/HeroScene"), { ssr: false, loading: () => null });

type Mode = "detecting" | "auto" | "on-demand" | "poster";
type Curtain = "on" | "leaving" | "gone";

const CURTAIN_MS = 2400;
const CURTAIN_LEAVE_MS = 1100;
const TEXT_AFTER_PLAY_MS = 2300;

/** Si le module 3D échoue (réseau, pilote), on garde l'affiche : la navigation n'est jamais bloquée. */
class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function detectWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function HeroExperience() {
  const heroRef = useRef<HTMLElement>(null);
  const playRef = useRef(false);
  const scrollRef = useRef(0);
  const nudgeRef = useRef(0);

  const [mode, setMode] = useState<Mode>("detecting");
  const [load3d, setLoad3d] = useState(false);
  const [quality, setQuality] = useState<Quality>("low");
  const [layout, setLayout] = useState<SceneLayout>("desktop");
  const [phase, setPhase] = useState<ScenePhase>("settled");
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(true);
  const [curtain, setCurtain] = useState<Curtain>("gone");
  const [textIn, setTextIn] = useState(false);
  const [failed, setFailed] = useState(false);
  const readyRef = useRef(false);
  const phaseRef = useRef<ScenePhase>("settled");

  const revealText = useCallback(() => {
    document.documentElement.classList.remove("intro-on");
    setTextIn(true);
  }, []);

  // 1. Détection des capacités : WebGL, mouvement réduit, type d'écran.
  //    Ces informations n'existent que dans le navigateur : elles sont lues une
  //    seule fois après l'hydratation (le rendu serveur affiche l'affiche statique).
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(pointer: fine)").matches;
    const wide = window.innerWidth >= 1024;
    const cores = navigator.hardwareConcurrency || 4;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    const introOn = document.documentElement.classList.contains("intro-on");
    const webgl = detectWebGL();

    setLayout(window.innerWidth < 760 ? "mobile" : "desktop");
    let nextMode: Mode;
    if (!webgl) nextMode = "poster";
    else if (fine && !saveData) nextMode = "auto"; // ordinateur : la scène se charge d'elle-même
    else nextMode = "on-demand"; // mobile / tablette : version allégée, 3D sur demande
    setMode(nextMode);
    setQuality(fine && wide && cores >= 4 ? "high" : "low");
    const nextPhase: ScenePhase = reduced ? "static" : introOn && nextMode === "auto" ? "intro" : "settled";
    phaseRef.current = nextPhase;
    setPhase(nextPhase);
    if (nextMode === "auto") setLoad3d(true);

    if (introOn) {
      try {
        sessionStorage.setItem("dz-intro", "1");
      } catch {
        /* navigation privée */
      }
      setCurtain("on");
    } else {
      setTextIn(true);
    }
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  // 2. Rideau d'introduction (identité DZ AUTO), puis cinématique 3D ou révélation directe.
  const endCurtain = useCallback(
    (skipped: boolean) => {
      setCurtain("leaving");
      window.setTimeout(() => setCurtain("gone"), CURTAIN_LEAVE_MS);
      if (!skipped && phaseRef.current === "intro" && readyRef.current) {
        playRef.current = true;
        window.setTimeout(revealText, TEXT_AFTER_PLAY_MS);
      } else {
        if (phaseRef.current === "intro") {
          phaseRef.current = "settled";
          setPhase("settled");
          setReady(false);
          readyRef.current = false;
        }
        window.setTimeout(revealText, skipped ? 0 : 250);
      }
    },
    [revealText],
  );

  useEffect(() => {
    if (curtain !== "on") return;
    const t = window.setTimeout(() => endCurtain(false), CURTAIN_MS);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        window.clearTimeout(t);
        endCurtain(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [curtain, endCurtain]);

  // 3. La scène ne calcule que lorsqu'elle est visible (onglet actif + héros à l'écran).
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    let inView = true;
    const update = () => setActive(inView && document.visibilityState === "visible");
    const io = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      update();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        scrollRef.current = Math.min(1, Math.max(0, window.scrollY / Math.max(1, el.offsetHeight)));
      });
    };
    const onResize = () => setLayout(window.innerWidth < 760 ? "mobile" : "desktop");
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
    };
  }, []);

  const onReady = useCallback(() => {
    readyRef.current = true;
    setReady(true);
  }, []);
  const onLost = useCallback(() => {
    setFailed(true);
    setReady(false);
  }, []);

  const live = load3d && ready && !failed;
  const interactive = live && layout === "desktop";

  return (
    <section
      ref={heroRef}
      className="hero"
      aria-labelledby="hero-title"
      data-mode={mode}
      data-live={live}
      data-reveal-text={textIn}
    >
      <div className="hero__stage">
        <picture>
          <source media="(max-width: 759px)" srcSet="/visuals/hero-mobile-860.webp" />
          <source media="(min-width: 1500px)" srcSet="/visuals/hero-desktop-2400.webp" />
          <img
            className="hero__poster"
            src="/visuals/hero-desktop-1400.webp"
            alt=""
            width={1400}
            height={788}
            fetchPriority="high"
            decoding="async"
          />
        </picture>
        {load3d && !failed ? (
          <div className="hero__canvas" data-cursor={interactive ? "drag" : undefined}>
            <SceneBoundary onError={onLost}>
              <HeroScene
                key={phase}
                quality={quality}
                phase={phase}
                layout={layout}
                playRef={playRef}
                scrollRef={scrollRef}
                nudgeRef={nudgeRef}
                active={active}
                onReady={onReady}
                onContextLost={onLost}
              />
            </SceneBoundary>
          </div>
        ) : null}
        <div className="hero__vignette" />
      </div>

      <div className="container hero__content">
        <p className="eyebrow hero__kicker">Achat · Revente · Marseille</p>
        <h1 id="hero-title" className="hero__title">
          <span className="line">
            <span style={{ "--i": 0 } as React.CSSProperties}>L&apos;automobile,</span>
          </span>{" "}
          <span className="line">
            <span style={{ "--i": 1 } as React.CSSProperties}>une autre</span>
          </span>{" "}
          <span className="line">
            <span style={{ "--i": 2 } as React.CSSProperties} className="metal">
              dimension.
            </span>
          </span>
        </h1>
        <p className="hero__lead">
          DZ AUTO achète et revend des véhicules automobiles à Marseille et dans ses environs. Parcourez les véhicules disponibles et
          échangez directement avec nous.
        </p>
        <div className="hero__ctas">
          <Link href="/vehicules" className="btn btn--primary" data-magnetic>
            Découvrir les véhicules
            <span className="btn__icon">
              <ArrowRight width={18} height={18} />
            </span>
          </Link>
          <Link href="/contact" className="btn btn--ghost" data-magnetic>
            Contacter DZ AUTO
          </Link>
          {mode === "on-demand" && !load3d ? (
            <button type="button" className="btn btn--ghost hero__explore" onClick={() => setLoad3d(true)}>
              <Rotate width={18} height={18} /> Explorer en 3D
            </button>
          ) : null}
          {mode === "on-demand" && load3d && !live && !failed ? (
            <span className="btn btn--ghost hero__explore" role="status">
              <span className="spinner" aria-hidden="true" /> Chargement de la 3D…
            </span>
          ) : null}
        </div>
      </div>

      <div className="container hero__meta">
        <a href="#univers" className="scroll-cue">
          <span className="scroll-cue__track" aria-hidden="true" />
          Défiler
        </a>
        <p className="hero__note">Modèle 3D conceptuel · illustration, hors stock</p>
        {interactive ? (
          <div className="hero__hint">
            <button type="button" className="icon-btn" aria-label="Pivoter le modèle vers la gauche" onClick={() => (nudgeRef.current -= 0.6)}>
              <Rotate style={{ transform: "scaleX(-1)" }} />
            </button>
            <span>Glissez pour pivoter</span>
            <button type="button" className="icon-btn" aria-label="Pivoter le modèle vers la droite" onClick={() => (nudgeRef.current += 0.6)}>
              <Rotate />
            </button>
          </div>
        ) : null}
      </div>

      <div className="intro" data-state={curtain} aria-hidden={curtain === "gone"}>
        <div className="intro__sweep" aria-hidden="true" />
        <div className="intro__brand">
          <p className="intro__word">
            <span className="sr-only">DZ AUTO</span>
            {"DZ AUTO".split("").map((ch, i) => (
              <span key={i} style={{ "--i": i } as React.CSSProperties} aria-hidden="true">
                {ch === " " ? " " : ch}
              </span>
            ))}
          </p>
          <span className="intro__line" aria-hidden="true" />
          <p className="intro__tag">Drive the experience</p>
        </div>
        <div className="intro__progress" aria-hidden="true">
          <span style={{ "--intro-ms": `${CURTAIN_MS}ms` } as React.CSSProperties} />
        </div>
        {curtain === "on" ? (
          <button type="button" className="btn btn--ghost btn--sm intro__skip" onClick={() => endCurtain(true)}>
            Passer l&apos;introduction
          </button>
        ) : null}
      </div>
    </section>
  );
}
