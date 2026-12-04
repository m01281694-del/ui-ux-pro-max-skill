"use server";

import { getClientIp } from "@/lib/auth/session";
import { submitContact } from "@/lib/contact";
import { getDb } from "@/lib/db";
import { verifyTurnstile } from "@/lib/integrations/turnstile";
import { siteUrl } from "@/lib/site";

export interface ContactState {
  status: "idle" | "success" | "error";
  message: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
  /** Incrémenté à chaque envoi : force le remontage du formulaire avec les valeurs conservées. */
  attempt: number;
}

const FIELDS = ["name", "email", "phone", "message", "topic", "vehicle_id", "privacy_consent", "website", "form_token"] as const;

export async function sendContact(prev: ContactState, formData: FormData): Promise<ContactState> {
  const raw: Record<string, string | undefined> = {};
  for (const f of FIELDS) {
    const v = formData.get(f);
    raw[f] = typeof v === "string" ? v : undefined;
  }
  const keep = { name: raw.name ?? "", email: raw.email ?? "", phone: raw.phone ?? "", message: raw.message ?? "", topic: raw.topic ?? "general" };
  try {
    const ip = await getClientIp();
    const captcha = formData.get("cf-turnstile-response");
    const check = await verifyTurnstile(typeof captcha === "string" ? captcha : undefined, ip);
    if (check !== "ok") {
      return {
        status: "error",
        message:
          check === "invalid"
            ? "La vérification anti-robot n'a pas abouti. Merci de patienter quelques secondes puis de renvoyer votre demande."
            : "La vérification anti-robot est momentanément indisponible. Merci de réessayer dans quelques instants.",
        values: keep,
        attempt: prev.attempt + 1,
      };
    }
    const db = await getDb();
    const res = await submitContact(db, raw, { ip, siteUrl: siteUrl() });
    if (!res.ok) {
      return { status: "error", message: res.message, fieldErrors: res.fieldErrors, values: keep, attempt: prev.attempt + 1 };
    }
    return {
      status: "success",
      message: "Merci, votre demande a bien été enregistrée. ZD AUTO reviendra vers vous dans les meilleurs délais.",
      attempt: prev.attempt + 1,
    };
  } catch {
    // Aucune confirmation n'est affichée si l'enregistrement n'a pas eu lieu.
    return {
      status: "error",
      message: "Votre demande n'a pas pu être envoyée suite à une erreur technique. Merci de réessayer plus tard.",
      values: keep,
      attempt: prev.attempt + 1,
    };
  }
}
