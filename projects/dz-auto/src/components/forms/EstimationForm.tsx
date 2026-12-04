"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import type { ContactState } from "@/app/actions/contact";
import { sendEstimation } from "@/app/actions/estimation";
import { VEHICLE_CONDITIONS } from "@/lib/estimation-conditions";
import { FUELS } from "@/lib/vehicles/constants";
import { AlertIcon, ArrowRight, Check } from "../icons";
import { Turnstile } from "./Turnstile";

const INITIAL: ContactState = { status: "idle", message: "", attempt: 0 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+()\d\s.-]{6,30}$/;
const MAX_YEAR = new Date().getFullYear() + 1;

function validate(fd: FormData): Record<string, string> {
  const e: Record<string, string> = {};
  const get = (k: string) => String(fd.get(k) ?? "").trim();
  if (!get("brand")) e.brand = "Indiquez la marque";
  if (!get("model")) e.model = "Indiquez le modèle";
  const year = get("year");
  if (year && (!/^\d{4}$/.test(year) || Number(year) < 1900 || Number(year) > MAX_YEAR)) e.year = `Année : entre 1900 et ${MAX_YEAR}`;
  const km = get("mileage").replace(/[\s.]/g, "").replace(/km$/i, "");
  if (km && !/^\d+$/.test(km)) e.mileage = "Kilométrage : nombre entier attendu";
  if (!get("condition")) e.condition = "Indiquez l'état du véhicule";
  if (get("name").length < 2) e.name = "Indiquez votre nom";
  if (!EMAIL_RE.test(get("email"))) e.email = "Adresse e-mail invalide";
  if (get("phone") && !PHONE_RE.test(get("phone"))) e.phone = "Numéro de téléphone invalide";
  if (get("details").length > 3000) e.details = "3000 caractères maximum";
  if (fd.get("privacy_consent") !== "on") e.privacy_consent = "Votre accord est nécessaire pour traiter la demande";
  return e;
}

export function EstimationForm({ formToken, turnstileSiteKey }: { formToken: string; turnstileSiteKey?: string | null }) {
  const [state, action, pending] = useActionState(sendEstimation, INITIAL);
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});

  const errors = { ...(state.status === "error" ? state.fieldErrors : {}), ...clientErrors };
  const v = state.status === "error" ? (state.values ?? {}) : {};
  const id = (n: string) => `estimation-${n}`;
  const err = (n: string) =>
    errors[n] ? (
      <p className="field-error" id={id(`${n}-error`)}>
        {errors[n]}
      </p>
    ) : null;
  const aria = (n: string) => ({ "aria-invalid": errors[n] ? true : undefined, "aria-describedby": errors[n] ? id(`${n}-error`) : undefined });
  const req = (
    <span className="req" aria-hidden="true">
      *
    </span>
  );

  useEffect(() => {
    if (state.status === "success") (window as Window & { umami?: { track: (e: string, d?: object) => void } }).umami?.track("demande-estimation");
  }, [state.status, state.attempt]);

  if (state.status === "success") {
    return (
      <div className="alert alert--success" role="status" tabIndex={-1} ref={(el) => el?.focus()}>
        <Check />
        <div>
          <strong>Demande envoyée</strong>
          {state.message}
          <p style={{ marginTop: 10 }}>
            <Link href="/" className="link link--accent">
              Retour à l&apos;accueil <ArrowRight width={16} height={16} />
            </Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <form
      key={state.attempt}
      action={action}
      noValidate
      className="stack"
      style={{ "--gap": "18px" } as React.CSSProperties}
      onSubmit={(e) => {
        const found = validate(new FormData(e.currentTarget));
        setClientErrors(found);
        if (Object.keys(found).length) {
          e.preventDefault();
          e.currentTarget.querySelector<HTMLElement>(`[name="${Object.keys(found)[0]}"]`)?.focus();
        }
      }}
    >
      <fieldset className="stack fieldset" style={{ "--gap": "18px" } as React.CSSProperties}>
        <legend className="title-sm">Votre véhicule</legend>
        <div className="form-grid">
          <div className="field">
            <label className="label" htmlFor={id("brand")}>
              Marque {req}
            </label>
            <input className="input" id={id("brand")} name="brand" required maxLength={60} placeholder="Ex. : Peugeot" defaultValue={v.brand} {...aria("brand")} />
            {err("brand")}
          </div>
          <div className="field">
            <label className="label" htmlFor={id("model")}>
              Modèle {req}
            </label>
            <input className="input" id={id("model")} name="model" required maxLength={80} placeholder="Ex. : 206" defaultValue={v.model} {...aria("model")} />
            {err("model")}
          </div>
          <div className="field">
            <label className="label" htmlFor={id("year")}>
              Année <span className="hint">(facultatif)</span>
            </label>
            <input className="input" id={id("year")} name="year" inputMode="numeric" maxLength={4} placeholder="Ex. : 2006" defaultValue={v.year} {...aria("year")} />
            {err("year")}
          </div>
          <div className="field">
            <label className="label" htmlFor={id("mileage")}>
              Kilométrage <span className="hint">(facultatif)</span>
            </label>
            <input className="input" id={id("mileage")} name="mileage" inputMode="numeric" maxLength={12} placeholder="Ex. : 185000" defaultValue={v.mileage} {...aria("mileage")} />
            {err("mileage")}
          </div>
          <div className="field">
            <label className="label" htmlFor={id("fuel")}>
              Carburant <span className="hint">(facultatif)</span>
            </label>
            <select className="select" id={id("fuel")} name="fuel" defaultValue={v.fuel ?? ""}>
              <option value="">Je ne sais pas</option>
              {Object.entries(FUELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor={id("condition")}>
              État {req}
            </label>
            <select className="select" id={id("condition")} name="condition" required defaultValue={v.condition ?? ""} {...aria("condition")}>
              <option value="" disabled>
                Choisir…
              </option>
              {Object.entries(VEHICLE_CONDITIONS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
            {err("condition")}
          </div>
          <div className="field full">
            <label className="label" htmlFor={id("details")}>
              Précisions <span className="hint">(facultatif)</span>
            </label>
            <textarea
              className="textarea"
              id={id("details")}
              name="details"
              maxLength={3000}
              defaultValue={v.details}
              placeholder="Dégâts, panne, contrôle technique, carte grise, où se trouve le véhicule…"
              {...aria("details")}
            />
            {err("details")}
          </div>
        </div>
      </fieldset>

      <fieldset className="stack fieldset" style={{ "--gap": "18px" } as React.CSSProperties}>
        <legend className="title-sm">Vos coordonnées</legend>
        <div className="form-grid">
          <div className="field">
            <label className="label" htmlFor={id("name")}>
              Nom {req}
            </label>
            <input className="input" id={id("name")} name="name" autoComplete="name" required maxLength={120} defaultValue={v.name} {...aria("name")} />
            {err("name")}
          </div>
          <div className="field">
            <label className="label" htmlFor={id("phone")}>
              Téléphone <span className="hint">(recommandé)</span>
            </label>
            <input className="input" id={id("phone")} name="phone" type="tel" autoComplete="tel" inputMode="tel" maxLength={30} defaultValue={v.phone} {...aria("phone")} />
            {err("phone")}
          </div>
          <div className="field full">
            <label className="label" htmlFor={id("email")}>
              E-mail {req}
            </label>
            <input className="input" id={id("email")} name="email" type="email" autoComplete="email" inputMode="email" required maxLength={200} defaultValue={v.email} {...aria("email")} />
            {err("email")}
          </div>
        </div>
      </fieldset>

      {/* Champ piège invisible pour les robots — ne pas remplir. */}
      <div className="hp" aria-hidden="true">
        <label htmlFor={id("website")}>Site web</label>
        <input id={id("website")} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <input type="hidden" name="form_token" value={formToken} />

      <div className="field">
        <label className="check" htmlFor={id("consent")}>
          <input id={id("consent")} name="privacy_consent" type="checkbox" required {...aria("privacy_consent")} />
          <span>
            J&apos;accepte que mes données soient utilisées par ZD AUTO uniquement pour répondre à ma demande d&apos;estimation. Elles ne
            sont ni vendues ni utilisées à d&apos;autres fins. <Link href="/politique-de-confidentialite">Politique de confidentialité</Link>
          </span>
        </label>
        {err("privacy_consent")}
      </div>

      {turnstileSiteKey ? <Turnstile siteKey={turnstileSiteKey} /> : null}

      <div aria-live="polite">
        {state.status === "error" ? (
          <div className="alert alert--error" role="alert">
            <AlertIcon />
            <div>
              <strong>La demande n&apos;a pas été envoyée</strong>
              {state.message}
            </div>
          </div>
        ) : null}
      </div>

      <div className="row form-submit">
        <button type="submit" className="btn btn--primary" disabled={pending} aria-disabled={pending} data-magnetic>
          {pending ? (
            <>
              <span className="spinner" aria-hidden="true" /> Envoi en cours…
            </>
          ) : (
            <>
              Demander une estimation
              <span className="btn__icon">
                <ArrowRight width={18} height={18} />
              </span>
            </>
          )}
        </button>
        <p className="hint">* Champs obligatoires</p>
      </div>
    </form>
  );
}
