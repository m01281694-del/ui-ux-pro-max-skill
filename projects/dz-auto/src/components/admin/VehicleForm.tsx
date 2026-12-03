"use client";

import { startTransition, useActionState } from "react";
import { saveVehicleAction, type FormState } from "@/app/admin/actions";
import { AlertIcon, Check } from "../icons";
import { FUELS, STATUSES, TRANSMISSIONS, type Vehicle } from "@/lib/vehicles/constants";

const INITIAL: FormState = { status: "idle", message: "", attempt: 0 };

export function VehicleForm({ vehicle, reservedEnabled }: { vehicle?: Vehicle; reservedEnabled: boolean }) {
  const [state, action, pending] = useActionState(saveVehicleAction, INITIAL);
  const e = state.status === "error" ? state.fieldErrors ?? {} : {};
  const v = vehicle;
  const specs = v?.specifications.map((s) => `${s.label} : ${s.value}`).join("\n") ?? "";

  const text = (name: keyof Vehicle, label: string, opts: { required?: boolean; placeholder?: string; inputMode?: "numeric"; max?: number; hint?: string } = {}) => {
    const val = v?.[name];
    return (
      <div className="field">
        <label className="label" htmlFor={`f-${name}`}>
          {label} {opts.required ? <span className="req">*</span> : null}
        </label>
        <input
          className="input input--sm"
          id={`f-${name}`}
          name={name}
          defaultValue={val === null || val === undefined ? "" : String(val)}
          required={opts.required}
          placeholder={opts.placeholder}
          inputMode={opts.inputMode}
          maxLength={opts.max ?? 120}
          aria-invalid={e[name] ? true : undefined}
          aria-describedby={e[name] ? `e-${name}` : opts.hint ? `h-${name}` : undefined}
        />
        {opts.hint && !e[name] ? (
          <p className="hint" id={`h-${name}`}>
            {opts.hint}
          </p>
        ) : null}
        {e[name] ? (
          <p className="field-error" id={`e-${name}`}>
            {e[name]}
          </p>
        ) : null}
      </div>
    );
  };

  return (
    // Soumission manuelle : les champs ne sont pas réinitialisés si l'enregistrement échoue.
    <form
      onSubmit={(ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.currentTarget);
        startTransition(() => action(fd));
      }}
    >
      {v ? <input type="hidden" name="id" value={v.id} /> : null}

      <section className="card">
        <h2>Identification</h2>
        <div className="grid-3">
          {text("brand", "Marque", { required: true, placeholder: "Ex. Peugeot", max: 60 })}
          {text("model", "Modèle", { required: true, placeholder: "Ex. 308", max: 80 })}
          {text("version", "Version / finition", { placeholder: "Ex. GT Line 1.2 PureTech" })}
        </div>
      </section>

      <section className="card">
        <h2>Prix, année, kilométrage</h2>
        <div className="grid-3">
          {text("price", "Prix (€)", { inputMode: "numeric", placeholder: "Laisser vide = « Prix sur demande »", max: 14 })}
          {text("year", "Année", { inputMode: "numeric", placeholder: "Ex. 2019", max: 4 })}
          {text("mileage", "Kilométrage (km)", { inputMode: "numeric", placeholder: "Ex. 85000", max: 10 })}
        </div>
      </section>

      <section className="card">
        <h2>Caractéristiques</h2>
        <div className="grid-3">
          <div className="field">
            <label className="label" htmlFor="f-fuel">
              Énergie
            </label>
            <select className="select select--sm" id="f-fuel" name="fuel" defaultValue={v?.fuel ?? ""}>
              <option value="">Non renseignée</option>
              {Object.entries(FUELS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="f-transmission">
              Boîte de vitesses
            </label>
            <select className="select select--sm" id="f-transmission" name="transmission" defaultValue={v?.transmission ?? ""}>
              <option value="">Non renseignée</option>
              {Object.entries(TRANSMISSIONS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          {text("power_hp", "Puissance (ch)", { inputMode: "numeric", max: 5 })}
          {text("engine", "Motorisation", { placeholder: "Ex. 1.5 BlueHDi 130" })}
          {text("body_type", "Carrosserie", { placeholder: "Ex. Berline, SUV…", max: 60 })}
          {text("color", "Couleur", { max: 60 })}
          {text("doors", "Portes", { inputMode: "numeric", max: 1 })}
          {text("seats", "Places", { inputMode: "numeric", max: 2 })}
        </div>
        <div className="field" style={{ marginTop: 16 }}>
          <label className="label" htmlFor="f-specs">
            Équipements et caractéristiques complémentaires
          </label>
          <textarea className="textarea" id="f-specs" name="specifications" defaultValue={specs} rows={6} placeholder={"Une ligne par élément, au format « Libellé : valeur »\nEx. Crit'Air : 1\nEx. Première main : Oui"} />
          {e.specifications ? <p className="field-error">{e.specifications}</p> : <p className="hint">Seuls les éléments saisis sont affichés sur la fiche. 40 lignes maximum.</p>}
        </div>
      </section>

      <section className="card">
        <h2>Description</h2>
        <div className="field">
          <label className="label" htmlFor="f-description">
            Texte de présentation
          </label>
          <textarea className="textarea" id="f-description" name="description" defaultValue={v?.description ?? ""} rows={8} maxLength={8000} />
          {e.description ? <p className="field-error">{e.description}</p> : null}
        </div>
      </section>

      <section className="card">
        <h2>Statut et publication</h2>
        <div className="grid-3" style={{ alignItems: "end" }}>
          <div className="field">
            <label className="label" htmlFor="f-status">
              Disponibilité
            </label>
            <select className="select select--sm" id="f-status" name="status" defaultValue={v?.status ?? "available"}>
              {Object.entries(STATUSES)
                .filter(([k]) => k !== "reserved" || reservedEnabled || v?.status === "reserved")
                .map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
            </select>
          </div>
          <label className="switch">
            <input type="checkbox" name="published" defaultChecked={v?.published ?? false} />
            Publié sur le site
          </label>
          <label className="switch">
            <input type="checkbox" name="featured" defaultChecked={v?.featured ?? false} />
            Mis en avant (accueil)
          </label>
        </div>
        <p className="hint" style={{ marginTop: 12 }}>
          Un véhicule non publié reste un brouillon invisible du public. Un véhicule « Vendu » n&apos;apparaît plus dans le catalogue par
          défaut et sa fiche affiche clairement « Vendu ».
        </p>
      </section>

      <div className="sticky-actions" aria-live="polite">
        <button type="submit" className="btn btn--primary" disabled={pending}>
          {pending ? (
            <>
              <span className="spinner" aria-hidden="true" /> Enregistrement…
            </>
          ) : v ? (
            "Enregistrer les modifications"
          ) : (
            "Créer le véhicule"
          )}
        </button>
        {state.status === "success" ? (
          <span className="pill pill--on" role="status">
            <Check width={14} height={14} /> {state.message}
          </span>
        ) : null}
        {state.status === "error" ? (
          <span className="alert alert--error" role="alert" style={{ padding: "8px 12px" }}>
            <AlertIcon width={18} height={18} />
            <span>{state.message}</span>
          </span>
        ) : null}
      </div>
    </form>
  );
}
