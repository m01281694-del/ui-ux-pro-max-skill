import type { Metadata } from "next";
import { social } from "@/lib/seo";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { PageHero } from "@/components/site/PageHero";

export const metadata: Metadata = {
  title: "À propos — achat et revente automobile à Marseille",
  description: "DZ AUTO : activité d'achat et de revente de véhicules automobiles à Marseille et dans ses environs. Notre démarche et notre façon de présenter les véhicules.",
  alternates: { canonical: "/a-propos" },
  ...social("/a-propos", "À propos — achat et revente automobile à Marseille | DZ AUTO", "DZ AUTO : activité d’achat et de revente de véhicules automobiles à Marseille et dans ses environs. Notre démarche et notre façon de présenter les véhicules."),
};

/*
 * Page volontairement factuelle : aucune date de création, aucun chiffre, aucun avis
 * n'est inventé. Le propriétaire pourra enrichir ce texte (histoire, équipe) une fois validé.
 */
export default function AboutPage() {
  return (
    <>
      <PageHero crumbs={[{ label: "DZ AUTO" }]} eyebrow="Présentation" title={<>DZ<span className="accent">.</span>AUTO</>}>
        <p className="lead">Achat et revente de véhicules automobiles, à Marseille et dans ses environs.</p>
      </PageHero>

      <section className="section--tight" style={{ paddingTop: 0 }}>
        <div className="container">
          <figure className="univers__visual" data-reveal="clip" style={{ margin: 0, aspectRatio: "21 / 9" }}>
            <picture>
              <source type="image/avif" srcSet="/visuals/marseille-800.avif 800w, /visuals/marseille-1400.avif 1400w" sizes="100vw" />
              <img
                src="/visuals/marseille-1400.webp"
                srcSet="/visuals/marseille-800.webp 800w, /visuals/marseille-1400.webp 1400w"
                sizes="100vw"
                alt="Le Vieux-Port de Marseille — photo d'illustration"
                width={1400}
                height={788}
                decoding="async"
                data-parallax
              />
            </picture>
            <figcaption className="univers__caption">Photo d&apos;illustration · Marseille</figcaption>
          </figure>
        </div>
      </section>

      <section className="section">
        <div className="container split">
          <div data-reveal>
            <div className="section-head__top">
              <span className="index">01</span>
              <span className="eyebrow">L&apos;activité</span>
            </div>
            <h2 className="title-lg" style={{ marginTop: 22 }}>
              Acheter.
              <br />
              Revendre.
              <br />
              <span className="outline-text">Simplement.</span>
            </h2>
          </div>
          <div className="prose" data-reveal style={{ "--d": 120 } as React.CSSProperties}>
            <p>
              <strong>DZ AUTO</strong> est une activité d&apos;achat et de revente de véhicules automobiles, basée à Marseille et
              intervenant dans ses environs.
            </p>
            <p>
              Ce site présente les véhicules disponibles à la revente. Chaque fiche réunit les informations utiles : photos,
              caractéristiques, état de disponibilité et prix lorsqu&apos;il est fixé. Un véhicule vendu n&apos;est jamais présenté
              comme disponible.
            </p>
            <p>
              Pour toute question, chaque fiche comporte un formulaire de demande : votre message est transmis directement à DZ AUTO.
            </p>
            <div className="row" style={{ marginTop: 12 }}>
              <Link href="/vehicules" className="btn btn--primary" data-magnetic>
                Voir les véhicules
                <span className="btn__icon">
                  <ArrowRight width={18} height={18} />
                </span>
              </Link>
              <Link href="/contact" className="btn btn--ghost" data-magnetic>
                Nous contacter
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--tight experience">
        <div className="container">
          <ol className="steps" aria-label="Notre démarche">
            <li className="step">
              <h3>Transparence</h3>
              <p>Seules les informations confirmées sont publiées sur chaque fiche véhicule.</p>
            </li>
            <li className="step">
              <h3>Clarté</h3>
              <p>Disponible, réservé ou vendu : le statut de chaque véhicule est affiché clairement.</p>
            </li>
            <li className="step">
              <h3>Échange direct</h3>
              <p>Vos demandes arrivent directement chez DZ AUTO, sans intermédiaire.</p>
            </li>
          </ol>
        </div>
      </section>
    </>
  );
}
