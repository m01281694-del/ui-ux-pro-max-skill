"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { sendContact, type ContactState } from "@/app/actions/contact";
import { AlertIcon, ArrowRight, Check } from "../icons";
import { Turnstile } from "./Turnstile";

interface Props {
  formToken: string;
  vehicleId?: string;
  vehicleLabel?: string;
  allowSell?: boolean;
  defaultTopic?: "general" | "sell";
  idPrefix?: string;
  /** Clé publique Cloudflare Turnstile ; absente = vérification désactivée. */
  turnstileSiteKey?: string | null;
}

const INITIAL: ContactState = { status: "idle", message: "", attempt: 0 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+()\d\s.-]{6,30}$/;

function validate(fd: FormData): Record<string, string> {
  const e: Record<string, string> = {};
  const name = String(fd.get("name") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim();
  const phone = String(fd.get("phone") ?? "").trim();
  const message = String(fd.get("message") ?? "").trim();
  if (name.length < 2) e.name = "Indiquez votre nom";
  if (!EMAIL_RE.test(email)) e.email = "Adresse e-mail invalide";
  if (phone && !PHONE_RE.test(phone)) e.phone = "Numéro de téléphone invalide";
  if (message.length < 10) e.message = "Votre message doit contenir au moins 10 caractères";
  if (message.length > 5000) e.message = "5000 caractères maximum";
  if (fd.get("privacy_consent") !== "on") e.privacy_consent = "Votre accord est nécessaire pour traiter la demande";
  return e;
}

export function ContactForm({ formToken, vehicleId, vehicleLabel, allowSell = false, defaultTopic = "general", idPrefix = "contact", turnstileSiteKey }: Props) {
  const [state, action, pending] = useActionState(sendContact, INITIAL);
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const formRef = useRef<HTMLFormElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  const errors = { ...(state.status === "error" ? state.fieldErrors : {}), ...clientErrors };
  const v = state.status === "error" ? state.values ?? {} : {};
  const id = (n: string) => `${idPrefix}-${n}`;
  const err = (n: string) =>
    errors[n] ? (
      <p className="field-error" id={id(`${n}-error`)}>
        {errors[n]}
      </p>
    ) : null;
  const aria = (n: string) => ({ "aria-invalid": errors[n] ? true : undefined, "aria-describedby": errors[n] ? id(`${n}-error`) : undefined });

  // Conversion mesurée (Umami, anonyme) uniquement après un enregistrement réellement réussi.
  useEffect(() => {
    if (state.status === "success") (window as Window & { umami?: { track: (e: string, d?: object) => void } }).umami?.track("demande-contact", { origine: idPrefix });
  }, [state.status, state.attempt, idPrefix]);

  if (state.status === "success") {
    return (
      <div className="alert alert--success" role="status" tabIndex={-1} ref={(el) => el?.focus()}>
        <Check />
        <div>
          <strong>Demande envoyée</strong>
          {state.message}
          <p style={{ marginTop: 10 }}>
            <Link href="/vehicules" className="link link--accent">
              Retour aux véhicules <ArrowRight width={16} height={16} />
            </Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <form
      key={state.attempt}
      ref={formRef}
      action={action}
      noValidate
      className="stack"
      style={{ "--gap": "18px" } as React.CSSProperties}
      onSubmit={(e) => {
        const found = validate(new FormData(e.currentTarget));
        setClientErrors(found);
        if (Object.keys(found).length) {
          e.preventDefault();
          const first = e.currentTarget.querySelector<HTMLElement>(`[name="${Object.keys(found)[0]}"]`);
          first?.focus();
        }
      }}
    >
      {vehicleId ? (
        <>
          <input type="hidden" name="vehicle_id" value={vehicleId} />
          <input type="hidden" name="topic" value="vehicle" />
          {vehicleLabel ? (
            <p className="hint">
              Demande concernant : <strong style={{ color: "var(--text)" }}>{vehicleLabel}</strong>
            </p>
          ) : null}
        </>
      ) : allowSell ? (
        <div className="field">
          <label className="label" htmlFor={id("topic")}>
            Objet de votre demande
          </label>
          <select className="select" id={id("topic")} name="topic" defaultValue={v.topic || defaultTopic}>
            <option value="general">Question générale / achat d&apos;un véhicule</option>
            <option value="sell">Proposer mon véhicule à DZ AUTO</option>
          </select>
        </div>
      ) : (
        <input type="hidden" name="topic" value="general" />
      )}

      <div className="form-grid">
        <div className="field">
          <label className="label" htmlFor={id("name")}>
            Nom <span className="req" aria-hidden="true">*</span>
          </label>
          <input className="input" id={id("name")} name="name" autoComplete="name" required maxLength={120} defaultValue={v.name} {...aria("name")} />
          {err("name")}
        </div>
        <div className="field">
          <label className="label" htmlFor={id("email")}>
            E-mail <span className="req" aria-hidden="true">*</span>
          </label>
          <input className="input" id={id("email")} name="email" type="email" autoComplete="email" inputMode="email" required maxLength={200} defaultValue={v.email} {...aria("email")} />
          {err("email")}
        </div>
        <div className="field full">
          <label className="label" htmlFor={id("phone")}>
            Téléphone <span className="hint">(facultatif)</span>
          </label>
          <input className="input" id={id("phone")} name="phone" type="tel" autoComplete="tel" inputMode="tel" maxLength={30} defaultValue={v.phone} {...aria("phone")} />
          {err("phone")}
        </div>
        <div className="field full">
          <label className="label" htmlFor={id("message")}>
            Message <span className="req" aria-hidden="true">*</span>
          </label>
          <textarea
            className="textarea"
            id={id("message")}
            name="message"
            required
            minLength={10}
            maxLength={5000}
            defaultValue={v.message}
            placeholder={vehicleId ? "Votre question sur ce véhicule…" : "Votre demande…"}
            {...aria("message")}
          />
          {err("message")}
        </div>
      </div>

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
            J&apos;accepte que mes données soient utilisées par DZ AUTO uniquement pour répondre à ma demande. Elles ne sont ni
            vendues ni utilisées à d&apos;autres fins. <Link href="/politique-de-confidentialite">Politique de confidentialité</Link>
          </span>
        </label>
        {err("privacy_consent")}
      </div>

      {turnstileSiteKey ? <Turnstile siteKey={turnstileSiteKey} /> : null}

      <div ref={statusRef} aria-live="polite">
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
              Envoyer la demande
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
