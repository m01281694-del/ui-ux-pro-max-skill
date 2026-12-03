import { z } from "zod";
import { FUEL_KEYS, SORT_KEYS, STATUS_KEYS, TRANSMISSION_KEYS } from "../vehicles/constants";

/** Chaîne optionnelle : "" et espaces → null. */
const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères maximum`)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null);

/** Entier optionnel saisi dans un champ texte (« 12 500 », « 12500 € »…). */
const optInt = (min: number, max: number, label: string) =>
  z
    .union([z.string(), z.number()])
    .optional()
    .nullable()
    .transform((v, ctx) => {
      if (v === undefined || v === null) return null;
      const s = String(v).replace(/[\s  €]/g, "").replace(/km$/i, "");
      if (s === "") return null;
      if (!/^\d+$/.test(s)) {
        ctx.addIssue({ code: "custom", message: `${label} : nombre entier attendu` });
        return z.NEVER;
      }
      const n = Number(s);
      if (n < min || n > max) {
        ctx.addIssue({ code: "custom", message: `${label} : entre ${min} et ${max}` });
        return z.NEVER;
      }
      return n;
    });

const checkbox = z
  .union([z.literal("on"), z.literal("true"), z.literal("1"), z.literal(""), z.boolean()])
  .optional()
  .transform((v) => v === true || v === "on" || v === "true" || v === "1");

const currentYear = new Date().getFullYear();

export const specificationSchema = z.object({
  label: z.string().trim().min(1).max(60),
  value: z.string().trim().min(1).max(200),
});

export const vehicleInputSchema = z.object({
  brand: z.string().trim().min(1, "La marque est obligatoire").max(60),
  model: z.string().trim().min(1, "Le modèle est obligatoire").max(80),
  version: optText(120),
  year: optInt(1900, currentYear + 1, "Année"),
  price: optInt(0, 10_000_000, "Prix"),
  mileage: optInt(0, 2_000_000, "Kilométrage"),
  fuel: z
    .enum(FUEL_KEYS as [string, ...string[]])
    .or(z.literal(""))
    .optional()
    .transform((v) => (v ? v : null)),
  transmission: z
    .enum(TRANSMISSION_KEYS as [string, ...string[]])
    .or(z.literal(""))
    .optional()
    .transform((v) => (v ? v : null)),
  power_hp: optInt(1, 2000, "Puissance"),
  engine: optText(120),
  body_type: optText(60),
  color: optText(60),
  doors: optInt(1, 9, "Portes"),
  seats: optInt(1, 99, "Places"),
  description: optText(8000),
  specifications: z.array(specificationSchema).max(40, "40 caractéristiques maximum").default([]),
  status: z.enum(STATUS_KEYS as [string, ...string[]]).default("available"),
  published: checkbox,
  featured: checkbox,
});
export type VehicleInput = z.output<typeof vehicleInputSchema>;

/** Lit un FormData d'édition de véhicule (caractéristiques en lignes « Libellé : valeur »). */
export function vehicleFormToObject(form: FormData) {
  const obj: Record<string, unknown> = {};
  for (const key of ["brand", "model", "version", "year", "price", "mileage", "fuel", "transmission", "power_hp", "engine", "body_type", "color", "doors", "seats", "description", "status", "published", "featured"]) {
    const v = form.get(key);
    if (typeof v === "string") obj[key] = v;
  }
  obj.specifications = parseSpecifications(String(form.get("specifications") ?? ""));
  return obj;
}

export function parseSpecifications(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const idx = line.search(/[:：]/);
      if (idx === -1) return { label: line.slice(0, 60), value: "Oui" };
      return { label: line.slice(0, idx).trim().slice(0, 60), value: line.slice(idx + 1).trim().slice(0, 200) };
    })
    .filter((s) => s.label && s.value);
}

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Indiquez votre nom").max(120, "120 caractères maximum"),
  email: z.string().trim().toLowerCase().max(200).pipe(z.email("Adresse e-mail invalide")),
  phone: z
    .string()
    .trim()
    .max(30)
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^[+()\d\s.-]{6,30}$/.test(v), "Numéro de téléphone invalide"),
  message: z.string().trim().min(10, "Votre message doit contenir au moins 10 caractères").max(5000, "5000 caractères maximum"),
  topic: z.enum(["general", "vehicle", "sell"]).default("general"),
  vehicle_id: z
    .string()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^[0-9a-f-]{36}$/i.test(v), "Véhicule invalide"),
  privacy_consent: z.literal("on", { message: "Votre accord est nécessaire pour traiter la demande" }),
});
export type ContactInput = z.output<typeof contactSchema>;

const csvEnum = <T extends string>(allowed: readonly T[]) =>
  z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => {
      const list = (Array.isArray(v) ? v : v ? v.split(",") : []).map((s) => s.trim()).filter(Boolean);
      return list.filter((s): s is T => (allowed as readonly string[]).includes(s));
    });

const filterInt = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((v) => {
    const s = (Array.isArray(v) ? v[0] : v)?.replace(/[\s €]/g, "");
    if (!s || !/^\d{1,9}$/.test(s)) return undefined;
    return Number(s);
  });

const filterText = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((v) => {
    const s = (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 80);
    return s ? s : undefined;
  });

/** Filtres du catalogue lus depuis l'URL. Valeurs invalides ignorées (jamais d'erreur 500). */
export const catalogueFiltersSchema = z.object({
  q: filterText,
  brand: filterText,
  model: filterText,
  priceMin: filterInt,
  priceMax: filterInt,
  kmMax: filterInt,
  yearMin: filterInt,
  yearMax: filterInt,
  fuel: csvEnum(FUEL_KEYS),
  transmission: csvEnum(TRANSMISSION_KEYS),
  availability: csvEnum(STATUS_KEYS),
  sort: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => {
      const s = Array.isArray(v) ? v[0] : v;
      return (SORT_KEYS as string[]).includes(s ?? "") ? (s as (typeof SORT_KEYS)[number]) : "recent";
    }),
  page: filterInt.transform((n) => (n && n > 0 && n < 10000 ? n : 1)),
});
export type CatalogueFilters = z.output<typeof catalogueFiltersSchema>;

export function parseCatalogueFilters(sp: Record<string, string | string[] | undefined>): CatalogueFilters {
  const res = catalogueFiltersSchema.safeParse(sp);
  return res.success ? res.data : catalogueFiltersSchema.parse({});
}

export function issuesToFieldErrors(issues: z.core.$ZodIssue[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "_form");
    out[key] ??= issue.message;
  }
  return out;
}
