import Link from "next/link";
import { ArrowRight } from "../icons";

export function NotFoundView() {
  return (
    <section className="notfound" aria-labelledby="nf-title">
      <div className="stack" style={{ "--gap": "26px", justifyItems: "center" } as React.CSSProperties}>
        <p className="notfound__code metal" aria-hidden="true">
          404
        </p>
        <h1 id="nf-title" className="title-lg">
          Hors piste.
        </h1>
        <p className="lead" style={{ textAlign: "center" }}>
          Cette page n&apos;existe pas ou n&apos;est plus en ligne. Le véhicule recherché a peut-être été retiré du catalogue.
        </p>
        <div className="row" style={{ justifyContent: "center" }}>
          <Link href="/vehicules" className="btn btn--primary" data-magnetic>
            Voir les véhicules
            <span className="btn__icon">
              <ArrowRight width={18} height={18} />
            </span>
          </Link>
          <Link href="/" className="btn btn--ghost" data-magnetic>
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    </section>
  );
}
