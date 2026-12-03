"use client";

import { useEffect, useState } from "react";

/** Onglets collants de la fiche : ancres vers les sections réellement présentes, onglet actif suivi au défilement. */
export function VehicleTabs({ tabs }: { tabs: { id: string; label: string }[] }) {
  const [active, setActive] = useState(tabs[0]?.id);

  useEffect(() => {
    const els = tabs.map((t) => document.getElementById(t.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-35% 0px -60% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [tabs]);

  if (tabs.length < 2) return null;
  return (
    <nav className="vtabs" aria-label="Sections de la fiche">
      <div className="container">
        <ul className="vtabs__list">
          {tabs.map((t) => (
            <li key={t.id}>
              <a href={`#${t.id}`} className="vtabs__link" aria-current={active === t.id ? "true" : undefined}>
                {t.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
