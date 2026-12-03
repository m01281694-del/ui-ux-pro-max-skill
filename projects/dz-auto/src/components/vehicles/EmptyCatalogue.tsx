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
        <img src="/visuals/rear-900.webp" srcSet="/visuals/rear-900.webp 900w, /visuals/rear-1600.webp 1600w" sizes="(max-width: 820px) 100vw, 45vw" alt="" width={900} height={506} loading="lazy" decoding="async" />
      </div>
    </div>
  );
}
