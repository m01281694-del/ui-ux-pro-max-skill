import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { ImageError, processVehicleImage } from "@/lib/images";
import { addImage, countImages, getVehicleById } from "@/lib/repo/vehicles";
import { allVariantKeys, getStorage, variantKey } from "@/lib/storage";
import { MAX_IMAGES_PER_VEHICLE, MAX_UPLOAD_BYTES } from "@/lib/vehicles/constants";

export const runtime = "nodejs";

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

/**
 * Envoi d'une photo de véhicule (une par requête).
 * Protections : session administrateur vérifiée en base, même origine + en-tête personnalisé (CSRF),
 * taille bornée, format vérifié par décodage réel, nombre de photos limité, nettoyage en cas d'échec.
 */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return fail(401, "Session expirée. Reconnectez-vous.");

  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host || req.headers.get("x-dz-upload") !== "1") {
    return fail(403, "Requête refusée.");
  }
  const length = Number(req.headers.get("content-length") ?? 0);
  if (length > MAX_UPLOAD_BYTES + 512 * 1024) return fail(413, "Fichier trop lourd (15 Mo maximum).");

  const vehicleId = new URL(req.url).searchParams.get("vehicle") ?? "";
  const db = await getDb();
  const vehicle = await getVehicleById(db, vehicleId);
  if (!vehicle) return fail(404, "Véhicule introuvable.");
  if ((await countImages(db, vehicle.id)) >= MAX_IMAGES_PER_VEHICLE) return fail(400, `Limite de ${MAX_IMAGES_PER_VEHICLE} photos atteinte.`);

  let file: FormDataEntryValue | null;
  try {
    file = (await req.formData()).get("file");
  } catch {
    return fail(400, "Envoi illisible.");
  }
  if (!(file instanceof File)) return fail(400, "Aucun fichier reçu.");
  if (file.size > MAX_UPLOAD_BYTES) return fail(413, "Fichier trop lourd (15 Mo maximum).");

  let processed;
  try {
    processed = await processVehicleImage(Buffer.from(await file.arrayBuffer()));
  } catch (e) {
    return fail(400, e instanceof ImageError ? e.message : "Image impossible à traiter.");
  }

  const storage = getStorage();
  const base = `vehicles/${vehicle.id}/${crypto.randomUUID()}`;
  try {
    const [lg, md, sm] = await Promise.all([
      storage.put(variantKey(base, "lg"), processed.variants.lg.data, "image/webp"),
      storage.put(variantKey(base, "md"), processed.variants.md.data, "image/webp"),
      storage.put(variantKey(base, "sm"), processed.variants.sm.data, "image/webp"),
    ]);
    const image = await addImage(db, {
      vehicle_id: vehicle.id,
      storage_key: base,
      image_url: lg,
      url_md: md,
      url_sm: sm,
      width: processed.variants.lg.width,
      height: processed.variants.lg.height,
      blur: processed.blur,
      alt: null,
    });
    return NextResponse.json({ image });
  } catch (e) {
    await storage.remove(allVariantKeys(base)).catch(() => {});
    console.error("[upload] échec d'enregistrement", e instanceof Error ? e.message : e);
    return fail(500, "L'enregistrement de la photo a échoué. Réessayez.");
  }
}
