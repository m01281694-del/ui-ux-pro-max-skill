/**
 * Moteur de la vitrine interactive (sans dépendance, DOM pur) : il est monté par <Showroom/> côté React,
 * et peut aussi être chargé tel quel dans une maquette statique.
 *
 * Le balisage (rendu serveur) porte tout le contenu : onglets, panneaux et points d'intérêt. Ce script ne fait
 * que piloter l'état (chapitre actif), le « travelling » de caméra vers le point choisi, la parallaxe douce
 * et le reflet qui suit le pointeur. Sans JavaScript, la vue d'ensemble et son contenu restent lisibles.
 */
export function mountShowroom(root: HTMLElement): () => void {
  const q = <T extends Element>(s: string) => Array.from(root.querySelectorAll<T & HTMLElement>(s));
  const stage = root.querySelector<HTMLElement>("[data-vit-stage]");
  const cam = root.querySelector<HTMLElement>("[data-vit-cam]");
  const par = root.querySelector<HTMLElement>("[data-vit-par]");
  const car = root.querySelector<HTMLElement>("[data-vit-car]");
  const ink = root.querySelector<HTMLElement>("[data-vit-ink]");
  const tablist = root.querySelector<HTMLElement>("[role=tablist]");
  const tabs = q<HTMLButtonElement>("[role=tab]");
  const panels = q<HTMLElement>("[role=tabpanel]");
  const spots = q<HTMLButtonElement>("[data-vit-goto]");
  const backs = q<HTMLButtonElement>("[data-vit-back]");
  if (!stage || !cam || !par || !car || !tablist || tabs.length === 0) return () => {};

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  let current = Number(root.dataset.chapter ?? 0) || 0;
  const off: (() => void)[] = [];
  const on = <K extends keyof HTMLElementEventMap>(el: EventTarget, type: K | string, fn: (e: HTMLElementEventMap[K]) => void, opts?: AddEventListenerOptions) => {
    el.addEventListener(type, fn as EventListener, opts);
    off.push(() => el.removeEventListener(type, fn as EventListener, opts));
  };

  const spotFor = (i: number) => spots.find((s) => Number(s.dataset.vitGoto) === i);

  /** Cadre la caméra : le point d'intérêt vient se placer au centre de la composition, puis zoom. */
  function frame() {
    const W = stage!.clientWidth;
    const H = stage!.clientHeight;
    const spot = current > 0 ? spotFor(current) : undefined;
    if (!spot) {
      cam!.style.transform = "translate3d(0px, 0px, 0px) scale(1)";
      cam!.style.setProperty("--s", "1");
      return;
    }
    const x = Number(spot.dataset.x) / 100;
    const y = Number(spot.dataset.y) / 100;
    const wide = W > 900;
    const s = Number(spot.dataset.zoom || 1.8) * (wide ? 1 : 0.8);
    // Position non transformée du point dans la scène.
    const px = car!.offsetLeft + x * car!.offsetWidth;
    const py = car!.offsetTop + y * car!.offsetHeight;
    // Cible : à droite de la légende sur grand écran, au-dessus d'elle sur mobile.
    const tx = (wide ? 0.66 : 0.5) * W - s * px;
    const ty = (wide ? 0.42 : 0.3) * H - s * py;
    cam!.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0px) scale(${s})`;
    cam!.style.setProperty("--s", String(s));
  }

  function placeInk() {
    const tab = tabs[current];
    if (!ink || !tab) return;
    ink.style.setProperty("--x", `${tab.offsetLeft}px`);
    ink.style.setProperty("--w", `${tab.offsetWidth}px`);
  }

  function select(i: number, opts: { focusTab?: boolean } = {}) {
    const n = Math.max(0, Math.min(tabs.length - 1, i));
    current = n;
    root.dataset.chapter = String(n);
    root.style.setProperty("--chapter", String(n));
    tabs.forEach((t, k) => {
      const on = k === n;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach((p, k) => {
      p.hidden = k !== n;
    });
    spots.forEach((s) => {
      const on = Number(s.dataset.vitGoto) === n;
      s.setAttribute("aria-pressed", String(on));
      s.dataset.active = String(on);
    });
    backs.forEach((b) => (b.hidden = n === 0));
    if (opts.focusTab) tabs[n]?.focus();
    placeInk();
    frame();
  }

  // Onglets : clic + flèches / Origine / Fin (motif ARIA « tabs » à activation automatique).
  tabs.forEach((t, k) => on(t, "click", () => select(k)));
  on(tablist, "keydown", (e: KeyboardEvent) => {
    const keys: Record<string, number> = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: tabs.length - 1 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    const next = (keys[e.key] + tabs.length) % tabs.length;
    select(next, { focusTab: true });
  });

  // Points d'intérêt sur la voiture.
  spots.forEach((s) =>
    on(s, "click", (e: MouseEvent) => {
      e.stopPropagation();
      const k = Number(s.dataset.vitGoto);
      select(k === current ? 0 : k);
    }),
  );
  backs.forEach((b) => on(b, "click", () => select(0, { focusTab: true })));

  // Clic n'importe où sur la voiture : on va au point d'intérêt le plus proche (ou on ressort s'il est déjà actif).
  on(car, "click", (e: MouseEvent) => {
    const r = car.getBoundingClientRect();
    const cx = ((e.clientX - r.left) / r.width) * 100;
    const cy = ((e.clientY - r.top) / r.height) * 100;
    let best: HTMLElement | undefined;
    let dist = Infinity;
    for (const s of spots) {
      const d = Math.hypot(Number(s.dataset.x) - cx, (Number(s.dataset.y) - cy) * 0.6);
      if (d < dist) {
        dist = d;
        best = s;
      }
    }
    if (!best) return;
    const k = Number(best.dataset.vitGoto);
    select(k === current ? 0 : k);
  });

  // Échap : retour à la vue d'ensemble.
  on(root, "keydown", (e: KeyboardEvent) => {
    if (e.key === "Escape" && current !== 0) {
      e.preventDefault();
      select(0, { focusTab: true });
    }
  });

  // Parallaxe douce + reflet qui suit le pointeur (souris uniquement, jamais en mouvement réduit).
  let raf = 0;
  let mx = 0.5;
  let my = 0.5;
  const paint = () => {
    raf = 0;
    par.style.transform = `translate3d(${((0.5 - mx) * 18).toFixed(2)}px, ${((0.5 - my) * 10).toFixed(2)}px, 0px)`;
    const r = car.getBoundingClientRect();
    const sx = ((mx * stage.clientWidth - (r.left - stage.getBoundingClientRect().left)) / r.width) * 100;
    const sy = ((my * stage.clientHeight - (r.top - stage.getBoundingClientRect().top)) / r.height) * 100;
    car.style.setProperty("--mx", `${sx.toFixed(1)}%`);
    car.style.setProperty("--my", `${sy.toFixed(1)}%`);
  };
  on(stage, "pointermove", (e: PointerEvent) => {
    if (reduce.matches || !fine.matches) return;
    const r = stage.getBoundingClientRect();
    mx = (e.clientX - r.left) / r.width;
    my = (e.clientY - r.top) / r.height;
    root.dataset.hover = "true";
    if (!raf) raf = requestAnimationFrame(paint);
  });
  on(stage, "pointerleave", () => {
    root.dataset.hover = "false";
    mx = 0.5;
    my = 0.5;
    if (!raf) raf = requestAnimationFrame(paint);
  });

  const ro = new ResizeObserver(() => {
    placeInk();
    frame();
  });
  ro.observe(stage);
  off.push(() => ro.disconnect());

  select(current);
  // Laisse le premier rendu se poser avant de lancer l'introduction (CSS).
  const t = requestAnimationFrame(() => requestAnimationFrame(() => (root.dataset.ready = "true")));
  off.push(() => cancelAnimationFrame(t));

  return () => {
    if (raf) cancelAnimationFrame(raf);
    off.forEach((f) => f());
  };
}
