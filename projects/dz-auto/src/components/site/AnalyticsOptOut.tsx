"use client";

import { useEffect, useState } from "react";

const KEY = "umami.disabled";

/** Opposition à la mesure d'audience : mémorisée dans ce navigateur (Umami la respecte nativement). */
export function AnalyticsOptOut() {
  const [disabled, setDisabled] = useState<boolean | null>(null);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture unique du stockage local après hydratation
      setDisabled(localStorage.getItem(KEY) === "1");
    } catch {
      setDisabled(false);
    }
  }, []);
  const toggle = () => {
    const next = !disabled;
    try {
      if (next) localStorage.setItem(KEY, "1");
      else localStorage.removeItem(KEY);
      setDisabled(next);
    } catch {
      /* stockage bloqué : rien n'est enregistré, l'état affiché ne change pas */
    }
  };
  if (disabled === null) return null;
  return (
    <div className="optout" role="group" aria-labelledby="optout-label">
      <p id="optout-label">
        Mesure d&apos;audience sur ce navigateur : <strong>{disabled ? "désactivée" : "activée"}</strong>
      </p>
      <button type="button" className="btn btn--ghost btn--sm" onClick={toggle} aria-pressed={disabled}>
        {disabled ? "Réactiver la mesure d'audience" : "Ne plus être compté"}
      </button>
    </div>
  );
}
