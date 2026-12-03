import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { clearSpinAction, deletePhotoAction, deleteVehicleAction, movePhotoAction, photoAltAction, setPrimaryPhotoAction } from "../../../actions";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";
import { PhotoUploader } from "@/components/admin/PhotoUploader";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { VehicleForm } from "@/components/admin/VehicleForm";
import { Check, Eye, InfoIcon, Star } from "@/components/icons";
import { getDb } from "@/lib/db";
import { formatDateTime, vehicleTitle } from "@/lib/format";
import { getVehicleById } from "@/lib/repo/vehicles";
import { getSettings } from "@/lib/settings";
import { MAX_IMAGES_PER_VEHICLE, SPIN_MAX_FRAMES, SPIN_MIN_FRAMES } from "@/lib/vehicles/constants";

export const metadata: Metadata = { title: "Modifier un véhicule" };

export default async function EditVehicle({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { id } = await params;
  const sp = await searchParams;
  const db = await getDb();
  const [v, settings] = await Promise.all([getVehicleById(db, id), getSettings(db)]);
  if (!v) notFound();
  const title = vehicleTitle(v);

  return (
    <>
      <div className="admin-top">
        <div>
          <Link href="/admin/vehicules" className="link" style={{ fontSize: ".85rem" }}>
            ← Véhicules
          </Link>
          <h1 style={{ marginTop: 8 }}>{title}</h1>
          <p className="hint">
            {v.published ? "Publié" : "Brouillon"} · créé le {formatDateTime(v.created_at)} · modifié le {formatDateTime(v.updated_at)}
          </p>
        </div>
        <div className="row">
          {v.published ? (
            <Link href={`/vehicules/${v.slug}`} target="_blank" className="btn btn--ghost btn--sm">
              <Eye width={16} height={16} /> Voir la fiche publique
            </Link>
          ) : (
            <Link href={`/vehicules/${v.slug}?apercu=1`} target="_blank" className="btn btn--ghost btn--sm">
              <Eye width={16} height={16} /> Prévisualiser le brouillon
            </Link>
          )}
          <ConfirmDelete
            action={deleteVehicleAction}
            fields={{ id: v.id }}
            title="Supprimer ce véhicule ?"
            body={`« ${title} » et ses ${v.images.length} photo(s) seront supprimés définitivement. Les demandes déjà reçues sont conservées.`}
          />
        </div>
      </div>

      {sp.cree ? (
        <div className="alert alert--success" role="status" style={{ marginBottom: 16 }}>
          <Check />
          <div>
            <strong>Véhicule créé.</strong> Ajoutez maintenant les photos, puis publiez-le quand la fiche est prête.
          </div>
        </div>
      ) : null}

      <section className="card" aria-labelledby="photos-title" id="photos">
        <h2 id="photos-title">
          Photos ({v.images.length}/{MAX_IMAGES_PER_VEHICLE})
        </h2>
        {v.images.length ? (
          <div className="photos" style={{ marginBottom: 18 }}>
            {v.images.map((img, i) => (
              <div key={img.id} className={`photo${img.is_primary ? " photo--primary" : ""}`}>
                <img src={img.url_sm} alt={img.alt ?? ""} width={320} height={240} loading="lazy" />
                {img.is_primary ? <span className="badge photo__tag">★ Principale</span> : null}
                <div className="photo__body">
                  <form action={photoAltAction} className="row" style={{ "--gap": "6px", flexWrap: "nowrap" } as React.CSSProperties}>
                    <input type="hidden" name="vehicleId" value={v.id} />
                    <input type="hidden" name="imageId" value={img.id} />
                    <label className="sr-only" htmlFor={`alt-${img.id}`}>
                      Texte alternatif de la photo {i + 1}
                    </label>
                    <input className="input input--sm" id={`alt-${img.id}`} name="alt" defaultValue={img.alt ?? ""} placeholder="Description (accessibilité)" maxLength={200} />
                    <SubmitButton className="btn btn--ghost btn--xs" pendingLabel="…">
                      OK
                    </SubmitButton>
                  </form>
                  <div className="photo__actions">
                    {!img.is_primary ? (
                      <form action={setPrimaryPhotoAction}>
                        <input type="hidden" name="vehicleId" value={v.id} />
                        <input type="hidden" name="imageId" value={img.id} />
                        <SubmitButton className="btn btn--ghost btn--xs" pendingLabel="…">
                          <Star width={14} height={14} /> Principale
                        </SubmitButton>
                      </form>
                    ) : null}
                    <form action={movePhotoAction}>
                      <input type="hidden" name="vehicleId" value={v.id} />
                      <input type="hidden" name="imageId" value={img.id} />
                      <input type="hidden" name="dir" value="-1" />
                      <button className="btn btn--ghost btn--xs" type="submit" disabled={i === 0} aria-label="Déplacer avant">
                        ←
                      </button>
                    </form>
                    <form action={movePhotoAction}>
                      <input type="hidden" name="vehicleId" value={v.id} />
                      <input type="hidden" name="imageId" value={img.id} />
                      <input type="hidden" name="dir" value="1" />
                      <button className="btn btn--ghost btn--xs" type="submit" disabled={i === v.images.length - 1} aria-label="Déplacer après">
                        →
                      </button>
                    </form>
                    <form action={deletePhotoAction}>
                      <input type="hidden" name="vehicleId" value={v.id} />
                      <input type="hidden" name="imageId" value={img.id} />
                      <SubmitButton className="btn btn--danger btn--xs" pendingLabel="…" confirm="Supprimer définitivement cette photo ?">
                        Supprimer
                      </SubmitButton>
                    </form>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="alert alert--info" style={{ marginBottom: 16 }}>
            <InfoIcon />
            <span>Aucune photo. La première photo envoyée devient la photo principale.</span>
          </p>
        )}
        <PhotoUploader vehicleId={v.id} remaining={MAX_IMAGES_PER_VEHICLE - v.images.length} />
      </section>

      <section className="card" aria-labelledby="spin-title" id="vue-360" style={{ marginTop: 18 }}>
        <h2 id="spin-title">
          Vue 360° — facultatif ({v.spin.length}/{SPIN_MAX_FRAMES})
        </h2>
        <p className="alert alert--info" style={{ marginBottom: 16 }}>
          <InfoIcon />
          <span>
            {v.spin.length >= SPIN_MIN_FRAMES
              ? `Séquence active : la vue 360° s'affiche sur la fiche publique (${v.spin.length} images).`
              : `La vue 360° n'apparaît sur la fiche qu'à partir de ${SPIN_MIN_FRAMES} photos réelles prises en tournant autour du véhicule (24 à 36 recommandées). Sans séquence, la fiche affiche la galerie photo.`}
          </span>
        </p>
        {v.spin.length ? (
          <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 8, marginBottom: 12 }}>
            {v.spin.map((f) => (
              <img key={f.id} src={f.url_sm} alt={`Image 360° n°${f.position + 1}`} width={96} height={64} loading="lazy" style={{ objectFit: "cover", borderRadius: 6, flex: "none" }} />
            ))}
          </div>
        ) : null}
        <PhotoUploader vehicleId={v.id} remaining={SPIN_MAX_FRAMES - v.spin.length} kind="spin" />
        {v.spin.length ? (
          <form action={clearSpinAction} style={{ marginTop: 12 }}>
            <input type="hidden" name="vehicleId" value={v.id} />
            <SubmitButton className="btn btn--ghost btn--sm" pendingLabel="Suppression…" confirm="Supprimer toutes les images 360° de ce véhicule ?">Supprimer la séquence 360°</SubmitButton>
          </form>
        ) : null}
      </section>

      <div style={{ marginTop: 18 }}>
        <VehicleForm vehicle={v} reservedEnabled={settings.features.reservedStatus} />
      </div>
    </>
  );
}
