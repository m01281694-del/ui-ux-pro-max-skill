"use server";

import { getClientIp } from "@/lib/auth/session";
import { submitContact } from "@/lib/contact";
import { getDb } from "@/lib/db";
import { estimationLabel, estimationMessage, estimationSchema } from "@/lib/estimation";
import { verifyTurnstile } from "@/lib/integrations/turnstile";
import { siteUrl } from "@/lib/site";
import { contactSchema, issuesToFieldErrors } from "@/lib/validation/schemas";
import type { ContactState } from "./contact";

const FIELDS = ["brand", "model", "year", "mileage", "fuel", "condition", "details", "name", "email", "phone", "privacy_consent", "website", "form_token"] as const;

export async function sendEstimation(prev: ContactState, formData: FormData): Promise<ContactState> {
  const raw: Record<string, string | undefined> = {};
  for (const f of FIELDS) {
    const v = formData.get(f);
    raw[f] = typeof v === "string" ? v : undefined;
  }
  const keep: Record<string, string> = {};
  for (const f of FIELDS) if (f !== "form_token" && f !== "website" && f !== "privacy_consent") keep[f] = raw[f] ?? "";
  const fail = (message: string, fieldErrors?: Record<string, string>): ContactState => ({
    status: "error",
    message,
    fieldErrors,
    values: keep,
    attempt: prev.attempt + 1,
  });

  try {
    // Champs du véhicule (les coordonnées sont vérifiées en même temps pour tout signaler d'un coup).
    const vehicle = estimationSchema.safeParse(raw);
    if (!vehicle.success) {
      const person = contactSchema.safeParse({ ...raw, message: "estimation", topic: "sell" });
      return fail("Certains champs sont à corriger.", {
        ...(person.success ? {} : issuesToFieldErrors(person.error.issues)),
        ...issuesToFieldErrors(vehicle.error.issues),
      });
    }

    const ip = await getClientIp();
    const captcha = formData.get("cf-turnstile-response");
    const check = await verifyTurnstile(typeof captcha === "string" ? captcha : undefined, ip);
    if (check !== "ok") {
      return fail(
        check === "invalid"
          ? "La vérification anti-robot n'a pas abouti. Merci de patienter quelques secondes puis de renvoyer votre demande."
          : "La vérification anti-robot est momentanément indisponible. Merci de réessayer dans quelques instants.",
      );
    }

    const db = await getDb();
    const res = await submitContact(
      db,
      { ...raw, message: estimationMessage(vehicle.data), topic: "sell", vehicle_id: undefined },
      { ip, siteUrl: siteUrl() },
      { estimation: { label: estimationLabel(vehicle.data) } },
    );
    if (!res.ok) return fail(res.message, res.fieldErrors);
    return {
      status: "success",
      message: "Merci, votre demande d'estimation a bien été enregistrée. ZD AUTO vous recontacte dans les meilleurs délais.",
      attempt: prev.attempt + 1,
    };
  } catch {
    // Aucune confirmation n'est affichée si l'enregistrement n'a pas eu lieu.
    return fail("Votre demande n'a pas pu être envoyée suite à une erreur technique. Merci de réessayer plus tard.");
  }
}
