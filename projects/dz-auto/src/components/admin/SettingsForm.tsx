"use client";

import { startTransition, useActionState } from "react";
import { saveSettingsAction, type FormState } from "@/app/admin/actions";
import { AlertIcon, Check } from "../icons";
import type { SiteSettings } from "@/lib/settings";

const INITIAL: FormState = { status: "idle", message: "", attempt: 0 };

export function SettingsForm({ settings, mailEnv }: { settings: SiteSettings; mailEnv: { apiKey: boolean; from: boolean } }) {
  const [state, action, pending] = useActionState(saveSettingsAction, INITIAL);
  const e = state.status === "error" ? state.fieldErrors ?? {} : {};
  const f = (name: string, label: string, value: string, opts: { type?: string; placeholder?: string; hint?: string; textarea?: boolean; max?: number } = {}) => (
    <div className="field">
      <label className="label" htmlFor={name}>
        {label}
      </label>
      {opts.textarea ? (
        <textarea className="textarea" id={name} name={name} defaultValue={value} rows={3} placeholder={opts.placeholder} maxLength={opts.max ?? 600} style={{ minHeight: 90 }} />
      ) : (
        <input className="input input--sm" id={name} name={name} type={opts.type ?? "text"} defaultValue={value} placeholder={opts.placeholder} maxLength={opts.max ?? 240} aria-invalid={e[name] ? true : undefined} />
      )}
      {e[name] ? <p className="field-error">{e[name]}</p> : opts.hint ? <p className="hint">{opts.hint}</p> : null}
    </div>
  );
  const c = settings.contact;
  const L = settings.legal;
  return (
    <form
      onSubmit={(ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.currentTarget);
        startTransition(() => action(fd));
      }}
    >
      <section className="card">
        <h2>Coordonnées publiques</h2>
        <p className="hint" style={{ marginBottom: 14 }}>
          Seuls les champs renseignés s&apos;affichent sur le site. Ne saisissez que des informations confirmées.
        </p>
        <div className="grid-3">
          {f("contact.phone", "Téléphone", c.phone, { type: "tel", max: 30 })}
          {f("contact.whatsapp", "WhatsApp (avec indicatif, ex. +33…)", c.whatsapp, { type: "tel", max: 30 })}
          {f("contact.email", "E-mail public", c.email, { type: "email" })}
          {f("contact.street", "Adresse (rue)", c.street)}
          {f("contact.postalCode", "Code postal", c.postalCode, { max: 10 })}
          {f("contact.city", "Ville", c.city, { max: 80 })}
          {f("contact.mapsUrl", "Lien carte (https://…)", c.mapsUrl, { type: "url" })}
        </div>
        <div style={{ marginTop: 14 }}>{f("contact.hours", "Horaires", c.hours, { textarea: true, placeholder: "Ex. Lundi–samedi : 9h–19h" })}</div>
      </section>

      <section className="card">
        <h2>Réseaux sociaux</h2>
        <div className="grid-3">
          {f("social.instagram", "Instagram", settings.social.instagram, { type: "url", placeholder: "https://instagram.com/…" })}
          {f("social.facebook", "Facebook", settings.social.facebook, { type: "url" })}
          {f("social.tiktok", "TikTok", settings.social.tiktok, { type: "url" })}
          {f("social.youtube", "YouTube", settings.social.youtube, { type: "url" })}
          {f("social.leboncoin", "Page Leboncoin", settings.social.leboncoin, { type: "url" })}
        </div>
      </section>

      <section className="card" id="legal">
        <h2>Mentions légales</h2>
        <p className="hint" style={{ marginBottom: 14 }}>
          Informations obligatoires (LCEN). Tant qu&apos;un champ est vide, il apparaît « À compléter » sur la page Mentions légales.
        </p>
        <div className="grid-3">
          {f("legal.companyName", "Dénomination sociale", L.companyName)}
          {f("legal.legalForm", "Forme juridique", L.legalForm, { placeholder: "Ex. SASU, EI…" })}
          {f("legal.capital", "Capital social", L.capital, { max: 40 })}
          {f("legal.siren", "SIREN / SIRET", L.siren, { max: 20 })}
          {f("legal.rcs", "Immatriculation (RCS / RNE)", L.rcs)}
          {f("legal.vatNumber", "N° TVA intracommunautaire", L.vatNumber, { max: 30 })}
          {f("legal.headOffice", "Adresse du siège", L.headOffice)}
          {f("legal.publicationDirector", "Directeur de la publication", L.publicationDirector)}
          {f("legal.hostName", "Hébergeur — nom", L.hostName, { placeholder: "Ex. Vercel Inc." })}
          {f("legal.hostAddress", "Hébergeur — adresse", L.hostAddress)}
          {f("legal.hostContact", "Hébergeur — contact", L.hostContact)}
        </div>
        <div style={{ marginTop: 14 }}>{f("legal.mediator", "Médiateur de la consommation (si applicable)", L.mediator, { textarea: true, max: 400 })}</div>
      </section>

      <section className="card">
        <h2>Notifications et données personnelles</h2>
        <div className="grid-3">
          {f("notifications.email", "E-mail de notification des demandes", settings.notifications.email, { type: "email", hint: "Adresse qui reçoit un e-mail à chaque nouvelle demande." })}
          {f("privacy.privacyContact", "Contact données personnelles", settings.privacy.privacyContact, { type: "email" })}
          {f("privacy.retentionMonths", "Conservation des demandes (mois)", String(settings.privacy.retentionMonths), { type: "number", hint: "Entre 1 et 60 mois." })}
        </div>
        <p className="hint" style={{ marginTop: 12 }}>
          Envoi d&apos;e-mails côté serveur : clé RESEND_API_KEY {mailEnv.apiKey ? "✓ présente" : "✗ absente"} · expéditeur MAIL_FROM{" "}
          {mailEnv.from ? "✓ présent" : "✗ absent"}. Sans ces variables, les demandes restent consultables dans l&apos;administration.
        </p>
      </section>

      <section className="card">
        <h2>Fonctionnalités et référencement</h2>
        <div className="stack" style={{ "--gap": "14px" } as React.CSSProperties}>
          <label className="switch">
            <input type="checkbox" name="features.reservedStatus" defaultChecked={settings.features.reservedStatus} />
            Utiliser le statut « Réservé »
          </label>
          <label className="switch">
            <input type="checkbox" name="features.acceptSellOffers" defaultChecked={settings.features.acceptSellOffers} />
            Proposer aux visiteurs de soumettre leur véhicule (formulaire « Proposer mon véhicule »)
          </label>
          <label className="switch">
            <input type="checkbox" name="seo.indexing" defaultChecked={settings.seo.indexing} />
            Autoriser l&apos;indexation par les moteurs de recherche (à activer une fois le site validé)
          </label>
        </div>
      </section>

      <div className="sticky-actions" aria-live="polite">
        <button type="submit" className="btn btn--primary" disabled={pending}>
          {pending ? (
            <>
              <span className="spinner" aria-hidden="true" /> Enregistrement…
            </>
          ) : (
            "Enregistrer les paramètres"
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
