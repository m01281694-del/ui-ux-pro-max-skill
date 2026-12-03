import Link from "next/link";
import { SPIN_MIN_FRAMES } from "@/lib/vehicles/constants";
import { ArrowRight, CarIcon } from "../icons";
import { formatKm, formatPrice, fuelLabel, transmissionLabel, vehicleTitle } from "@/lib/format";
import type { VehicleImage, VehicleListItem } from "@/lib/vehicles/constants";
import { StatusBadge } from "./StatusBadge";

export function imageSrcSet(img: VehicleImage) {
  return `${img.url_sm} 640w, ${img.url_md} 1280w, ${img.image_url} 2000w`;
}

export function VehicleCard({ v, priority = false, delay = 0, feature = false }: { v: VehicleListItem; priority?: boolean; delay?: number; feature?: boolean }) {
  const title = vehicleTitle(v);
  const specs = [v.year ? String(v.year) : null, v.mileage !== null ? formatKm(v.mileage) : null, fuelLabel(v.fuel), transmissionLabel(v.transmission)].filter(
    Boolean,
  ) as string[];
  const img = v.primary_image;
  const sold = v.status === "sold";
  return (
    <article className={`vcard${sold ? " vcard--sold" : ""}${feature ? " vcard--feature" : ""}`} data-reveal style={{ "--d": delay } as React.CSSProperties}>
      <div className="vcard__media" data-cursor="view" data-cursor-label="VOIR">
        {img ? (
          <img
            src={img.url_md}
            srcSet={imageSrcSet(img)}
            sizes={feature ? "(max-width: 900px) 100vw, 66vw" : "(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw"}
            alt={img.alt || `${title}${v.year ? ` ${v.year}` : ""}`}
            width={img.width}
            height={img.height}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            style={img.blur ? { backgroundImage: `url(${img.blur})`, backgroundSize: "cover" } : undefined}
          />
        ) : (
          <div className="vcard__noimg">
            <div>
              <CarIcon />
              Photos à venir
            </div>
          </div>
        )}
        <div className="vcard__badges">
          <StatusBadge status={v.status} />
          {v.image_count > 1 ? <span className="badge badge--plain">{v.image_count} photos</span> : null}
          {(v.spin_count ?? 0) >= SPIN_MIN_FRAMES ? <span className="badge badge--accent">Vue 360°</span> : null}
        </div>
      </div>
      <div className="vcard__body">
        <p className="vcard__brand">{v.brand}</p>
        <h3 className="vcard__title">
          <Link href={`/vehicules/${v.slug}`}>
            {v.model}
            {v.version ? <span className="muted"> {v.version}</span> : null}
            <span className="sr-only">
              {" "}
              — {title}, voir la fiche
            </span>
          </Link>
        </h3>
        {specs.length ? (
          <ul className="vcard__specs" aria-label="Caractéristiques principales">
            {specs.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        ) : null}
        <div className="vcard__foot">
          {sold ? (
            <span className="vcard__price vcard__price--none">Vendu</span>
          ) : v.price !== null ? (
            <span className="vcard__price">{formatPrice(v.price)}</span>
          ) : (
            <span className="vcard__price vcard__price--none">Prix sur demande</span>
          )}
          <span className="vcard__cta" aria-hidden="true">
            Voir la fiche <ArrowRight />
          </span>
        </div>
      </div>
    </article>
  );
}
