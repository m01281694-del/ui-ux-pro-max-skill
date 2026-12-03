import type { Metadata } from "next";
import Link from "next/link";
import { AlertIcon, InfoIcon, Plus } from "@/components/icons";
import { getDb } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { isMailConfigured, mailConfig } from "@/lib/mail/notify";
import { listRequests, requestStats, REQUEST_STATUSES, REQUEST_TOPICS } from "@/lib/repo/requests";
import { vehicleStats } from "@/lib/repo/vehicles";
import { getSettings, missingLegalFields } from "@/lib/settings";

export const metadata: Metadata = { title: "Tableau de bord" };

export default async function Dashboard() {
  const db = await getDb();
  const [vs, rs, latest, settings] = await Promise.all([vehicleStats(db), requestStats(db), listRequests(db, { limit: 6 }), getSettings(db)]);
  const mailOk = isMailConfigured(mailConfig(settings.notifications.email));
  const missing = missingLegalFields(settings);
  const blob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
  const onVercel = Boolean(process.env.VERCEL);

  return (
    <>
      <div className="admin-top">
        <h1>Tableau de bord</h1>
        <Link href="/admin/vehicules/nouveau" className="btn btn--primary btn--sm">
          <Plus width={16} height={16} /> Ajouter un véhicule
        </Link>
      </div>

      <div className="stack" style={{ "--gap": "10px", marginBottom: 24 } as React.CSSProperties}>
        {!mailOk ? (
          <div className="alert alert--info" role="note">
            <InfoIcon />
            <div>
              <strong>Notification e-mail non configurée.</strong>
              Les demandes sont bien enregistrées et consultables ici, mais aucun e-mail n&apos;est envoyé. Renseignez l&apos;adresse de
              notification dans <Link href="/admin/parametres" className="link link--accent">Paramètres</Link> et les variables
              RESEND_API_KEY / MAIL_FROM côté serveur (voir README).
            </div>
          </div>
        ) : null}
        {missing.length ? (
          <div className="alert alert--info" role="note">
            <AlertIcon />
            <div>
              <strong>Mentions légales incomplètes :</strong> {missing.join(", ")}.{" "}
              <Link href="/admin/parametres#legal" className="link link--accent">
                Compléter
              </Link>
            </div>
          </div>
        ) : null}
        {!settings.seo.indexing ? (
          <div className="alert alert--info" role="note">
            <InfoIcon />
            <div>
              <strong>Référencement désactivé.</strong> Le site demande aux moteurs de recherche de ne pas l&apos;indexer. Activez
              l&apos;indexation dans les paramètres une fois les informations validées.
            </div>
          </div>
        ) : null}
        {onVercel && !blob ? (
          <div className="alert alert--error" role="alert">
            <AlertIcon />
            <div>
              <strong>Stockage des photos non persistant.</strong> Sur Vercel, configurez Vercel Blob (BLOB_READ_WRITE_TOKEN) pour
              conserver les photos.
            </div>
          </div>
        ) : null}
      </div>

      <div className="stats">
        <div className="stat">
          <span className="stat__v">{vs.total}</span>
          <span className="stat__l">Véhicules au total</span>
        </div>
        <div className="stat stat--accent">
          <span className="stat__v">{vs.available}</span>
          <span className="stat__l">Disponibles</span>
        </div>
        {settings.features.reservedStatus || vs.reserved ? (
          <div className="stat">
            <span className="stat__v">{vs.reserved}</span>
            <span className="stat__l">Réservés</span>
          </div>
        ) : null}
        <div className="stat">
          <span className="stat__v">{vs.sold}</span>
          <span className="stat__l">Vendus</span>
        </div>
        <div className="stat">
          <span className="stat__v">{vs.online}</span>
          <span className="stat__l">En ligne (visibles)</span>
        </div>
        <div className="stat">
          <span className="stat__v">{vs.drafts}</span>
          <span className="stat__l">Brouillons</span>
        </div>
        <div className="stat stat--accent">
          <span className="stat__v">{rs.new}</span>
          <span className="stat__l">Demandes nouvelles</span>
        </div>
        <div className="stat">
          <span className="stat__v">{rs.total}</span>
          <span className="stat__l">Demandes au total</span>
        </div>
      </div>

      <section className="card" aria-labelledby="latest">
        <div className="admin-top" style={{ marginBottom: 12 }}>
          <h2 id="latest" style={{ margin: 0 }}>
            Dernières demandes
          </h2>
          <Link href="/admin/demandes" className="link link--accent">
            Toutes les demandes
          </Link>
        </div>
        {latest.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Nom</th>
                  <th>Objet</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {latest.map((r) => (
                  <tr key={r.id}>
                    <td>{formatDateTime(r.created_at)}</td>
                    <td>
                      <Link href={`/admin/demandes/${r.id}`} className="rowlink">
                        {r.name}
                      </Link>
                    </td>
                    <td>{r.vehicle_label ?? REQUEST_TOPICS[r.topic] ?? r.topic}</td>
                    <td>
                      <span className={`pill${r.status === "new" ? " pill--new" : ""}`}>{REQUEST_STATUSES[r.status]}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">Aucune demande reçue pour le moment.</p>
        )}
      </section>
    </>
  );
}
