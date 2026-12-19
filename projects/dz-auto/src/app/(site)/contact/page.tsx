import type { Metadata } from "next";
import { social } from "@/lib/seo";
import Link from "next/link";
import { ContactForm } from "@/components/forms/ContactForm";
import { turnstileSiteKey } from "@/lib/integrations/turnstile";
import { Clock, Mail, Phone, Pin, Whatsapp } from "@/components/icons";
import { PageHero } from "@/components/site/PageHero";
import { createFormToken } from "@/lib/contact";
import { getDb } from "@/lib/db";
import { telHref } from "@/lib/format";
import { formatAddress, getSettings, hasAddress } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Contact — rachat de voiture à Marseille et dans les Bouches-du-Rhône",
  description: "Contactez ZD AUTO, rachat de voiture à Marseille et dans les Bouches-du-Rhône, quel que soit leur état. Téléphone, e-mail et formulaire de contact.",
  alternates: { canonical: "/contact" },
  ...social("/contact", "Contact — rachat de voiture à Marseille et dans les Bouches-du-Rhône | ZD AUTO", "Contactez ZD AUTO, rachat de voiture à Marseille et dans les Bouches-du-Rhône, quel que soit leur état. Téléphone, e-mail et formulaire de contact."),
};

export default async function ContactPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const settings = await getSettings(await getDb());
  const c = settings.contact;
  const whatsapp = c.whatsapp.replace(/[^\d]/g, "");
  const allowSell = settings.features.acceptSellOffers;
  const hasDirect = Boolean(c.phone || c.email || whatsapp);

  return (
    <>
      <PageHero crumbs={[{ label: "Contact" }]} eyebrow="Contact" title={<>Parlons<br />de votre voiture.</>}>
        <p className="lead">Une voiture à vendre, une question&nbsp;: appelez ou écrivez à ZD AUTO. Attention&nbsp;: ZD AUTO rachète tout&nbsp;!</p>
      </PageHero>
      <section className="section--tight" style={{ paddingTop: 0 }}>
        <div className="container split">
          <div className="stack" style={{ "--gap": "28px" } as React.CSSProperties} data-reveal>
            {hasDirect ? (
              <div className="panel stack" style={{ "--gap": "16px" } as React.CSSProperties}>
                <h2 className="title-md">Coordonnées</h2>
                <ul className="contact-list">
                  {c.phone ? (
                    <li>
                      <a href={telHref(c.phone)} className="link">
                        <Phone /> {c.phone}
                      </a>
                    </li>
                  ) : null}
                  {whatsapp ? (
                    <li>
                      <a href={`https://wa.me/${whatsapp}`} className="link" target="_blank" rel="noopener noreferrer">
                        <Whatsapp /> WhatsApp
                      </a>
                    </li>
                  ) : null}
                  {c.email ? (
                    <li>
                      <a href={`mailto:${c.email}`} className="link">
                        <Mail /> {c.email}
                      </a>
                    </li>
                  ) : null}
                </ul>
              </div>
            ) : null}
            <div className="panel stack" style={{ "--gap": "16px" } as React.CSSProperties}>
              <h2 className="title-md">Zone</h2>
              <ul className="contact-list">
                <li>
                  <span>
                    <Pin /> {hasAddress(settings) ? formatAddress(settings) : "Marseille et les Bouches-du-Rhône"}
                  </span>
                </li>
                {c.mapsUrl ? (
                  <li>
                    <a href={c.mapsUrl} className="link link--accent" target="_blank" rel="noopener noreferrer">
                      Voir sur la carte
                    </a>
                  </li>
                ) : null}
                {c.hours ? (
                  <li>
                    <span style={{ alignItems: "start" }}>
                      <Clock /> <span style={{ whiteSpace: "pre-line" }}>{c.hours}</span>
                    </span>
                  </li>
                ) : null}
              </ul>
            </div>
            <p className="muted">
              Vous voulez vendre votre voiture&nbsp;? Le{" "}
              <Link href="/estimation" className="link link--accent">
                formulaire d&apos;estimation
              </Link>{" "}
              permet de décrire le véhicule en détail.
            </p>
          </div>
          <div className="panel" data-reveal style={{ "--d": 120 } as React.CSSProperties}>
            <h2 className="title-md" style={{ marginBottom: 22 }}>
              Envoyer une demande
            </h2>
            <ContactForm formToken={createFormToken()} turnstileSiteKey={turnstileSiteKey()} allowSell={allowSell} defaultTopic={allowSell && sp.objet === "vente" ? "sell" : "general"} />
          </div>
        </div>
      </section>
    </>
  );
}
