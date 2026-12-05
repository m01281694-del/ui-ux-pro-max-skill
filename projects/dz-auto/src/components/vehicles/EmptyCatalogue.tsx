import Link from "next/link";
import { ArrowRight } from "../icons";

/** État vide premium : aucune fausse annonce, une invitation claire à prendre contact. */
export function EmptyCatalogue({ headingLevel = 3 }: { headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <div className="empty" data-reveal>
      <div className="empty__text">
        <p className="eyebrow">Catalogue</p>
        <H className="title-md">Les prochains véhicules arrivent.</H>
        <p className="muted" style={{ maxWidth: "46ch" }}>
          Aucun véhicule n&apos;est publié pour le moment. Vous voulez vendre votre voiture&nbsp;? ZD AUTO rachète tout, quel que
          soit son état.
        </p>
        <div className="empty__actions">
          <Link href="/estimation" className="btn btn--primary" data-magnetic>
            Estimer mon véhicule
            <span className="btn__icon">
              <ArrowRight width={18} height={18} />
            </span>
          </Link>
        </div>
      </div>
      <div className="empty__visual" aria-hidden="true">
        <picture>
          <source type="image/avif" srcSet="/visuals/citadine-grise-800.avif 800w, /visuals/citadine-grise-1400.avif 1400w" sizes="(max-width: 820px) 100vw, 45vw" />
          <img src="/visuals/citadine-grise-1400.webp" srcSet="/visuals/citadine-grise-800.webp 800w, /visuals/citadine-grise-1400.webp 1400w" sizes="(max-width: 820px) 100vw, 45vw" alt="" width={1400} height={933} loading="lazy" decoding="async" />
        </picture>
      </div>
    </div>
  );
}
