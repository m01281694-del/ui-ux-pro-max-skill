"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { Close, Filter, Search } from "../icons";
import type { CatalogueFacets } from "@/lib/repo/vehicles";
import { FUELS, SORTS, STATUSES, TRANSMISSIONS, type VehicleStatus } from "@/lib/vehicles/constants";
import type { CatalogueFilters as Filters } from "@/lib/validation/schemas";

interface Props {
  filters: Filters;
  facets: CatalogueFacets;
  total: number;
  showReserved: boolean;
  children: ReactNode;
}

/**
 * Formulaire GET : fonctionne sans JavaScript (bouton « Appliquer »). Avec JavaScript, les filtres
 * s'appliquent immédiatement (recherche texte différée) sans recharger la page.
 */
export function CatalogueFilters({ filters, facets, total, showReserved, children }: Props) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const timer = useRef<number | undefined>(undefined);

  const apply = () => {
    const form = formRef.current;
    if (!form) return;
    const fd = new FormData(form);
    const qs = new URLSearchParams();
    const multi: Record<string, string[]> = {};
    for (const [k, v] of fd.entries()) {
      const val = String(v).trim();
      if (!val) continue;
      if (k === "fuel" || k === "transmission" || k === "availability") (multi[k] ??= []).push(val);
      else if (!(k === "sort" && val === "recent")) qs.set(k, val);
    }
    for (const [k, list] of Object.entries(multi)) qs.set(k, list.join(","));
    // Une marque différente invalide le modèle choisi.
    if (qs.get("brand") !== (filters.brand ?? null)) qs.delete("model");
    const s = qs.toString();
    startTransition(() => router.replace(`/vehicules${s ? `?${s}` : ""}`, { scroll: false }));
  };

  const onChange = (e: React.FormEvent<HTMLFormElement>) => {
    const t = e.target as HTMLInputElement;
    window.clearTimeout(timer.current);
    const delay = t.type === "search" || t.type === "text" || t.inputMode === "numeric" ? 450 : 0;
    timer.current = window.setTimeout(apply, delay);
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const fuels = (Object.keys(FUELS) as (keyof typeof FUELS)[]).filter((f) => facets.fuels.includes(f) || filters.fuel.includes(f));
  const transmissions = (Object.keys(TRANSMISSIONS) as (keyof typeof TRANSMISSIONS)[]).filter(
    (t) => facets.transmissions.includes(t) || filters.transmission.includes(t),
  );
  const statuses = (Object.keys(STATUSES) as VehicleStatus[]).filter((s) => s !== "reserved" || showReserved || filters.availability.includes(s));

  return (
    <div className="catalogue">
      {open ? <div className="scrim" onClick={() => setOpen(false)} aria-hidden="true" /> : null}
      <form
        id="filters"
        ref={formRef}
        className="filters"
        data-open={open}
        method="get"
        action="/vehicules"
        role="search"
        aria-label="Filtrer les véhicules"
        onChange={onChange}
        onSubmit={(e) => {
          e.preventDefault();
          window.clearTimeout(timer.current);
          apply();
          setOpen(false);
        }}
        data-pending={pending}
      >
        <div className="filters__head">
          <h2 className="filters__title">Filtres</h2>
          <div className="row" style={{ "--gap": "8px" } as React.CSSProperties}>
            <Link href="/vehicules" className="link" style={{ fontSize: ".85rem" }} scroll={false} onClick={(e) => {
              e.preventDefault();
              formRef.current?.reset();
              startTransition(() => router.replace("/vehicules", { scroll: false }));
            }}>
              Réinitialiser
            </Link>
            <button type="button" className="icon-btn filters__close" aria-label="Fermer les filtres" onClick={() => setOpen(false)}>
              <Close />
            </button>
          </div>
        </div>

        <div className="field">
          <label className="flabel" htmlFor="q">
            Recherche
          </label>
          <div style={{ position: "relative" }}>
            <Search width={18} height={18} style={{ position: "absolute", left: 14, top: "50%", translate: "0 -50%", color: "var(--text-3)" }} />
            <input id="q" name="q" type="search" className="input input--sm" placeholder="Marque, modèle…" defaultValue={filters.q ?? ""} style={{ paddingLeft: 40 }} maxLength={80} />
          </div>
        </div>

        {facets.brands.length ? (
          <div className="field">
            <label className="flabel" htmlFor="brand">
              Marque
            </label>
            <select id="brand" name="brand" className="select select--sm" defaultValue={filters.brand ?? ""} key={`b-${filters.brand}`}>
              <option value="">Toutes les marques</option>
              {facets.brands.map((b) => (
                <option key={b.brand} value={b.brand}>
                  {b.brand} ({b.count})
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {filters.brand && facets.models.length ? (
          <div className="field">
            <label className="flabel" htmlFor="model">
              Modèle
            </label>
            <select id="model" name="model" className="select select--sm" defaultValue={filters.model ?? ""} key={`m-${filters.brand}-${filters.model}`}>
              <option value="">Tous les modèles</option>
              {facets.models.map((m) => (
                <option key={m.model} value={m.model}>
                  {m.model} ({m.count})
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <fieldset>
          <legend>Prix (€)</legend>
          <div className="range">
            <input aria-label="Prix minimum" name="priceMin" inputMode="numeric" pattern="[0-9 ]*" className="input input--sm" placeholder="Min" defaultValue={filters.priceMin ?? ""} />
            <input aria-label="Prix maximum" name="priceMax" inputMode="numeric" pattern="[0-9 ]*" className="input input--sm" placeholder="Max" defaultValue={filters.priceMax ?? ""} />
          </div>
        </fieldset>

        <div className="field">
          <label className="flabel" htmlFor="kmMax">
            Kilométrage maximum
          </label>
          <input id="kmMax" name="kmMax" inputMode="numeric" pattern="[0-9 ]*" className="input input--sm" placeholder="Ex. 80000" defaultValue={filters.kmMax ?? ""} />
        </div>

        <fieldset>
          <legend>Année</legend>
          <div className="range">
            <input aria-label="Année minimum" name="yearMin" inputMode="numeric" pattern="[0-9]*" maxLength={4} className="input input--sm" placeholder="De" defaultValue={filters.yearMin ?? ""} />
            <input aria-label="Année maximum" name="yearMax" inputMode="numeric" pattern="[0-9]*" maxLength={4} className="input input--sm" placeholder="À" defaultValue={filters.yearMax ?? ""} />
          </div>
        </fieldset>

        {fuels.length ? (
          <fieldset>
            <legend>Énergie</legend>
            <div className="chips">
              {fuels.map((f) => (
                <label key={f} className="chip">
                  <input type="checkbox" name="fuel" value={f} defaultChecked={filters.fuel.includes(f)} />
                  <span>{FUELS[f]}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}

        {transmissions.length ? (
          <fieldset>
            <legend>Boîte de vitesses</legend>
            <div className="chips">
              {transmissions.map((t) => (
                <label key={t} className="chip">
                  <input type="checkbox" name="transmission" value={t} defaultChecked={filters.transmission.includes(t)} />
                  <span>{TRANSMISSIONS[t]}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}

        <fieldset>
          <legend>Disponibilité</legend>
          <div className="chips">
            {statuses.map((s) => (
              <label key={s} className="chip">
                <input type="checkbox" name="availability" value={s} defaultChecked={filters.availability.includes(s)} />
                <span>{STATUSES[s]}</span>
              </label>
            ))}
          </div>
          <p className="hint">Par défaut : véhicules disponibles{showReserved ? " et réservés" : ""}.</p>
        </fieldset>

        <button type="submit" className="btn btn--primary filters__apply">
          Afficher {total} résultat{total > 1 ? "s" : ""}
        </button>
        <noscript>
          <button type="submit" className="btn btn--primary">
            Appliquer les filtres
          </button>
        </noscript>
      </form>
      <div data-pending={pending} className="catalogue__results">
      <div className="toolbar">
          <p className="toolbar__count" aria-live="polite">
            <strong>{total}</strong> véhicule{total > 1 ? "s" : ""}
            {pending ? <span className="sr-only"> — mise à jour…</span> : null}
          </p>
          <div className="row" style={{ "--gap": "10px" } as React.CSSProperties}>
            <label className="sr-only" htmlFor="sort">
              Trier par
            </label>
            <select id="sort" name="sort" form="filters" className="select select--sm" defaultValue={filters.sort} key={filters.sort} style={{ width: "auto" }} onChange={() => {
              window.clearTimeout(timer.current);
              timer.current = window.setTimeout(apply, 0);
            }}>
              {(Object.keys(SORTS) as (keyof typeof SORTS)[]).map((k) => (
                <option key={k} value={k}>
                  {SORTS[k]}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn--ghost btn--sm filters-toggle" aria-expanded={open} aria-controls="filters" onClick={() => setOpen(true)}>
              <Filter width={16} height={16} /> Filtres
            </button>
          </div>
        </div>

        {children}
      </div>
    </div>
  );
}
