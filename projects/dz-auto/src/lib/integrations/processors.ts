import "server-only";
import { isMailConfigured, mailConfig } from "@/lib/mail/notify";
import type { SiteSettings } from "@/lib/settings";
import { umamiConfig } from "./analytics";
import { turnstileSiteKey } from "./turnstile";

export interface Processor {
  name: string;
  role: string;
  data: string;
  outsideEu: boolean;
}

/**
 * Prestataires techniques réellement utilisés, déduits de la configuration du serveur
 * (jamais supposés) : la politique de confidentialité reflète toujours le fonctionnement réel.
 */
export function activeProcessors(st: SiteSettings): Processor[] {
  const out: Processor[] = [];
  if (process.env.VERCEL) {
    out.push({ name: "Vercel Inc.", role: "hébergement du site", data: "données techniques de connexion (adresse IP, navigateur, pages demandées)", outsideEu: true });
  } else if (st.legal.hostName) {
    out.push({ name: st.legal.hostName, role: "hébergement du site", data: "données techniques de connexion", outsideEu: false });
  }
  const db = process.env.DATABASE_URL ?? "";
  if (/supabase\.(co|com)/i.test(db)) {
    out.push({ name: "Supabase Inc.", role: "base de données", data: "demandes de contact enregistrées", outsideEu: true });
  }
  if (isMailConfigured(mailConfig(st.notifications.email))) {
    out.push({ name: "Resend (Plus Five Five Inc.)", role: "envoi de l'e-mail de notification à ZD AUTO", data: "contenu de votre demande", outsideEu: true });
  }
  if (turnstileSiteKey()) {
    out.push({ name: "Cloudflare Inc. (Turnstile)", role: "protection anti-robot du formulaire", data: "données techniques du navigateur, adresse IP", outsideEu: true });
  }
  const umami = umamiConfig();
  if (umami) {
    const cloud = umami.origins.includes("https://cloud.umami.is");
    out.push({
      name: cloud ? "Umami Software Inc. (Umami Cloud)" : "Umami (instance auto-hébergée)",
      role: "mesure d'audience anonyme, sans cookie",
      data: "pages vues, référent, type d'appareil, pays (aucune donnée permettant de vous identifier)",
      outsideEu: cloud,
    });
  }
  return out;
}
