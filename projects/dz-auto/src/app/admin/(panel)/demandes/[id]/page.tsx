import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteRequestAction, requestStatusAction } from "../../../actions";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Mail, Phone } from "@/components/icons";
import { getDb } from "@/lib/db";
import { formatDateTime, telHref } from "@/lib/format";
import { getRequest, REQUEST_STATUSES, REQUEST_TOPICS } from "@/lib/repo/requests";

export const metadata: Metadata = { title: "Demande" };

export default async function RequestDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const r = await getRequest(await getDb(), id);
  if (!r) notFound();
  const subject = encodeURIComponent(`ZD AUTO — ${r.vehicle_label ?? "votre demande"}`);
  return (
    <>
      <div className="admin-top">
        <div>
          <Link href="/admin/demandes" className="link" style={{ fontSize: ".85rem" }}>
            ← Demandes
          </Link>
          <h1 style={{ marginTop: 8 }}>{r.name}</h1>
          <p className="hint">Reçue le {formatDateTime(r.created_at)}</p>
        </div>
        <div className="row">
          <a className="btn btn--primary btn--sm" href={`mailto:${r.email}?subject=${subject}`}>
            <Mail width={16} height={16} /> Répondre
          </a>
          {r.phone ? (
            <a className="btn btn--ghost btn--sm" href={telHref(r.phone)}>
              <Phone width={16} height={16} /> Appeler
            </a>
          ) : null}
        </div>
      </div>
      <div className="grid-2">
        <section className="card">
          <h2>Message</h2>
          <div className="message-box">{r.message}</div>
        </section>
        <section className="card">
          <h2>Détails</h2>
          <dl className="kv">
            <dt>E-mail</dt>
            <dd>{r.email}</dd>
            <dt>Téléphone</dt>
            <dd>{r.phone ?? "—"}</dd>
            <dt>Objet</dt>
            <dd>{REQUEST_TOPICS[r.topic]}</dd>
            <dt>Véhicule</dt>
            <dd>
              {r.vehicle_label ? (
                r.vehicle_slug ? (
                  <Link className="link link--accent" href={`/vehicules/${r.vehicle_slug}`} target="_blank">
                    {r.vehicle_label}
                  </Link>
                ) : (
                  `${r.vehicle_label} (fiche supprimée)`
                )
              ) : (
                "—"
              )}
            </dd>
            <dt>Consentement</dt>
            <dd>{r.privacy_consent ? `Oui, le ${formatDateTime(r.consent_at)}` : "Non"}</dd>
            <dt>Notification e-mail</dt>
            <dd>{r.notified ? "Envoyée" : "Non envoyée"}</dd>
          </dl>
          <form action={requestStatusAction} className="row" style={{ marginTop: 18 }}>
            <input type="hidden" name="id" value={r.id} />
            <label className="label" htmlFor="status">
              Statut
            </label>
            <select className="select select--sm" id="status" name="status" defaultValue={r.status} style={{ width: "auto" }}>
              {Object.entries(REQUEST_STATUSES).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
            <SubmitButton className="btn btn--ghost btn--sm">Mettre à jour</SubmitButton>
          </form>
          <div style={{ marginTop: 18 }}>
            <ConfirmDelete action={deleteRequestAction} fields={{ id: r.id }} title="Supprimer cette demande ?" body="La demande et les données personnelles associées seront effacées définitivement (droit à l'effacement)." />
          </div>
        </section>
      </div>
    </>
  );
}
