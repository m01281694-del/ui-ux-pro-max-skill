import { FUELS, STATUSES, TRANSMISSIONS, type Fuel, type Transmission, type VehicleStatus } from "./vehicles/constants";

const priceFmt = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const intFmt = new Intl.NumberFormat("fr-FR");
const dateFmt = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });
const dateTimeFmt = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Paris" });

export const formatPrice = (n: number) => priceFmt.format(n).replace(/ | /g, " ");
export const formatKm = (n: number) => `${intFmt.format(n).replace(/ /g, " ")} km`;
export const formatInt = (n: number) => intFmt.format(n).replace(/ /g, " ");
export const formatDate = (d: Date | string) => dateFmt.format(new Date(d));
export const formatDateTime = (d: Date | string) => dateTimeFmt.format(new Date(d));

export const fuelLabel = (f: Fuel | null | undefined) => (f ? FUELS[f] : null);
export const transmissionLabel = (t: Transmission | null | undefined) => (t ? TRANSMISSIONS[t] : null);
export const statusLabel = (s: VehicleStatus) => STATUSES[s];

export function vehicleTitle(v: { brand: string; model: string; version?: string | null }) {
  return [v.brand, v.model, v.version].filter(Boolean).join(" ");
}

export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Lien tel: à partir d'un numéro saisi librement (« 06 12 34 56 78 » → « +33612345678 »). */
export function telHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return `tel:${digits}`;
  if (digits.startsWith("00")) return `tel:+${digits.slice(2)}`;
  if (digits.startsWith("0") && digits.length === 10) return `tel:+33${digits.slice(1)}`;
  return `tel:${digits}`;
}
