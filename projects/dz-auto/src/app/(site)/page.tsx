import type { Metadata } from "next";
import { social } from "@/lib/seo";
import Link from "next/link";
import { HeroCinema } from "@/components/home/HeroCinema";
import { AlertIcon, ArrowRight, Mail, Phone, Whatsapp } from "@/components/icons";
import { JsonLd } from "@/components/site/JsonLd";
import { Picture } from "@/components/site/Picture";
import { getDb } from "@/lib/db";
import { telHref } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { CONDITIONS } from "@/lib/site";
import { organizationLd } from "@/lib/structured-data";

const DESCRIPTION =
  "ZD AUTO rachète tous les véhicules à Marseille et dans ses environs : accidentés, en panne, à réparer, anciens ou très kilométrés. Demandez une estimation de votre véhicule.";

export const metadata: Metadata = {
  title: { absolute: "ZD AUTO — Rachat de véhicules à Marseille, quel que soit l'état" },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  ...social("/", "ZD AUTO — Rachat de véhicules à Marseille, quel que soit l'état", DESCRIPTION),
};

// Activité réelle : ZD AUTO rachète des véhicules, quel que soit leur état. Ni revente, ni concession. Aucun service inventé.
const STATEMENT = "ZD AUTO rachète tous les véhicules, quel que soit leur état, à Marseille et dans ses environs.";

const PANELS = [
  {
    key: "estimation",
    n: "01",
    title: "Estimation",
    text: "Décrivez votre véhicule en ligne : marque, modèle, année, kilométrage et état. ZD AUTO étudie votre demande et vous recontacte.",
    img: "achat",
    alt: "Vieille berline bleue rouillée garée sous les arbres — photo d'illustration",
  },
  {
    key: "etat",
    n: "02",
    title: "Tous états",
    text: "Accidenté, en panne, à réparer, ancien ou très kilométré : ZD AUTO rachète tout.",
    img: "revente",
    alt: "Berline grise accidentée, avant enfoncé — photo d'illustration",
  },
  { key: "marseille", n: "03", title: "Marseille", text: "Une activité ancrée à Marseille et dans ses environs, avec un interlocuteur direct.", img: "marseille", alt: "Le Vieux-Port de Marseille — photo d'illustration" },
];

const css = (v: Record<string, string | number>) => v as React.CSSProperties;

export default async function HomePage() {
  const db = await getDb();
  const settings = await getSettings(db);
  const c = settings.contact;
  const whatsapp = c.whatsapp.replace(/[^\d]/g, "");
  const words = STATEMENT.split(" ");

  const STEPS = [
    { title: "Décrire", text: "Remplissez le formulaire d'estimation : marque, modèle, année, kilométrage et état réel du véhicule." },
    {
      title: "Échanger",
      text: `ZD AUTO vous recontacte${c.phone ? " (ou appelez directement)" : ""} pour préciser l'état du véhicule. Des photos peuvent être envoyées à ce moment-là.`,
    },
    { title: "Conclure", text: "Convenez avec ZD AUTO du rachat de votre véhicule, en toute transparence." },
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
                alt="Phare rond d'une voiture ancienne à la carrosserie usée — photo d'illustration"
                width={1400}
                height={1750}
                data-parallax=""
                style={css({ "--px": "36px" })}
              />
              <figcaption className="frame__caption">Photo d&apos;illustration</figcaption>
            </figure>
            <div className="presentation__text" data-reveal style={css({ "--d": 120 })}>
              <p className="lead">
                Voiture accidentée, en panne, à réparer, ancienne, très kilométrée ou en bon état : ZD AUTO rachète tout.
              </p>
              <p className="muted">Décrivez votre véhicule, ZD AUTO vous répond directement. Pas de concession, pas d&apos;intermédiaire.</p>
              <Link href="/estimation" className="link link--accent">
                Faire estimer mon véhicule <ArrowRight width={18} height={18} />
              </Link>
            </div>
            <figure className="frame frame--wide presentation__b" data-reveal="clip" style={css({ "--d": 160 })}>
              <Picture
                name="optique"
                widths={[800, 1400]}
                sizes="(max-width: 900px) 100vw, 54vw"
                alt="Phare rouillé et calandre d'une vieille voiture — photo d'illustration"
                width={1400}
                height={933}
                data-parallax=""
                style={css({ "--px": "28px" })}
              />
              <figcaption className="frame__caption">Photo d&apos;illustration</figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------- 02 · On rachète tout */}
      <section id="selection" className="chapter selection" aria-labelledby="selection-title">
        <div className="container">
          <header className="chapter__row">
            <div>
              <div className="chapter__head" data-reveal>
                <span className="chapter__n">02</span>
                <span className="chapter__label">Rachat</span>
              </div>
              <h2 id="selection-title" className="title-xl chapter__title" data-reveal>
                On rachète <em>tout</em>
              </h2>
            </div>
            <ul className="conditions" aria-label="États de véhicules rachetés" data-reveal style={css({ "--d": 120 })}>
              {CONDITIONS.map((label) => (
                <li key={label}>{label}</li>
              ))}
            </ul>
          </header>
        </div>
        <div className="showroom" data-reveal="clip">
          <Picture
            name="studio"
            widths={[1280, 1920, 2560]}
            sizes="100vw"
            alt="Vieux break beige à la carrosserie rouillée, galerie sur le toit — photo d'illustration"
            width={2560}
            height={1440}
            mobile={{ name: "studio-m", widths: [720, 1080] }}
            className="showroom__media"
            data-parallax=""
            style={css({ "--px": "40px" })}
          />
          <div className="container showroom__caption">
            <p className="showroom__kicker showroom__kicker--alert">
              <AlertIcon width={16} height={16} /> Attention
            </p>
            <h3 className="showroom__title">ZD AUTO rachète tout&nbsp;!</h3>
            <p className="showroom__text">
              Accidentée, en panne, à réparer, ancienne ou très kilométrée : quel que soit l&apos;état de votre voiture, demandez une
              estimation.
            </p>
            <div className="showroom__actions">
              <Link href="/estimation" className="btn btn--primary" data-magnetic data-umami-event="cta-rachat-estimation">
                Estimer mon véhicule
                <span className="btn__icon">
                  <ArrowRight width={18} height={18} />
                </span>
              </Link>
              {c.phone ? (
                <a href={telHref(c.phone)} className="btn btn--ghost" data-magnetic data-umami-event="appel-telephone">
                  <Phone width={18} height={18} /> {c.phone}
                </a>
              ) : null}
            </div>
          </div>
          <p className="showroom__note">Photo d&apos;illustration</p>
        </div>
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
                Estimation,
                <br />
                rachat,
                <br />
                <em>en direct.</em>
              </h2>
              <p className="muted">ZD AUTO rachète votre véhicule, quel que soit son état. Rien de plus, rien de moins.</p>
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
                  {p.key !== "marseille" ? (
                    <Link href="/estimation" className="link link--accent">
                      {p.key === "estimation" ? "Demander une estimation" : "Estimer mon véhicule"} <ArrowRight width={18} height={18} />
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
              <Picture name="signal" widths={[800, 1400]} sizes="(max-width: 900px) 100vw, 44vw" alt="Mécanicien penché sous le capot de vieux utilitaires — photo d'illustration" width={1400} height={933} />
              <figcaption className="frame__caption">Photo d&apos;illustration</figcaption>
            </figure>
          </div>
          <div className="support__body">
            <div className="chapter__head" data-reveal>
              <span className="chapter__n">04</span>
              <span className="chapter__label">Estimation</span>
            </div>
            <h2 id="support-title" className="title-xl chapter__title" data-reveal>
              Faire estimer <em>votre</em> véhicule
            </h2>
            <p className="lead" data-reveal style={css({ "--d": 100 })}>
              Remplissez le formulaire d&apos;estimation ou appelez directement ZD AUTO. Décrivez l&apos;état réel du véhicule, même
              s&apos;il est accidenté ou ne roule plus&nbsp;: c&apos;est ce qui permet une réponse juste.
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
            <Link href="/estimation" className="btn btn--primary support__cta" data-reveal data-magnetic data-umami-event="cta-etapes-estimation">
              Demander une estimation
              <span className="btn__icon">
                <ArrowRight width={18} height={18} />
              </span>
            </Link>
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
            Une voiture
            <br />
            <em>à vendre&nbsp;?</em>
          </h2>
          <p className="lead" data-reveal style={css({ "--d": 100 })}>
            Attention&nbsp;: ZD AUTO rachète tout&nbsp;! Demandez une estimation en ligne ou appelez directement.
          </p>
          <div className="finale__actions" data-reveal style={css({ "--d": 180 })}>
            <Link href="/estimation" className="btn btn--primary" data-magnetic data-umami-event="cta-final-estimation">
              Estimer mon véhicule
              <span className="btn__icon">
                <ArrowRight width={18} height={18} />
              </span>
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
            {c.email ? (
              <a href={`mailto:${c.email}`} className="btn btn--ghost" data-magnetic data-umami-event="email">
                <Mail width={18} height={18} /> {c.email}
              </a>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
