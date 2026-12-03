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
          Aucun véhicule n&apos;est publié pour le moment. Les véhicules disponibles apparaîtront ici dès leur mise en ligne. Une
          question, une recherche précise ? Écrivez-nous.
        </p>
        <div className="empty__actions">
          <Link href="/contact" className="btn btn--primary" data-magnetic>
            Contacter DZ AUTO
            <span className="btn__icon">
              <ArrowRight width={18} height={18} />
            </span>
          </Link>
        </div>
      </div>
      <div className="empty__visual" aria-hidden="true">
        <picture>
          <source type="image/avif" srcSet="/visuals/revente-800.avif 800w, /visuals/revente-1400.avif 1400w" sizes="(max-width: 820px) 100vw, 45vw" />
          <img src="/visuals/revente-1400.webp" srcSet="/visuals/revente-800.webp 800w, /visuals/revente-1400.webp 1400w" sizes="(max-width: 820px) 100vw, 45vw" alt="" width={1400} height={933} loading="lazy" decoding="async" />
        </picture>
      </div>
    </div>
  );
}
