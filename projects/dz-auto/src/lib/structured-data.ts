import { hasAddress, socialLinks, type SiteSettings } from "./settings";
import { BRAND, absoluteUrl } from "./site";

/**
 * Données structurées de l'entreprise : nom, activité et zone sont confirmés.
 * Téléphone, e-mail, adresse et réseaux ne sont ajoutés que s'ils ont été saisis dans l'administration.
 */
export function organizationLd(st: SiteSettings): Record<string, unknown> {
  const ld: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "AutomotiveBusiness",
    "@id": absoluteUrl("/#entreprise"),
    name: st.legal.companyName || BRAND.name,
    alternateName: st.legal.companyName && st.legal.companyName !== BRAND.name ? BRAND.name : undefined,
    description: `${BRAND.activity}. ${BRAND.area}.`,
    url: absoluteUrl("/"),
    logo: absoluteUrl("/icon.svg"),
    areaServed: [{ "@type": "AdministrativeArea", name: "Bouches-du-Rhône" }, { "@type": "City", name: "Marseille" }],
  };
  if (st.contact.phone) ld.telephone = st.contact.phone;
  if (st.contact.email) ld.email = st.contact.email;
  if (hasAddress(st)) {
    ld.address = {
      "@type": "PostalAddress",
      streetAddress: st.contact.street,
      postalCode: st.contact.postalCode,
      addressLocality: st.contact.city,
      addressCountry: "FR",
    };
    ld.hasMap = st.contact.mapsUrl || undefined;
  }
  const same = socialLinks(st).map((s) => s.url);
  if (same.length) ld.sameAs = same;
  return JSON.parse(JSON.stringify(ld));
}
