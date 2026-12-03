import type { Metadata } from "next";
import { social } from "@/lib/seo";
import Link from "next/link";
import { HeroCinema } from "@/components/home/HeroCinema";
import { ArrowRight, Mail, Phone, Whatsapp } from "@/components/icons";
import { JsonLd } from "@/components/site/JsonLd";
import { Picture } from "@/components/site/Picture";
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
  ...social("/", "DZ AUTO — Achat et revente de véhicules à Marseille", "DZ AUTO achète et revend des véhicules automobiles à Marseille et dans ses environs. Consultez les véhicules disponibles et contactez-nous directement."),
};

// Tous les textes reprennent l'activité réelle : achat et revente, Marseille. Aucun service inventé.
const STATEMENT = "DZ AUTO achète et revend des véhicules automobiles, à Marseille et dans ses environs.";

const PANELS = [
  { key: "achat", n: "01", title: "Achat", text: "DZ AUTO achète des véhicules automobiles en vue de leur revente.", img: "achat", alt: "Feu arrière d'une voiture, détail en gros plan — photo d'illustration" },
  {
    key: "revente",
    n: "02",
    title: "Revente",
    text: "Les véhicules disponibles sont présentés en ligne, fiche par fiche, avec leurs photos et caractéristiques.",
    img: "revente",
    alt: "Voiture noire de nuit sous un halo de lumière — photo d'illustration",
  },
  { key: "marseille", n: "03", title: "Marseille", text: "Une activité ancrée à Marseille et dans ses environs, avec un interlocuteur direct.", img: "marseille", alt: "Le Vieux-Port de Marseille — photo d'illustration" },
];

const css = (v: Record<string, string | number>) => v as React.CSSProperties;

export default async function HomePage() {
  const db = await getDb();
  const [settings, vehicles, stats] = await Promise.all([getSettings(db), getHomeVehicles(db, 5), vehicleStats(db)]);
  const c = settings.contact;
  const whatsapp = c.whatsapp.replace(/[^\d]/g, "");
  const sell = settings.features.acceptSellOffers;
  const words = STATEMENT.split(" ");
  const [feature, ...others] = vehicles;

  const STEPS = [
    { title: "Repérer", text: "Parcourez le catalogue en ligne et ses fiches détaillées : photos, caractéristiques, disponibilité." },
    { title: "Échanger", text: `Posez vos questions via le formulaire${c.phone ? " ou par téléphone" : ""} : votre demande arrive directement chez DZ AUTO.` },
    { title: "Concrétiser", text: "Convenez avec DZ AUTO de la suite à donner, en toute transparence." },
  ];

  return (
    <>
      <JsonLd data={organizationLd(settings)} />
      <HeroCinema />

      {/* ------------------------------------------------- 01 · Présentation */}
      <section id="presentation" className="chapter presentation" aria-labelledby="presentation-title">
        <div className="container">
          <header className="chapter__head" data-reveal>
            <span className="chapter__n">01</span>
            <span className="chapter__label">Présentation</span>
          </header>
          <h2 id="presentation-title" className="statement" data-scrub="read" style={css({ "--n": words.length })}>
            {words.map((w, i) => (
              <span key={i} className="statement__w" style={css({ "--w": i })}>
                {w}{" "}
              </span>
            ))}
          </h2>
          <div className="presentation__grid">
            <figure className="frame frame--tall presentation__a" data-reveal="clip">
              <Picture
                name="calandre"
                widths={[800, 1400]}
                sizes="(max-width: 900px) 100vw, 38vw"
                alt="Calandre d'une berline noire dans un studio sombre — photo d'illustration"
                width={1400}
                height={1750}
                data-parallax=""
                style={css({ "--px": "36px" })}
              />
              <figcaption className="frame__caption">Photo d&apos;illustration</figcaption>
            </figure>
            <div className="presentation__text" data-reveal style={css({ "--d": 120 })}>
              <p className="lead">
                Chaque véhicule mis en ligne est présenté avec les informations dont vous avez besoin : photos, caractéristiques,
                disponibilité et prix lorsqu&apos;il est fixé.
              </p>
              <p className="muted">Pour le reste, un échange direct avec DZ AUTO.</p>
              <Link href="/a-propos" className="link link--accent">
                Découvrir DZ AUTO <ArrowRight width={18} height={18} />
              </Link>
            </div>
            <figure className="frame frame--wide presentation__b" data-reveal="clip" style={css({ "--d": 160 })}>
              <Picture
                name="optique"
                widths={[800, 1400]}
                sizes="(max-width: 900px) 100vw, 54vw"
                alt="Phares ronds d'une voiture, gros plan — photo d'illustration"
                width={1400}
                height={933}
                data-parallax=""
                style={css({ "--px": "28px" })}
              />
              <figcaption className="frame__caption">Photo d&apos;illustration · optiques</figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------- 02 · Sélection */}
      <section id="selection" className="chapter selection" aria-labelledby="selection-title">
        <div className="container">
          <header className="chapter__row">
            <div>
              <div className="chapter__head" data-reveal>
                <span className="chapter__n">02</span>
                <span className="chapter__label">Sélection</span>
              </div>
              <h2 id="selection-title" className="title-xl chapter__title" data-reveal>
                Les véhicules <em>disponibles</em>
              </h2>
            </div>
            {vehicles.length ? (
              <div className="chapter__aside" data-reveal style={css({ "--d": 120 })}>
                <p className="muted">
                  {stats.online} véhicule{stats.online > 1 ? "s" : ""} en ligne actuellement.
                </p>
                <Link href="/vehicules" className="btn btn--ghost" data-magnetic>
                  Tout le catalogue
                  <span className="btn__icon">
                    <ArrowRight width={18} height={18} />
                  </span>
                </Link>
              </div>
            ) : null}
          </header>
        </div>
        {feature ? (
          <div className="container selection__grid">
            <VehicleCard v={feature} feature priority />
            {others.map((v, i) => (
              <VehicleCard key={v.id} v={v} delay={(i % 2) * 110} />
            ))}
          </div>
        ) : (
          <div className="showroom" data-reveal="clip">
            <Picture
              name="studio"
              widths={[1280, 1920, 2560]}
              sizes="100vw"
              alt="Coupé noir dans un studio sombre — photo d'illustration, aucun véhicule à vendre"
              width={2560}
              height={1440}
              mobile={{ name: "studio-m", widths: [720, 1080] }}
              className="showroom__media"
              data-parallax=""
              style={css({ "--px": "40px" })}
            />
            <div className="container showroom__caption">
              <p className="showroom__kicker">Catalogue</p>
              <h3 className="showroom__title">Les prochains véhicules arrivent.</h3>
              <p className="showroom__text">
                Aucun véhicule n&apos;est publié pour le moment. Les véhicules disponibles apparaîtront ici dès leur mise en ligne.
                Une question, une recherche précise ? Écrivez-nous.
              </p>
              <div className="showroom__actions">
                <Link href="/contact" className="btn btn--primary" data-magnetic>
                  Contacter DZ AUTO
                  <span className="btn__icon">
                    <ArrowRight width={18} height={18} />
                  </span>
                </Link>
                <Link href="/vehicules" className="btn btn--ghost" data-magnetic>
                  Voir le catalogue
                </Link>
              </div>
            </div>
            <p className="showroom__note">Photo d&apos;illustration · véhicule hors stock</p>
          </div>
        )}
      </section>

      {/* ----------------------------------------------------- 03 · Démarche */}
      <section id="demarche" className="pan" aria-labelledby="demarche-title" data-scrub="pin">
        <div className="pan__sticky">
          <div className="pan__track">
            <div className="pan__intro">
              <div className="chapter__head">
                <span className="chapter__n">03</span>
                <span className="chapter__label">Démarche</span>
              </div>
              <h2 id="demarche-title" className="title-xl">
                Achat,
                <br />
                revente,
                <br />
                <em>en direct.</em>
              </h2>
              <p className="muted">DZ AUTO achète et revend des véhicules automobiles. Rien de plus, rien de moins.</p>
              <span className="pan__hint" aria-hidden="true">
                Défiler <ArrowRight width={16} height={16} />
              </span>
            </div>
            {PANELS.map((p) => (
              <article key={p.key} className="pan__panel">
                <figure className="pan__media">
                  <Picture name={p.img} widths={[800, 1400]} sizes="(max-width: 900px) 100vw, 56vw" alt={p.alt} width={1400} height={933} />
                  <figcaption className="frame__caption">Photo d&apos;illustration</figcaption>
                </figure>
                <div className="pan__body">
                  <span className="pan__n">{p.n}</span>
                  <h3 className="pan__title">{p.title}</h3>
                  <p>{p.text}</p>
                  {p.key === "achat" ? (
                    <Link href={sell ? "/contact?objet=vente" : "/contact"} className="link link--accent">
                      {sell ? "Proposer un véhicule" : "Nous contacter"} <ArrowRight width={18} height={18} />
                    </Link>
                  ) : p.key === "revente" ? (
                    <Link href="/vehicules" className="link link--accent">
                      Parcourir le catalogue <ArrowRight width={18} height={18} />
                    </Link>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
          <div className="pan__progress" aria-hidden="true">
            <span />
          </div>
        </div>
      </section>

      {/* ----------------------------------------------- 04 · Accompagnement */}
      <section id="accompagnement" className="chapter support" aria-labelledby="support-title">
        <div className="container support__grid">
          <div className="support__visual">
            <figure className="frame frame--sticky" data-reveal="clip">
              <Picture name="signal" widths={[800, 1400]} sizes="(max-width: 900px) 100vw, 44vw" alt="Feux d'une voiture dans la nuit — photo d'illustration" width={1400} height={933} />
              <figcaption className="frame__caption">Photo d&apos;illustration</figcaption>
            </figure>
          </div>
          <div className="support__body">
            <div className="chapter__head" data-reveal>
              <span className="chapter__n">04</span>
              <span className="chapter__label">Accompagnement</span>
            </div>
            <h2 id="support-title" className="title-xl chapter__title" data-reveal>
              Trouver <em>votre</em> véhicule
            </h2>
            <p className="lead" data-reveal style={css({ "--d": 100 })}>
              Consultez les véhicules disponibles à la revente, filtrez par marque, budget, kilométrage ou énergie, puis contactez DZ
              AUTO depuis la fiche du véhicule qui vous intéresse.
            </p>
            <ol className="route" aria-label="Comment ça se passe" data-scrub="read">
              {STEPS.map((s, i) => (
                <li key={s.title} className="route__step" style={css({ "--k": i })}>
                  <span className="route__n">0{i + 1}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- Contact */}
      <section className="finale" aria-labelledby="contact-title" data-scrub>
        <Picture
          name="hero"
          widths={[1280, 1920, 2560]}
          sizes="100vw"
          alt=""
          width={2560}
          height={1707}
          mobile={{ name: "hero-m", widths: [720, 1080] }}
          className="finale__media"
        />
        <div className="container finale__inner">
          <p className="chapter__head" data-reveal>
            <span className="chapter__n">05</span>
            <span className="chapter__label">Contact</span>
          </p>
          <h2 id="contact-title" className="finale__title" data-reveal>
            Un véhicule
            <br />
            <em>vous intéresse&nbsp;?</em>
          </h2>
          <p className="lead" data-reveal style={css({ "--d": 100 })}>
            Écrivez à DZ AUTO : votre demande est enregistrée et traitée directement.
          </p>
          <div className="finale__actions" data-reveal style={css({ "--d": 180 })}>
            <Link href="/contact" className="btn btn--primary" data-magnetic data-umami-event="cta-final-contact">
              <Mail width={18} height={18} /> Écrire à DZ AUTO
            </Link>
            {c.phone ? (
              <a href={telHref(c.phone)} className="btn btn--ghost" data-magnetic data-umami-event="appel-telephone">
                <Phone width={18} height={18} /> {c.phone}
              </a>
            ) : null}
            {whatsapp ? (
              <a href={`https://wa.me/${whatsapp}`} className="btn btn--ghost" target="_blank" rel="noopener noreferrer" data-magnetic data-umami-event="whatsapp">
                <Whatsapp width={18} height={18} /> WhatsApp
              </a>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
