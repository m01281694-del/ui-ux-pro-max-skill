"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { attemptLogin } from "@/lib/auth/login";
import { passwordProblems, verifyPassword } from "@/lib/auth/password";
import { clearSessionCookie, getClientIp, getSessionToken, requireAdmin, setSessionCookie } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { deleteRequest, setRequestStatus, REQUEST_STATUSES, type RequestStatus } from "@/lib/repo/requests";
import { deleteSession, deleteUserSessions, findUserByEmail, setUserPassword } from "@/lib/repo/users";
import {
  clearSpinFrames,
  createVehicle,
  deleteImage,
  deleteVehicle,
  getVehicleById,
  moveImage,
  setPrimaryImage,
  setVehiclePublished,
  setVehicleStatus,
  updateImageAlt,
  updateVehicle,
} from "@/lib/repo/vehicles";
import { getSettings, saveSettings, settingsSchema } from "@/lib/settings";
import { allVariantKeys, getStorage } from "@/lib/storage";
import { issuesToFieldErrors, vehicleFormToObject, vehicleInputSchema } from "@/lib/validation/schemas";

export interface FormState {
  status: "idle" | "success" | "error";
  message: string;
  fieldErrors?: Record<string, string>;
  attempt: number;
}

const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

function revalidatePublic(slug?: string) {
  revalidatePath("/", "layout");
  if (slug) revalidatePath(`/vehicules/${slug}`);
}

/* --------------------------------------------------------------- session */

export async function loginAction(prev: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "");
  const password = String(fd.get("password") ?? "");
  const attempt = prev.attempt + 1;
  if (!email || !password || password.length > 256) return { status: "error", message: "Identifiants incorrects.", attempt };
  const db = await getDb();
  const res = await attemptLogin(db, { email, password, ip: await getClientIp() });
  if (!res.ok) {
    if (res.reason === "rate") {
      return { status: "error", message: `Trop de tentatives. Réessayez dans ${Math.ceil(res.retryAfterSec / 60)} minute(s).`, attempt };
    }
    return { status: "error", message: "Identifiants incorrects.", attempt };
  }
  await setSessionCookie(res.token, res.expiresAt);
  redirect("/admin");
}

export async function logoutAction() {
  const token = await getSessionToken();
  if (token) await deleteSession(await getDb(), token).catch(() => {});
  await clearSessionCookie();
  redirect("/admin/connexion");
}

export async function changePasswordAction(prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const attempt = prev.attempt + 1;
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  const confirm = String(fd.get("confirm") ?? "");
  const db = await getDb();
  const full = await findUserByEmail(db, user.email);
  if (!full || !(await verifyPassword(current, full.password_hash))) {
    return { status: "error", message: "Mot de passe actuel incorrect.", fieldErrors: { current: "Mot de passe actuel incorrect" }, attempt };
  }
  const problems = passwordProblems(next);
  if (problems.length) {
    const message = `Le nouveau mot de passe doit contenir ${problems.join(" et ")}.`;
    return { status: "error", message, fieldErrors: { next: message }, attempt };
  }
  if (next !== confirm) return { status: "error", message: "Les deux mots de passe ne correspondent pas.", fieldErrors: { confirm: "Ne correspond pas" }, attempt };
  await setUserPassword(db, user.id, next);
  // Les autres sessions sont fermées par sécurité ; la session courante reste ouverte.
  await deleteUserSessions(db, user.id, (await getSessionToken()) ?? undefined);
  return { status: "success", message: "Mot de passe modifié. Les autres sessions ont été déconnectées.", attempt };
}

export async function revokeOtherSessionsAction() {
  const user = await requireAdmin();
  await deleteUserSessions(await getDb(), user.id, (await getSessionToken()) ?? undefined);
  redirect("/admin/compte?ok=sessions");
}

/* -------------------------------------------------------------- véhicules */

export async function saveVehicleAction(prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const attempt = prev.attempt + 1;
  const id = fd.get("id");
  const parsed = vehicleInputSchema.safeParse(vehicleFormToObject(fd));
  if (!parsed.success) {
    return { status: "error", message: "Certains champs sont à corriger.", fieldErrors: issuesToFieldErrors(parsed.error.issues), attempt };
  }
  const db = await getDb();
  const settings = await getSettings(db);
  if (parsed.data.status === "reserved" && !settings.features.reservedStatus) parsed.data.status = "available";
  let createdId: string;
  try {
    if (isId(id)) {
      const v = await updateVehicle(db, id, parsed.data);
      if (!v) return { status: "error", message: "Véhicule introuvable (supprimé entre-temps ?).", attempt };
      revalidatePublic(v.slug);
      return { status: "success", message: "Modifications enregistrées.", attempt };
    }
    createdId = (await createVehicle(db, parsed.data)).id;
  } catch (e) {
    console.error("[admin] enregistrement véhicule", e instanceof Error ? e.message : e);
    return { status: "error", message: "L'enregistrement a échoué. Aucune modification n'a été appliquée.", attempt };
  }
  revalidatePublic();
  redirect(`/admin/vehicules/${createdId}?cree=1`);
}

export async function togglePublishedAction(fd: FormData) {
  await requireAdmin();
  const id = fd.get("id");
  if (!isId(id)) return;
  const db = await getDb();
  await setVehiclePublished(db, id, fd.get("published") === "true");
  const v = await getVehicleById(db, id);
  revalidatePublic(v?.slug);
  revalidatePath("/admin", "layout");
}

export async function setStatusAction(fd: FormData) {
  await requireAdmin();
  const id = fd.get("id");
  const status = String(fd.get("status"));
  if (!isId(id) || !["available", "reserved", "sold"].includes(status)) return;
  const db = await getDb();
  await setVehicleStatus(db, id, status as "available" | "reserved" | "sold");
  const v = await getVehicleById(db, id);
  revalidatePublic(v?.slug);
  revalidatePath("/admin", "layout");
}

export async function deleteVehicleAction(fd: FormData) {
  await requireAdmin();
  const id = fd.get("id");
  if (!isId(id)) return;
  const db = await getDb();
  const v = await getVehicleById(db, id);
  const { deleted, storageKeys } = await deleteVehicle(db, id);
  if (deleted) {
    // Nettoyage des fichiers : un échec ici laisse des fichiers orphelins, purgés par `npm run data:purge`.
    await getStorage()
      .remove(storageKeys.flatMap(allVariantKeys))
      .catch((e) => console.error("[admin] nettoyage photos", e instanceof Error ? e.message : e));
  }
  revalidatePublic(v?.slug);
  redirect("/admin/vehicules?supprime=1");
}

/* ----------------------------------------------------------------- photos */

async function photoContext(fd: FormData) {
  await requireAdmin();
  const vehicleId = fd.get("vehicleId");
  const imageId = fd.get("imageId");
  if (!isId(vehicleId) || !isId(imageId)) return null;
  return { db: await getDb(), vehicleId, imageId };
}

async function afterPhotoChange(vehicleId: string) {
  const v = await getVehicleById(await getDb(), vehicleId);
  revalidatePublic(v?.slug);
  revalidatePath(`/admin/vehicules/${vehicleId}`);
}

export async function setPrimaryPhotoAction(fd: FormData) {
  const ctx = await photoContext(fd);
  if (!ctx) return;
  await setPrimaryImage(ctx.db, ctx.vehicleId, ctx.imageId);
  await afterPhotoChange(ctx.vehicleId);
}

export async function movePhotoAction(fd: FormData) {
  const ctx = await photoContext(fd);
  if (!ctx) return;
  await moveImage(ctx.db, ctx.vehicleId, ctx.imageId, fd.get("dir") === "-1" ? -1 : 1);
  await afterPhotoChange(ctx.vehicleId);
}

export async function photoAltAction(fd: FormData) {
  const ctx = await photoContext(fd);
  if (!ctx) return;
  const alt = String(fd.get("alt") ?? "").trim().slice(0, 200);
  await updateImageAlt(ctx.db, ctx.vehicleId, ctx.imageId, alt || null);
  await afterPhotoChange(ctx.vehicleId);
}

export async function deletePhotoAction(fd: FormData) {
  const ctx = await photoContext(fd);
  if (!ctx) return;
  const key = await deleteImage(ctx.db, ctx.vehicleId, ctx.imageId);
  if (key) await getStorage().remove(allVariantKeys(key)).catch(() => {});
  await afterPhotoChange(ctx.vehicleId);
}

/** Supprime toute la séquence 360° (base + fichiers). La vue 360° disparaît alors de la fiche publique. */
export async function clearSpinAction(fd: FormData) {
  await requireAdmin();
  const vehicleId = fd.get("vehicleId");
  if (!isId(vehicleId)) return;
  const keys = await clearSpinFrames(await getDb(), vehicleId);
  if (keys.length) await getStorage().remove(keys.flatMap(allVariantKeys)).catch(() => {});
  await afterPhotoChange(vehicleId);
}

/* --------------------------------------------------------------- demandes */

export async function requestStatusAction(fd: FormData) {
  await requireAdmin();
  const id = fd.get("id");
  const status = String(fd.get("status"));
  if (!isId(id) || !(status in REQUEST_STATUSES)) return;
  await setRequestStatus(await getDb(), id, status as RequestStatus);
  revalidatePath("/admin", "layout");
}

export async function deleteRequestAction(fd: FormData) {
  await requireAdmin();
  const id = fd.get("id");
  if (!isId(id)) return;
  await deleteRequest(await getDb(), id);
  revalidatePath("/admin", "layout");
  redirect("/admin/demandes?supprime=1");
}

/* ------------------------------------------------------------- paramètres */

export async function saveSettingsAction(prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const attempt = prev.attempt + 1;
  const g = (k: string) => String(fd.get(k) ?? "");
  const raw = {
    contact: {
      phone: g("contact.phone"),
      email: g("contact.email"),
      whatsapp: g("contact.whatsapp"),
      street: g("contact.street"),
      postalCode: g("contact.postalCode"),
      city: g("contact.city"),
      mapsUrl: g("contact.mapsUrl"),
      hours: g("contact.hours"),
    },
    social: { instagram: g("social.instagram"), facebook: g("social.facebook"), tiktok: g("social.tiktok"), youtube: g("social.youtube"), leboncoin: g("social.leboncoin") },
    legal: {
      companyName: g("legal.companyName"),
      legalForm: g("legal.legalForm"),
      capital: g("legal.capital"),
      siren: g("legal.siren"),
      rcs: g("legal.rcs"),
      vatNumber: g("legal.vatNumber"),
      headOffice: g("legal.headOffice"),
      publicationDirector: g("legal.publicationDirector"),
      hostName: g("legal.hostName"),
      hostAddress: g("legal.hostAddress"),
      hostContact: g("legal.hostContact"),
      mediator: g("legal.mediator"),
    },
    notifications: { email: g("notifications.email") },
    privacy: { retentionMonths: g("privacy.retentionMonths") || "12", privacyContact: g("privacy.privacyContact") },
    features: { reservedStatus: fd.get("features.reservedStatus") === "on", acceptSellOffers: fd.get("features.acceptSellOffers") === "on" },
    seo: { indexing: fd.get("seo.indexing") === "on" },
  };
  const parsed = settingsSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[i.path.join(".")] ??= i.message;
    return { status: "error", message: "Certains champs sont à corriger.", fieldErrors, attempt };
  }
  try {
    await saveSettings(await getDb(), parsed.data);
  } catch {
    return { status: "error", message: "L'enregistrement a échoué.", attempt };
  }
  revalidatePath("/", "layout");
  return { status: "success", message: "Paramètres enregistrés.", attempt };
}
