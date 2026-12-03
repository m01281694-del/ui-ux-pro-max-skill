import { z } from "zod";
import type { Db } from "./db/client";

/**
 * Paramètres administrables. TOUT est vide par défaut : aucune information commerciale
 * n'est inventée. Le site n'affiche un champ que lorsqu'il est renseigné dans /admin/parametres.
 */
const s = (max = 200) => z.string().trim().max(max).default("");
const url = z
  .string()
  .trim()
  .max(300)
  .default("")
  .refine((v) => v === "" || /^https:\/\/[^\s]+$/i.test(v), "Adresse web en https:// attendue");

export const settingsSchema = z.object({
  contact: z
    .object({
      phone: s(30),
      email: z
        .string()
        .trim()
        .max(200)
        .default("")
        .refine((v) => v === "" || z.email().safeParse(v).success, "Adresse e-mail invalide"),
      whatsapp: s(30),
      street: s(200),
      postalCode: s(10),
      city: s(80),
      mapsUrl: url,
      hours: s(600),
    })
    .prefault({}),
  social: z
    .object({
      instagram: url,
      facebook: url,
      tiktok: url,
      youtube: url,
      leboncoin: url,
    })
    .prefault({}),
  legal: z
    .object({
      companyName: s(160),
      legalForm: s(80),
      capital: s(40),
      siren: s(20),
      rcs: s(120),
      vatNumber: s(30),
      headOffice: s(240),
      publicationDirector: s(120),
      hostName: s(120),
      hostAddress: s(240),
      hostContact: s(160),
      mediator: s(400),
    })
    .prefault({}),
  notifications: z
    .object({
      email: z
        .string()
        .trim()
        .max(200)
        .default("")
        .refine((v) => v === "" || z.email().safeParse(v).success, "Adresse e-mail invalide"),
    })
    .prefault({}),
  privacy: z
    .object({
      retentionMonths: z.coerce.number().int().min(1).max(60).default(12),
      privacyContact: s(200),
    })
    .prefault({}),
  features: z
    .object({
      reservedStatus: z.boolean().default(true),
      acceptSellOffers: z.boolean().default(false),
    })
    .prefault({}),
  seo: z
    .object({
      indexing: z.boolean().default(false),
    })
    .prefault({}),
});

export type SiteSettings = z.output<typeof settingsSchema>;

export const DEFAULT_SETTINGS: SiteSettings = settingsSchema.parse({});

export async function getSettings(db: Db): Promise<SiteSettings> {
  const { rows } = await db.query<{ value: unknown }>("SELECT value FROM settings WHERE key = 'site'");
  if (!rows[0]) return DEFAULT_SETTINGS;
  const parsed = settingsSchema.safeParse(rows[0].value);
  return parsed.success ? parsed.data : DEFAULT_SETTINGS;
}

export async function saveSettings(db: Db, value: SiteSettings) {
  const valid = settingsSchema.parse(value);
  await db.query(
    `INSERT INTO settings(key, value, updated_at) VALUES ('site', $1::jsonb, now())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
    [JSON.stringify(valid)],
  );
  return valid;
}

export function hasAddress(st: SiteSettings) {
  return Boolean(st.contact.street && st.contact.postalCode && st.contact.city);
}

export function formatAddress(st: SiteSettings) {
  const c = st.contact;
  return [c.street, [c.postalCode, c.city].filter(Boolean).join(" ")].filter(Boolean).join(", ");
}

export function socialLinks(st: SiteSettings) {
  const labels: Record<keyof SiteSettings["social"], string> = {
    instagram: "Instagram",
    facebook: "Facebook",
    tiktok: "TikTok",
    youtube: "YouTube",
    leboncoin: "Leboncoin",
  };
  return (Object.keys(labels) as (keyof SiteSettings["social"])[])
    .filter((k) => st.social[k])
    .map((k) => ({ key: k, label: labels[k], url: st.social[k] }));
}

/** Liste des informations légales obligatoires encore manquantes (affichées comme « à compléter »). */
export function missingLegalFields(st: SiteSettings): string[] {
  const L = st.legal;
  const missing: string[] = [];
  if (!L.companyName) missing.push("Dénomination sociale");
  if (!L.legalForm) missing.push("Forme juridique");
  if (!L.siren) missing.push("SIREN / SIRET");
  if (!L.headOffice) missing.push("Adresse du siège");
  if (!L.publicationDirector) missing.push("Directeur de la publication");
  if (!L.hostName || !L.hostAddress) missing.push("Hébergeur (nom et adresse)");
  if (!st.contact.email && !st.contact.phone) missing.push("Moyen de contact (e-mail ou téléphone)");
  if (!L.mediator) missing.push("Médiateur de la consommation");
  return missing;
}
