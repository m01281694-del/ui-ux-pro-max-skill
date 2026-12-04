import { z } from "zod";
import { FUELS, FUEL_KEYS } from "./vehicles/constants";
import { VEHICLE_CONDITIONS, type VehicleCondition } from "./estimation-conditions";

export { VEHICLE_CONDITIONS };

const CONDITION_KEYS = Object.keys(VEHICLE_CONDITIONS) as [VehicleCondition, ...VehicleCondition[]];

const currentYear = new Date().getFullYear();

const optInt = (min: number, max: number, label: string) =>
  z
    .string()
    .optional()
    .transform((v, ctx) => {
      const s = (v ?? "").replace(/[\s  .]/g, "").replace(/km$/i, "");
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

/** Champs propres au véhicule. Les coordonnées et le consentement sont validés par contactSchema. */
export const estimationSchema = z.object({
  brand: z.string().trim().min(1, "Indiquez la marque").max(60, "60 caractères maximum"),
  model: z.string().trim().min(1, "Indiquez le modèle").max(80, "80 caractères maximum"),
  year: optInt(1900, currentYear + 1, "Année"),
  mileage: optInt(0, 2_000_000, "Kilométrage"),
  fuel: z
    .string()
    .optional()
    .transform((v) => (v && (FUEL_KEYS as string[]).includes(v) ? (v as keyof typeof FUELS) : null)),
  condition: z.enum(CONDITION_KEYS, { message: "Indiquez l'état du véhicule" }),
  details: z.string().trim().max(3000, "3000 caractères maximum").optional().transform((v) => v || ""),
});
export type EstimationInput = z.output<typeof estimationSchema>;

const fmtKm = (n: number) => `${new Intl.NumberFormat("fr-FR").format(n).replace(/ /g, " ")} km`;

/** Libellé court affiché dans l'administration (« Peugeot 206 (2004) »). */
export function estimationLabel(e: EstimationInput): string {
  return `Estimation : ${e.brand} ${e.model}${e.year ? ` (${e.year})` : ""}`;
}

/** Message enregistré avec la demande : toutes les informations saisies, lisibles telles quelles. */
export function estimationMessage(e: EstimationInput): string {
  const lines = [
    "Demande d'estimation de véhicule",
    `Véhicule : ${e.brand} ${e.model}`,
    `Année : ${e.year ?? "non précisée"}`,
    `Kilométrage : ${e.mileage !== null ? fmtKm(e.mileage) : "non précisé"}`,
    `Carburant : ${e.fuel ? FUELS[e.fuel] : "non précisé"}`,
    `État : ${VEHICLE_CONDITIONS[e.condition]}`,
  ];
  if (e.details) lines.push("", "Précisions :", e.details);
  return lines.join("\n");
}
