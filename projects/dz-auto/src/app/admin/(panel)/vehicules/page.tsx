import type { Metadata } from "next";
import Link from "next/link";
import { setStatusAction, togglePublishedAction } from "../../actions";
import { Check, Eye, Plus } from "@/components/icons";
import { getDb } from "@/lib/db";
import { formatDate, formatKm, formatPrice, vehicleTitle } from "@/lib/format";
import { listAllVehicles } from "@/lib/repo/vehicles";
import { getSettings } from "@/lib/settings";
import { STATUSES } from "@/lib/vehicles/constants";

export const metadata: Metadata = { title: "Véhicules" };

export default async function AdminVehicles({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 80);
  const db = await getDb();
  const [items, settings] = await Promise.all([listAllVehicles(db, { q, status: sp.status, published: sp.published }), getSettings(db)]);
  const statuses = Object.entries(STATUSES).filter(([k]) => k !== "reserved" || settings.features.reservedStatus);

  return (
    <>
      <div className="admin-top">
        <h1>Véhicules</h1>
        <Link href="/admin/vehicules/nouveau" className="btn btn--primary btn--sm">
          <Plus width={16} height={16} /> Ajouter un véhicule
        </Link>
      </div>
      {sp.supprime ? (
        <div className="alert alert--success" role="status" style={{ marginBottom: 16 }}>
          <Check />
          <div>Véhicule supprimé, photos comprises.</div>
        </div>
      ) : null}

      <form className="filterbar" method="get" role="search">
        <div className="field">
          <label className="label" htmlFor="q">
            Recherche
          </label>
          <input className="input input--sm" id="q" name="q" defaultValue={q} placeholder="Marque, modèle…" />
        </div>
        <div className="field">
          <label className="label" htmlFor="status">
            Statut
          </label>
          <select className="select select--sm" id="status" name="status" defaultValue={sp.status ?? ""}>
            <option value="">Tous</option>
            {Object.entries(STATUSES).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor="published">
            Publication
          </label>
          <select className="select select--sm" id="published" name="published" defaultValue={sp.published ?? ""}>
            <option value="">Tous</option>
            <option value="yes">Publiés</option>
            <option value="no">Brouillons</option>
          </select>
        </div>
        <button className="btn btn--ghost btn--sm" type="submit">
          Filtrer
        </button>
      </form>

      {items.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Photo</th>
                <th>Véhicule</th>
                <th>Prix</th>
                <th>Statut</th>
                <th>Publication</th>
                <th>Mis à jour</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((v) => (
                <tr key={v.id}>
                  <td>{v.primary_image ? <img className="thumb" src={v.primary_image.url_sm} alt="" width={72} height={54} /> : <div className="thumb" aria-label="Sans photo" />}</td>
                  <td>
                    <Link className="rowlink" href={`/admin/vehicules/${v.id}`}>
                      {vehicleTitle(v)}
                    </Link>
                    <div className="hint">
                      {[v.year, v.mileage !== null ? formatKm(v.mileage) : null, `${v.image_count} photo(s)`].filter(Boolean).join(" · ")}
                    </div>
                  </td>
                  <td>{v.price !== null ? formatPrice(v.price) : <span className="hint">Sur demande</span>}</td>
                  <td>
                    <form action={setStatusAction} className="row" style={{ "--gap": "6px", flexWrap: "nowrap" } as React.CSSProperties}>
                      <input type="hidden" name="id" value={v.id} />
                      <label className="sr-only" htmlFor={`st-${v.id}`}>
                        Statut de {vehicleTitle(v)}
                      </label>
                      <select className="select select--sm" id={`st-${v.id}`} name="status" defaultValue={v.status} style={{ minWidth: 130 }}>
                        {statuses.concat(v.status === "reserved" && !settings.features.reservedStatus ? [["reserved", STATUSES.reserved]] : []).map(([k, l]) => (
                          <option key={k} value={k}>
                            {l}
                          </option>
                        ))}
                      </select>
                      <button type="submit" className="btn btn--ghost btn--xs">
                        OK
                      </button>
                    </form>
                  </td>
                  <td>
                    <form action={togglePublishedAction}>
                      <input type="hidden" name="id" value={v.id} />
                      <input type="hidden" name="published" value={String(!v.published)} />
                      <button type="submit" className={`pill${v.published ? " pill--on" : ""}`} style={{ cursor: "pointer", background: "transparent" }} title={v.published ? "Dépublier" : "Publier"}>
                        {v.published ? "Publié" : "Brouillon"} ⇄
                      </button>
                    </form>
                  </td>
                  <td className="hint">{formatDate(v.updated_at)}</td>
                  <td>
                    {v.published ? (
                      <Link href={`/vehicules/${v.slug}`} target="_blank" className="btn btn--ghost btn--xs" aria-label={`Voir la fiche publique de ${vehicleTitle(v)}`}>
                        <Eye width={14} height={14} />
                      </Link>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card">
          <p className="muted">{q || sp.status || sp.published ? "Aucun véhicule ne correspond à ces filtres." : "Aucun véhicule pour le moment. Ajoutez le premier."}</p>
        </div>
      )}
    </>
  );
}
