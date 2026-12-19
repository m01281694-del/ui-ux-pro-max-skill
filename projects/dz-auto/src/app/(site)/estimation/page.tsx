import type { Metadata } from "next";
import { social } from "@/lib/seo";
import { EstimationForm } from "@/components/forms/EstimationForm";
import { AlertIcon, Mail, Phone, Whatsapp } from "@/components/icons";
import { PageHero } from "@/components/site/PageHero";
import { createFormToken } from "@/lib/contact";
import { getDb } from "@/lib/db";
import { telHref } from "@/lib/format";
import { turnstileSiteKey } from "@/lib/integrations/turnstile";
import { getSettings } from "@/lib/settings";
import { CONDITIONS } from "@/lib/site";

const DESCRIPTION =
  "Faites estimer votre véhicule par ZD AUTO, à Marseille et dans les Bouches-du-Rhône : voiture accidentée, en panne, à réparer, ancienne ou très kilométrée. ZD AUTO rachète tout.";

export const metadata: Metadata = {
  title: "Estimation de votre véhicule — rachat tous états à Marseille",
  description: DESCRIPTION,
  alternates: { canonical: "/estimation" },
  ...social("/estimation", "Estimation de votre véhicule | ZD AUTO", DESCRIPTION),
};

export default async function EstimationPage() {
  const settings = await getSettings(await getDb());
  const c = settings.contact;
  const whatsapp = c.whatsapp.replace(/[^\d]/g, "");

  return (
    <>
      <PageHero crumbs={[{ label: "Estimation" }]} eyebrow="Estimation véhicule" title={<>Estimez<br />votre véhicule.</>}>
        <p className="hero__alert">
          <AlertIcon width={18} height={18} aria-hidden="true" /> Attention&nbsp;: ZD AUTO rachète tout&nbsp;!
        </p>
        <p className="lead">Décrivez votre voiture, quel que soit son état. ZD AUTO étudie votre demande et vous recontacte.</p>
      </PageHero>
      <section className="section--tight" style={{ paddingTop: 0 }}>
        <div className="container split">
          <div className="stack estimation-aside" style={{ "--gap": "28px" } as React.CSSProperties} data-reveal>
            <div className="panel stack" style={{ "--gap": "16px" } as React.CSSProperties}>
              <h2 className="title-md">On rachète tout</h2>
              <ul className="conditions" aria-label="États de véhicules rachetés">
                {CONDITIONS.map((label) => (
                  <li key={label}>{label}</li>
                ))}
              </ul>
              <p className="muted">
                Plus la description est précise (dégâts, panne, kilométrage), plus la réponse est juste. Des photos peuvent être envoyées
                lorsque ZD AUTO vous recontacte.
              </p>
            </div>
            {c.phone || c.email || whatsapp ? (
              <div className="panel stack" style={{ "--gap": "16px" } as React.CSSProperties}>
                <h2 className="title-md">Plus rapide&nbsp;?</h2>
                <ul className="contact-list">
                  {c.phone ? (
                    <li>
                      <a href={telHref(c.phone)} className="link" data-umami-event="appel-telephone">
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
          </div>
          <div className="panel" data-reveal style={{ "--d": 120 } as React.CSSProperties}>
            <h2 className="title-md" style={{ marginBottom: 22 }}>
              Demande d&apos;estimation
            </h2>
            <EstimationForm formToken={createFormToken()} turnstileSiteKey={turnstileSiteKey()} />
          </div>
        </div>
      </section>
    </>
  );
}
