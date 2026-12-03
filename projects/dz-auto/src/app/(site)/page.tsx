import type { Metadata } from "next";
import Link from "next/link";
import { HeroCinema } from "@/components/home/HeroCinema";
import { Story, type Chapter } from "@/components/home/Story";
import { ArrowRight, Mail, Phone, Whatsapp } from "@/components/icons";
import { JsonLd } from "@/components/site/JsonLd";
import { EmptyCatalogue } from "@/components/vehicles/EmptyCatalogue";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { getDb } from "@/lib/db";
import { telHref } from "@/lib/format";
import { getHomeVehicles, vehicleStats } from "@/lib/repo/vehicles";
import { getSettings } from "@/lib/settings";
import { organizationLd } from "@/lib/structured-data";

export const metadata: Metadata = {
  title: { absolute: "DZ AUTO — Achat et revente de véhicules à Marseille" },
  description:
    "DZ AUTO achète et revend des véhicules automobiles à Marseille et dans ses environs. Consultez les véhicules disponibles et contactez-nous directement.",
  alternates: { canonical: "/" },
  openGraph: { url: "/" },
};

const MARQUEE = ["Achat", "Revente", "Marseille", "Drive the experience"];

// Textes repris tels quels de l'existant : rien n'est inventé sur l'activité.
const CHAPTERS: Chapter[] = [
  { key: "achat", index: "A", title: "Achat", text: "DZ AUTO achète des véhicules automobiles en vue de leur revente.", img: "achat", alt: "Feu arrière d'une voiture, détail en gros plan — photo d'illustration" },
  {
    key: "revente",
    index: "R",
    title: "Revente",
    text: "Les véhicules disponibles sont présentés en ligne, fiche par fiche, avec leurs photos et caractéristiques.",
    img: "revente",
    alt: "Voiture noire de nuit sous un halo de lumière — photo d'illustration",
  },
  { key: "marseille", index: "M", title: "Marseille", text: "Une activité ancrée à Marseille et dans ses environs, avec un interlocuteur direct.", img: "marseille", alt: "Le Vieux-Port de Marseille — photo d'illustration" },
];

const pic = (name: string, sizes: string, alt: string, w: number, h: number, extra?: React.ImgHTMLAttributes<HTMLImageElement>) => (
  <picture>
    <source type="image/avif" srcSet={`/visuals/${name}-800.avif 800w, /visuals/${name}-1400.avif 1400w`} sizes={sizes} />
    <img src={`/visuals/${name}-1400.webp`} srcSet={`/visuals/${name}-800.webp 800w, /visuals/${name}-1400.webp 1400w`} sizes={sizes} alt={alt} width={w} height={h} loading="lazy" decoding="async" {...extra} />
  </picture>
);

export default async function HomePage() {
  const db = await getDb();
  const [settings, vehicles, stats] = await Promise.all([getSettings(db), getHomeVehicles(db, 6), vehicleStats(db)]);
  const c = settings.contact;
  const whatsapp = c.whatsapp.replace(/[^\d]/g, "");
  const visibleCount = stats.online;

  return (
    <>
      <JsonLd data={organizationLd(settings)} />
      <HeroCinema />

      <div className="marquee" aria-hidden="true">
        <div className="marquee__track">
          {[0, 1].map((k) => (
            <div key={k} className="marquee__item" style={{ gap: 56, display: "inline-flex" }}>
              {[...MARQUEE, ...MARQUEE].map((w, i) => (
                <span key={`${k}-${i}`} className="marquee__item">
                  {w}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ------------------------------------------------------------ Univers */}
      <section id="univers" className="section" aria-labelledby="univers-title">
        <div className="container univers">
          <div className="univers__intro">
            <div className="section-head__top" data-reveal>
              <span className="index">01</span>
              <span className="eyebrow">L&apos;univers DZ AUTO</span>
            </div>
            <h2 id="univers-title" className="title-xl" style={{ marginTop: 24 }} data-reveal>
              L&apos;automobile,
              <br />
              <span className="outline-text">vue de près.</span>
            </h2>
          </div>
          <div className="univers__text" data-reveal style={{ "--d": 120 } as React.CSSProperties}>
            <p className="lead">
              DZ AUTO est une activité d&apos;achat et de revente de véhicules automobiles, à Marseille et dans ses environs.
            </p>
            <p className="muted">
              Chaque véhicule mis en ligne est présenté avec les informations dont vous avez besoin : photos, caractéristiques,
              disponibilité et prix lorsqu&apos;il est fixé. Pour le reste, un échange direct avec DZ AUTO.
            </p>
            <Link href="/a-propos" className="link link--accent">
              Découvrir DZ AUTO <ArrowRight width={18} height={18} />
            </Link>
          </div>
          <figure className="univers__visual univers__visual--a" data-reveal="clip" style={{ margin: 0 }}>
            {pic("optique", "(max-width: 900px) 100vw, 66vw", "Phares ronds d'une voiture, gros plan — photo d'illustration", 1400, 933, { "data-parallax": "", style: { "--px": "28px" } as React.CSSProperties } as React.ImgHTMLAttributes<HTMLImageElement>)}
            <figcaption className="univers__caption">Photo d&apos;illustration · optiques</figcaption>
          </figure>
          <figure className="univers__visual univers__visual--b" data-reveal="clip" style={{ margin: 0, "--d": 150 } as React.CSSProperties}>
            <picture>
              <source type="image/avif" srcSet="/visuals/brume-700.avif 700w, /visuals/brume-1100.avif 1100w" sizes="(max-width: 900px) 100vw, 33vw" />
              <img
                src="/visuals/brume-1100.webp"
                srcSet="/visuals/brume-700.webp 700w, /visuals/brume-1100.webp 1100w"
                sizes="(max-width: 900px) 100vw, 33vw"
                alt="Voiture ancienne dans le brouillard — photo d'illustration"
                width={1100}
                height={1656}
                loading="lazy"
                decoding="async"
                data-parallax
                style={{ "--px": "40px" } as React.CSSProperties}
              />
            </picture>
            <figcaption className="univers__caption">Photo d&apos;illustration · atmosphère</figcaption>
          </figure>
        </div>
        <div className="container">
          <Story chapters={CHAPTERS} />
        </div>
      </section>

      {/* ---------------------------------------------------------- Catalogue */}
      <section id="vehicules" className="section section--tight" aria-labelledby="vehicules-title">
        <div className="container">
          <div className="section-head">
            <div className="section-head__top" data-reveal>
              <span className="index">02</span>
              <span className="eyebrow">Catalogue</span>
            </div>
            <div className="page-hero__row">
              <h2 id="vehicules-title" className="title-xl" data-reveal>
                Véhicules
                <br />
                <span className="metal">disponibles</span>
              </h2>
              {vehicles.length ? (
                <div className="stack" data-reveal style={{ "--gap": "14px", justifyItems: "start" } as React.CSSProperties}>
                  <p className="muted">
                    {visibleCount} véhicule{visibleCount > 1 ? "s" : ""} en ligne actuellement.
                  </p>
                  <Link href="/vehicules" className="btn btn--ghost" data-magnetic>
                    Voir tout le catalogue
                    <span className="btn__icon">
                      <ArrowRight width={18} height={18} />
                    </span>
                  </Link>
                </div>
              ) : null}
            </div>
          </div>
          {vehicles.length ? (
            <div className="vehicle-grid">
              {vehicles.map((v, i) => (
                <VehicleCard key={v.id} v={v} delay={(i % 3) * 90} />
              ))}
            </div>
          ) : (
            <EmptyCatalogue />
          )}
        </div>
      </section>

      {/* --------------------------------------------------------- Expérience */}
      <section id="experience" className="section experience" aria-labelledby="experience-title">
        <div className="container">
          <div className="section-head">
            <div className="section-head__top" data-reveal>
              <span className="index">03</span>
              <span className="eyebrow">L&apos;expérience</span>
            </div>
            <h2 id="experience-title" className="title-xl" data-reveal>
              Achat <span className="accent">&amp;</span> revente
            </h2>
          </div>
          <div className="tracks">
            <article className="track" data-reveal>
              <p className="track__big outline-text" aria-hidden="true">
                Rev.
              </p>
              <div className="track__body">
                <h3 className="title-md">Trouver votre véhicule</h3>
                <p>
                  Consultez les véhicules disponibles à la revente, filtrez par marque, budget, kilométrage ou énergie, puis
                  contactez DZ AUTO depuis la fiche du véhicule qui vous intéresse.
                </p>
                <Link href="/vehicules" className="link link--accent">
                  Parcourir le catalogue <ArrowRight width={18} height={18} />
                </Link>
              </div>
            </article>
            <article className="track" data-reveal style={{ "--d": 120 } as React.CSSProperties}>
              <p className="track__big outline-text" aria-hidden="true">
                Ach.
              </p>
              <div className="track__body">
                <h3 className="title-md">L&apos;achat de véhicules</h3>
                <p>
                  {settings.features.acceptSellOffers
                    ? "Vous souhaitez vendre votre véhicule ? Décrivez-le via le formulaire de contact : DZ AUTO vous répond directement."
                    : `DZ AUTO achète des véhicules automobiles en vue de leur revente. Pour toute question, écrivez-nous${c.phone ? " ou appelez-nous" : ""}.`}
                </p>
                <Link href={settings.features.acceptSellOffers ? "/contact?objet=vente" : "/contact"} className="link link--accent">
                  {settings.features.acceptSellOffers ? "Proposer un véhicule" : "Nous contacter"} <ArrowRight width={18} height={18} />
                </Link>
              </div>
            </article>
          </div>
          <ol className="steps" aria-label="Comment ça se passe">
            <li className="step">
              <h3>Repérer</h3>
              <p>Parcourez le catalogue en ligne et ses fiches détaillées.</p>
            </li>
            <li className="step">
              <h3>Échanger</h3>
              <p>Posez vos questions via le formulaire{c.phone ? " ou par téléphone" : ""} : votre demande arrive directement chez DZ AUTO.</p>
            </li>
            <li className="step">
              <h3>Concrétiser</h3>
              <p>Convenez avec DZ AUTO de la suite à donner, en toute transparence.</p>
            </li>
          </ol>
        </div>
      </section>

      {/* ------------------------------------------------------------ Contact */}
      <section className="section section--tight" aria-labelledby="contact-title">
        <div className="container">
          <div className="contact-band" data-reveal>
            <picture className="contact-band__visual">
              <source type="image/avif" srcSet="/visuals/signal-800.avif 800w, /visuals/signal-1400.avif 1400w" sizes="60vw" />
              <img src="/visuals/signal-1400.webp" srcSet="/visuals/signal-800.webp 800w, /visuals/signal-1400.webp 1400w" sizes="60vw" alt="" width={1400} height={933} loading="lazy" decoding="async" />
            </picture>
            <div className="stack" style={{ "--gap": "22px" } as React.CSSProperties}>
              <p className="eyebrow">Contact</p>
              <h2 id="contact-title" className="title-lg">
                Un véhicule
                <br />
                vous intéresse ?
              </h2>
              <p className="lead">Écrivez à DZ AUTO : votre demande est enregistrée et traitée directement.</p>
            </div>
            <div className="contact-band__actions">
              <Link href="/contact" className="btn btn--primary" data-magnetic>
                <Mail width={18} height={18} /> Écrire à DZ AUTO
              </Link>
              {c.phone ? (
                <a href={telHref(c.phone)} className="btn btn--ghost" data-magnetic>
                  <Phone width={18} height={18} /> {c.phone}
                </a>
              ) : null}
              {whatsapp ? (
                <a href={`https://wa.me/${whatsapp}`} className="btn btn--ghost" target="_blank" rel="noopener noreferrer" data-magnetic>
                  <Whatsapp width={18} height={18} /> WhatsApp
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
