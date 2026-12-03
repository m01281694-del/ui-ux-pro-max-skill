import Link from "next/link";
import { Facebook, Globe, Instagram, Mail, Phone, Pin, Tiktok, Whatsapp, Youtube } from "../icons";
import { LogoMark } from "./Logo";
import { telHref } from "@/lib/format";
import { formatAddress, hasAddress, socialLinks, type SiteSettings } from "@/lib/settings";
import { BRAND } from "@/lib/site";

const SOCIAL_ICONS = { instagram: Instagram, facebook: Facebook, tiktok: Tiktok, youtube: Youtube, leboncoin: Globe } as const;

export function Footer({ settings }: { settings: SiteSettings }) {
  const c = settings.contact;
  const socials = socialLinks(settings);
  const year = new Date().getFullYear();
  const whatsapp = c.whatsapp.replace(/[^\d]/g, "");
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__grid">
          <div className="stack" style={{ "--gap": "20px" } as React.CSSProperties}>
            <div className="logo">
              <LogoMark />
              <span className="logo__word">
                <span>DZ</span>
                <span>AUTO</span>
              </span>
            </div>
            <p className="muted" style={{ maxWidth: "36ch" }}>
              {BRAND.activity}. {BRAND.area}.
            </p>
            <p className="eyebrow eyebrow--plain">{BRAND.tagline}</p>
          </div>
          <div>
            <h2 className="footer__title">Navigation</h2>
            <ul className="footer__links">
              <li>
                <Link href="/vehicules">Véhicules disponibles</Link>
              </li>
              <li>
                <Link href="/a-propos">Présentation de DZ AUTO</Link>
              </li>
              <li>
                <Link href="/#demarche">Achat et revente</Link>
              </li>
              <li>
                <Link href="/contact">Contact</Link>
              </li>
            </ul>
          </div>
          <div>
            <h2 className="footer__title">Contact</h2>
            <ul className="footer__links contact-list">
              {c.phone ? (
                <li>
                  <a href={telHref(c.phone)}>
                    <Phone /> {c.phone}
                  </a>
                </li>
              ) : null}
              {whatsapp ? (
                <li>
                  <a href={`https://wa.me/${whatsapp}`} rel="noopener noreferrer" target="_blank">
                    <Whatsapp /> WhatsApp
                  </a>
                </li>
              ) : null}
              {c.email ? (
                <li>
                  <a href={`mailto:${c.email}`}>
                    <Mail /> {c.email}
                  </a>
                </li>
              ) : null}
              {hasAddress(settings) ? (
                <li>
                  <span>
                    <Pin /> {formatAddress(settings)}
                  </span>
                </li>
              ) : (
                <li>
                  <span>
                    <Pin /> {BRAND.area}
                  </span>
                </li>
              )}
              <li>
                <Link href="/contact">Formulaire de contact</Link>
              </li>
            </ul>
          </div>
          <div>
            <h2 className="footer__title">{socials.length ? "Suivre DZ AUTO" : "Informations"}</h2>
            <ul className="footer__links contact-list">
              {socials.map((s) => {
                const Icon = SOCIAL_ICONS[s.key as keyof typeof SOCIAL_ICONS] ?? Globe;
                return (
                  <li key={s.key}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer">
                      <Icon /> {s.label}
                    </a>
                  </li>
                );
              })}
              <li>
                <Link href="/mentions-legales">Mentions légales</Link>
              </li>
              <li>
                <Link href="/politique-de-confidentialite">Confidentialité</Link>
              </li>
              <li>
                <Link href="/conditions-generales-utilisation">Conditions d&apos;utilisation</Link>
              </li>
            </ul>
          </div>
        </div>
        <p className="footer__wordmark" aria-hidden="true">
          <span>DZ AUTO</span>
        </p>
        <div className="footer__bottom">
          <p>
            © {year} {settings.legal.companyName || BRAND.name}. Tous droits réservés.
          </p>
          <ul>
            <li>
              <Link href="/mentions-legales">Mentions légales</Link>
            </li>
            <li>
              <Link href="/politique-de-confidentialite">Politique de confidentialité</Link>
            </li>
            <li>
              <Link href="/conditions-generales-utilisation">CGU</Link>
            </li>
            <li>
              <Link href="/politique-de-confidentialite#cookies">Cookies</Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
