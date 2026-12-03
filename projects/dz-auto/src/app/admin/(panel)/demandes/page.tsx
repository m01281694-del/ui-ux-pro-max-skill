import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "@/components/icons";
import { getDb } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { listRequests, REQUEST_STATUSES, REQUEST_TOPICS } from "@/lib/repo/requests";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Demandes" };

export default async function Requests({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const status = sp.status && sp.status in REQUEST_STATUSES ? sp.status : undefined;
  const db = await getDb();
  const [items, settings] = await Promise.all([listRequests(db, { status, limit: 500 }), getSettings(db)]);
  return (
    <>
      <div className="admin-top">
        <h1>Demandes</h1>
        <nav className="row" aria-label="Filtrer par statut" style={{ "--gap": "6px" } as React.CSSProperties}>
          <Link href="/admin/demandes" className={`pill${!status ? " pill--on" : ""}`}>
            Toutes
          </Link>
          {Object.entries(REQUEST_STATUSES).map(([k, l]) => (
            <Link key={k} href={`/admin/demandes?status=${k}`} className={`pill${status === k ? " pill--on" : ""}`}>
              {l}
            </Link>
          ))}
        </nav>
      </div>
      {sp.supprime ? (
        <div className="alert alert--success" role="status" style={{ marginBottom: 16 }}>
          <Check />
          <div>Demande supprimée.</div>
        </div>
      ) : null}
      <p className="hint" style={{ marginBottom: 14 }}>
        Conservation : les demandes de plus de {settings.privacy.retentionMonths} mois sont supprimées par la tâche de purge (
        <code>npm run data:purge</code>).
      </p>
      {items.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Reçue le</th>
                <th>Nom</th>
                <th>Contact</th>
                <th>Objet</th>
                <th>Statut</th>
                <th>E-mail envoyé</th>
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.id}>
                  <td>{formatDateTime(r.created_at)}</td>
                  <td>
                    <Link className="rowlink" href={`/admin/demandes/${r.id}`}>
                      {r.name}
                    </Link>
                  </td>
                  <td className="hint">
                    {r.email}
                    {r.phone ? <div>{r.phone}</div> : null}
                  </td>
                  <td>{r.vehicle_label ?? REQUEST_TOPICS[r.topic]}</td>
                  <td>
                    <span className={`pill${r.status === "new" ? " pill--new" : ""}`}>{REQUEST_STATUSES[r.status]}</span>
                  </td>
                  <td className="hint">{r.notified ? "Oui" : "Non"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card">
          <p className="muted">Aucune demande{status ? " avec ce statut" : ""}.</p>
        </div>
      )}
    </>
  );
}
