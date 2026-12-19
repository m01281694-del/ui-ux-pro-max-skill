import type { Metadata } from "next";
import { social } from "@/lib/seo";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { PageHero } from "@/components/site/PageHero";

export const metadata: Metadata = {
  title: "À propos — rachat de voiture tous états dans les Bouches-du-Rhône",
  description: "ZD AUTO rachète les véhicules à Marseille et dans les Bouches-du-Rhône, quel que soit leur état : accidentés, en panne, à réparer, anciens. Notre démarche.",
  alternates: { canonical: "/a-propos" },
  ...social("/a-propos", "À propos — rachat de voiture tous états dans les Bouches-du-Rhône | ZD AUTO", "ZD AUTO rachète les véhicules à Marseille et dans les Bouches-du-Rhône, quel que soit leur état : accidentés, en panne, à réparer, anciens."),
};

/*
 * Page volontairement factuelle : aucune date de création, aucun chiffre, aucun avis
 * n'est inventé. Le propriétaire pourra enrichir ce texte (histoire, équipe) une fois validé.
 */
export default function AboutPage() {
  return (
    <>
      <PageHero crumbs={[{ label: "ZD AUTO" }]} eyebrow="Présentation" title={<>ZD<span className="accent">.</span>AUTO</>}>
        <p className="lead">Rachat de véhicules, quel que soit leur état, à Marseille et dans les Bouches-du-Rhône.</p>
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
              Racheter.
              <br />
              Tout.
              <br />
              <span className="outline-text">Simplement.</span>
            </h2>
          </div>
          <div className="prose" data-reveal style={{ "--d": 120 } as React.CSSProperties}>
            <p>
              <strong>ZD AUTO</strong> rachète les véhicules, à Marseille et dans les Bouches-du-Rhône. Ce n&apos;est pas une concession&nbsp;:
              ZD AUTO achète, il ne vend pas de voitures sur ce site.
            </p>
            <p>
              Attention&nbsp;: ZD AUTO rachète tout. Voiture accidentée, en panne, à réparer, ancienne, très kilométrée ou en bon
              état&nbsp;: chaque véhicule peut faire l&apos;objet d&apos;une demande d&apos;estimation.
            </p>
            <p>
              Décrivez votre véhicule avec le formulaire d&apos;estimation&nbsp;: votre demande est transmise directement à ZD AUTO, qui
              vous recontacte.
            </p>
            <div className="row" style={{ marginTop: 12 }}>
              <Link href="/estimation" className="btn btn--primary" data-magnetic>
                Estimer mon véhicule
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
              <h3>Tous états</h3>
              <p>Accidenté, en panne, à réparer, ancien ou très kilométré&nbsp;: ZD AUTO rachète tout.</p>
            </li>
            <li className="step">
              <h3>Estimation</h3>
              <p>Un formulaire simple&nbsp;: marque, modèle, année, kilométrage et état du véhicule.</p>
            </li>
            <li className="step">
              <h3>Échange direct</h3>
              <p>Vos demandes arrivent directement chez ZD AUTO, sans intermédiaire.</p>
            </li>
          </ol>
        </div>
      </section>
    </>
  );
}
