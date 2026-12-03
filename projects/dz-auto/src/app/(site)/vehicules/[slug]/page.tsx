import type { Metadata } from "next";
import { social } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ContactForm } from "@/components/forms/ContactForm";
import { turnstileSiteKey } from "@/lib/integrations/turnstile";
import { VehicleTabs } from "@/components/vehicles/VehicleTabs";
import { ArrowLeft, ArrowRight, Phone, Whatsapp } from "@/components/icons";
import { JsonLd } from "@/components/site/JsonLd";
import { Gallery } from "@/components/vehicles/Gallery";
import { Spin360 } from "@/components/vehicles/Spin360";
import { ShareButton } from "@/components/vehicles/ShareButton";
import { StatusBadge } from "@/components/vehicles/StatusBadge";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { getCurrentUser } from "@/lib/auth/session";
import { createFormToken } from "@/lib/contact";
import { getDb } from "@/lib/db";
import { formatDate, formatInt, formatKm, formatPrice, fuelLabel, telHref, transmissionLabel, vehicleTitle } from "@/lib/format";
import { getPublicVehicleBySlug, getRelatedVehicles } from "@/lib/repo/vehicles";
import { getSettings } from "@/lib/settings";
import { absoluteUrl } from "@/lib/site";
import { SPIN_MIN_FRAMES, type VehicleWithImages } from "@/lib/vehicles/constants";

type Params = Promise<{ slug: string }>;
type SP = Promise<Record<string, string | string[] | undefined>>;

/** Aperçu d'un brouillon : uniquement pour un administrateur connecté (?apercu=1). */
const load = cache(async (slug: string, preview: boolean) => {
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) return null;
  const allowDrafts = preview && Boolean(await getCurrentUser());
  return getPublicVehicleBySlug(await getDb(), slug, allowDrafts);
});

const abs = (u: string) => (u.startsWith("http") ? u : absoluteUrl(u));

function metaDescription(v: VehicleWithImages) {
  const facts = [v.year, v.mileage !== null ? formatKm(v.mileage) : null, fuelLabel(v.fuel), transmissionLabel(v.transmission)].filter(Boolean).join(", ");
  const status = v.status === "sold" ? "Vendu" : v.status === "reserved" ? "Réservé" : v.price !== null ? formatPrice(v.price) : "Prix sur demande";
  const base = `${vehicleTitle(v)}${facts ? ` — ${facts}` : ""}. ${status}. DZ AUTO, Marseille.`;
  const desc = v.description ? ` ${v.description.replace(/\s+/g, " ").trim()}` : "";
  return (base + desc).slice(0, 158);
}

export async function generateMetadata({ params, searchParams }: { params: Params; searchParams: SP }): Promise<Metadata> {
  const v = await load((await params).slug, (await searchParams).apercu === "1");
  if (!v) return { title: "Véhicule introuvable", robots: { index: false } };
  if (!v.published) return { title: `Aperçu — ${vehicleTitle(v)}`, robots: { index: false, follow: false } };
  const title = `${vehicleTitle(v)}${v.year ? ` ${v.year}` : ""} à Marseille`;
  const img = v.images[0];
  return {
    title,
    description: metaDescription(v),
    alternates: { canonical: `/vehicules/${v.slug}` },
    ...social(
      `/vehicules/${v.slug}`,
      `${title} | DZ AUTO`,
      metaDescription(v),
      img ? { url: abs(img.url_md), width: Math.min(1280, img.width), alt: img.alt || vehicleTitle(v) } : undefined,
    ),
  };
}

export default async function VehiclePage({ params, searchParams }: { params: Params; searchParams: SP }) {
  const v = await load((await params).slug, (await searchParams).apercu === "1");
  if (!v) notFound();
  const db = await getDb();
  const [settings, related] = await Promise.all([getSettings(db), getRelatedVehicles(db, v, 3)]);
  const title = vehicleTitle(v);
  const label = `${title}${v.year ? ` (${v.year})` : ""}`;
  const url = absoluteUrl(`/vehicules/${v.slug}`);
  const c = settings.contact;
  const whatsapp = c.whatsapp.replace(/[^\d]/g, "");
  const sold = v.status === "sold";

  const facts: [string, string][] = [];
  if (v.year) facts.push(["Année", String(v.year)]);
  if (v.mileage !== null) facts.push(["Kilométrage", formatKm(v.mileage)]);
  if (v.fuel) facts.push(["Énergie", fuelLabel(v.fuel)!]);
  if (v.transmission) facts.push(["Boîte", transmissionLabel(v.transmission)!]);
  if (v.power_hp) facts.push(["Puissance", `${formatInt(v.power_hp)} ch`]);
  const details: [string, string][] = [];
  if (v.engine) details.push(["Motorisation", v.engine]);
  if (v.body_type) details.push(["Carrosserie", v.body_type]);
  if (v.color) details.push(["Couleur", v.color]);
  if (v.doors) details.push(["Portes", String(v.doors)]);
  if (v.seats) details.push(["Places", String(v.seats)]);
  for (const s of v.specifications) details.push([s.label, s.value]);

  // Données structurées : seulement ce qui est renseigné. Pas d'offre pour un véhicule vendu ou sans prix.
  const ld: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Car",
    name: label,
    url,
    brand: { "@type": "Brand", name: v.brand },
    model: v.model,
    image: v.images.slice(0, 6).map((i) => abs(i.url_md)),
    description: v.description || undefined,
    vehicleModelDate: v.year ? String(v.year) : undefined,
    mileageFromOdometer: v.mileage !== null ? { "@type": "QuantitativeValue", value: v.mileage, unitCode: "KMT" } : undefined,
    fuelType: fuelLabel(v.fuel) ?? undefined,
    vehicleTransmission: transmissionLabel(v.transmission) ?? undefined,
    color: v.color || undefined,
    numberOfDoors: v.doors ?? undefined,
    seatingCapacity: v.seats ?? undefined,
  };
  if (v.price !== null && !sold) {
    ld.offers = {
      "@type": "Offer",
      price: v.price,
      priceCurrency: "EUR",
      url,
      availability: v.status === "reserved" ? "https://schema.org/LimitedAvailability" : "https://schema.org/InStock",
      itemCondition: "https://schema.org/UsedCondition",
      seller: { "@type": "AutoDealer", name: settings.legal.companyName || "DZ AUTO", "@id": absoluteUrl("/#entreprise") },
    };
  }
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: "Véhicules", item: absoluteUrl("/vehicules") },
      { "@type": "ListItem", position: 3, name: label, item: url },
    ],
  };

  return (
    <>
      <JsonLd data={JSON.parse(JSON.stringify(ld))} />
      <JsonLd data={breadcrumbLd} />
      <div className="page-hero" style={{ paddingBottom: 28 }}>
        <div className="container">
          {!v.published ? (
            <div className="todo-block" role="note" style={{ marginBottom: 20 }}>
              <strong>Aperçu administrateur.</strong> Ce véhicule est un brouillon : il n&apos;est pas visible du public.
            </div>
          ) : null}
          <nav aria-label="Fil d'Ariane">
            <ol className="breadcrumb">
              <li>
                <Link href="/">Accueil</Link>
              </li>
              <li>
                <Link href="/vehicules">Véhicules</Link>
              </li>
              <li>
                <span aria-current="page">{title}</span>
              </li>
            </ol>
          </nav>
          <div className="page-hero__row">
            <div className="stack" style={{ "--gap": "14px" } as React.CSSProperties}>
              {/* La marque fait partie du titre (SEO, lecteurs d'écran) tout en gardant le style « surtitre ». */}
              <h1 className="vtitle">
                <span className="eyebrow vtitle__brand">{v.brand}</span> {v.model}
                {v.version ? (
                  <>
                    <br />
                    <span className="metal" style={{ fontSize: "0.55em" }}>
                      {v.version}
                    </span>
                  </>
                ) : null}
              </h1>
            </div>
            <div className="row">
              <StatusBadge status={v.status} />
              <ShareButton title={label} url={url} />
            </div>
          </div>
        </div>
      </div>

      <VehicleTabs
        tabs={[
          { id: "galerie", label: "Galerie" },
          ...(v.spin.length >= SPIN_MIN_FRAMES ? [{ id: "vue-360", label: "Vue 360°" }] : []),
          ...(facts.length || details.length ? [{ id: "caracteristiques", label: "Caractéristiques" }] : []),
          ...(v.description ? [{ id: "description", label: "Description" }] : []),
          { id: "prix", label: sold ? "Statut" : "Prix & contact" },
        ]}
      />

      <section className="section--tight" style={{ paddingTop: 0 }}>
        <div className="container vpage">
          <div className="stack" style={{ "--gap": "40px" } as React.CSSProperties}>
            <div id="galerie" className="vanchor">
              <Gallery images={v.images} title={label} sold={sold} />
            </div>

            {/* Vue 360° : uniquement si une vraie séquence photo a été envoyée (jamais simulée). */}
            {v.spin.length >= SPIN_MIN_FRAMES ? (
              <div id="vue-360" className="stack vanchor" data-reveal>
                <h2 className="title-md">Vue 360°</h2>
                <Spin360 frames={v.spin} title={label} />
              </div>
            ) : null}

            {facts.length || details.length ? <span id="caracteristiques" className="vanchor" aria-hidden="true" /> : null}
            {facts.length ? (
              <dl className="keyfacts" aria-label="Caractéristiques principales">
                {facts.map(([k, val]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{val}</dd>
                  </div>
                ))}
              </dl>
            ) : null}

            {v.description ? (
              <div id="description" className="stack vanchor" data-reveal>
                <h2 className="title-md">Description</h2>
                <p className="description">{v.description}</p>
              </div>
            ) : null}

            {details.length ? (
              <div className="stack" data-reveal>
                <h2 className="title-md">Caractéristiques</h2>
                <table className="spec-table">
                  <caption className="sr-only">Caractéristiques détaillées — {label}</caption>
                  <tbody>
                    {details.map(([k, val], i) => (
                      <tr key={`${k}-${i}`}>
                        <th scope="row">{k}</th>
                        <td>{val}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>

          <aside id="prix" className="vpage__aside vanchor" aria-label="Prix et demande d'information">
            <div className="panel stack" style={{ "--gap": "18px" } as React.CSSProperties}>
              <p className="eyebrow eyebrow--plain">{sold ? "Statut" : "Prix"}</p>
              {sold ? (
                <p className="vprice">Vendu</p>
              ) : v.price !== null ? (
                <p className="vprice">{formatPrice(v.price)}</p>
              ) : (
                <p className="vprice" style={{ fontSize: "1.6rem" }}>
                  Prix sur demande
                </p>
              )}
              {v.status === "reserved" ? <p className="muted">Ce véhicule fait actuellement l&apos;objet d&apos;une réservation.</p> : null}
              {sold ? <p className="muted">Ce véhicule a été vendu{v.sold_at ? ` le ${formatDate(v.sold_at)}` : ""}. Découvrez les véhicules disponibles.</p> : null}
              <div className="stack" style={{ "--gap": "10px" } as React.CSSProperties}>
                {sold ? (
                  <Link href="/vehicules" className="btn btn--primary">
                    Voir les véhicules disponibles
                  </Link>
                ) : (
                  <a href="#demande" className="btn btn--primary" data-magnetic>
                    Demander des informations
                  </a>
                )}
                {c.phone ? (
                  <a href={telHref(c.phone)} className="btn btn--ghost">
                    <Phone width={18} height={18} /> {c.phone}
                  </a>
                ) : null}
                {whatsapp && !sold ? (
                  <a
                    href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Bonjour, je suis intéressé(e) par : ${label} — ${url}`)}`}
                    className="btn btn--ghost"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Whatsapp width={18} height={18} /> WhatsApp
                  </a>
                ) : null}
              </div>
              <p className="hint">Informations indicatives, à confirmer auprès de DZ AUTO. Référence : {v.slug.slice(-6).toUpperCase()}</p>
            </div>

            {!sold ? (
              <div className="panel" id="demande">
                <h2 className="title-md" style={{ marginBottom: 18, fontSize: "1.4rem" }}>
                  Demande d&apos;information
                </h2>
                <ContactForm formToken={createFormToken()} turnstileSiteKey={turnstileSiteKey()} vehicleId={v.id} vehicleLabel={label} idPrefix="vehicle" />
              </div>
            ) : null}
          </aside>
        </div>
      </section>

      {related.length ? (
        <section className="section section--tight" aria-labelledby="related-title">
          <div className="container">
            <div className="page-hero__row" style={{ marginBottom: 32 }}>
              <h2 id="related-title" className="title-lg">
                À découvrir aussi
              </h2>
              <Link href="/vehicules" className="link link--accent">
                Tous les véhicules <ArrowRight width={18} height={18} />
              </Link>
            </div>
            <div className="vehicle-grid">
              {related.map((r, i) => (
                <VehicleCard key={r.id} v={r} delay={i * 80} />
              ))}
            </div>
          </div>
        </section>
      ) : (
        <div className="container" style={{ marginTop: 40 }}>
          <Link href="/vehicules" className="link">
            <ArrowLeft width={18} height={18} /> Retour au catalogue
          </Link>
        </div>
      )}
    </>
  );
}
