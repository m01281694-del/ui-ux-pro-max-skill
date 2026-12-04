import crypto from "node:crypto";
import type { Db } from "./db/client";
import { hmac } from "./secret";
import { consume } from "./rate-limit";
import { contactSchema, issuesToFieldErrors } from "./validation/schemas";
import { createRequest, markNotified } from "./repo/requests";
import { getSettings } from "./settings";
import { mailConfig, notifyNewRequest, type NotifyResult } from "./mail/notify";
import { vehicleTitle } from "./format";

export const CONTACT_LIMIT = { limit: 5, windowSec: 3600 };
const MIN_FILL_MS = 2500;
const MAX_AGE_MS = 24 * 3600 * 1000;

/** Jeton signé contenant l'heure d'affichage du formulaire (anti-robot : délai minimal + non falsifiable). */
export function createFormToken(now = Date.now()): string {
  const nonce = crypto.randomBytes(6).toString("base64url");
  const payload = `${now}.${nonce}`;
  return `${payload}.${hmac(`form:${payload}`)}`;
}

export function checkFormToken(token: string, now = Date.now()): "ok" | "invalid" | "too_fast" | "expired" {
  const parts = token.split(".");
  if (parts.length !== 3) return "invalid";
  const [ts, nonce, sig] = parts;
  const expected = hmac(`form:${ts}.${nonce}`);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return "invalid";
  const age = now - Number(ts);
  if (!Number.isFinite(age) || age < 0) return "invalid";
  if (age < MIN_FILL_MS) return "too_fast";
  if (age > MAX_AGE_MS) return "expired";
  return "ok";
}

export type ContactResult =
  | { ok: true; id: string; notification: NotifyResult }
  | { ok: false; message: string; fieldErrors?: Record<string, string> };

export async function submitContact(
  db: Db,
  raw: Record<string, string | undefined>,
  ctx: { ip: string; siteUrl: string; now?: number },
  /** Demande d'estimation : toujours classée « rachat », avec le véhicule décrit comme libellé. */
  opts: { estimation?: { label: string } } = {},
): Promise<ContactResult> {
  // 1. Champ piège invisible : un humain ne le remplit jamais.
  if (raw.website) return { ok: false, message: "Votre demande n'a pas pu être envoyée. Merci de réessayer." };

  // 2. Jeton signé : délai minimal de remplissage, formulaire non périmé.
  const tokenState = checkFormToken(raw.form_token ?? "", ctx.now);
  if (tokenState === "too_fast") return { ok: false, message: "Envoi trop rapide. Merci de patienter quelques secondes puis de réessayer." };
  if (tokenState !== "ok") return { ok: false, message: "Le formulaire a expiré. Rechargez la page puis réessayez." };

  // 3. Validation stricte des champs.
  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, message: "Certains champs sont à corriger.", fieldErrors: issuesToFieldErrors(parsed.error.issues) };
  }
  const input = parsed.data;
  const settings = await getSettings(db);
  if (input.topic === "sell" && !settings.features.acceptSellOffers && !opts.estimation) input.topic = "general";

  // 4. Véhicule associé : doit exister et être publié.
  let vehicleLabel: string | null = null;
  if (opts.estimation) {
    input.topic = "sell";
    input.vehicle_id = null;
    vehicleLabel = opts.estimation.label.slice(0, 200);
  } else if (input.vehicle_id) {
    const { rows } = await db.query<{ brand: string; model: string; version: string | null; year: number | null }>(
      "SELECT brand, model, version, year FROM vehicles WHERE id = $1 AND published = true",
      [input.vehicle_id],
    );
    if (!rows[0]) return { ok: false, message: "Ce véhicule n'est plus consultable. Utilisez le formulaire de contact général." };
    vehicleLabel = `${vehicleTitle(rows[0])}${rows[0].year ? ` (${rows[0].year})` : ""}`;
    input.topic = "vehicle";
  }

  // 5. Limitation par IP (empreinte HMAC, l'IP n'est jamais stockée).
  const rl = await consume(db, `contact:ip:${hmac(ctx.ip)}`, CONTACT_LIMIT.limit, CONTACT_LIMIT.windowSec);
  if (!rl.allowed) {
    return { ok: false, message: `Trop de demandes envoyées depuis votre connexion. Réessayez dans ${Math.ceil(rl.retryAfterSec / 60)} min.` };
  }

  // 6. Enregistrement. Une erreur ici = aucun message de succès.
  let saved;
  try {
    saved = await createRequest(db, { ...input, vehicle_label: vehicleLabel });
  } catch {
    return { ok: false, message: "Votre demande n'a pas pu être enregistrée suite à une erreur technique. Merci de réessayer plus tard." };
  }

  // 7. Notification e-mail (facultative) : un échec n'annule pas la demande enregistrée.
  const notification = await notifyNewRequest(saved, mailConfig(settings.notifications.email), `${ctx.siteUrl}/admin/demandes/${saved.id}`);
  if (notification === "sent") await markNotified(db, saved.id).catch(() => {});
  return { ok: true, id: saved.id, notification };
}
