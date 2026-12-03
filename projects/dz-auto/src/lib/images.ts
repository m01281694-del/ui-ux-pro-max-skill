import sharp from "sharp";
import { MAX_UPLOAD_BYTES } from "./vehicles/constants";

export class ImageError extends Error {}

const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp", "avif", "heif"]);
const SIZES = { lg: 2000, md: 1280, sm: 640 } as const;

export interface ProcessedImage {
  variants: Record<keyof typeof SIZES, { data: Buffer; width: number; height: number }>;
  blur: string;
}

/**
 * Valide et optimise une photo :
 * - format réel vérifié par décodage (pas seulement l'extension ou le type MIME annoncé)
 * - taille et dimensions bornées (protection contre les « bombes » de décompression)
 * - orientation EXIF appliquée puis métadonnées supprimées (GPS, appareil…)
 * - 3 déclinaisons WebP + un aperçu flou pour le chargement progressif
 */
export async function processVehicleImage(input: Buffer): Promise<ProcessedImage> {
  if (input.length === 0) throw new ImageError("Fichier vide.");
  if (input.length > MAX_UPLOAD_BYTES) throw new ImageError(`Fichier trop lourd (maximum ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} Mo).`);

  let meta: Awaited<ReturnType<ReturnType<typeof sharp>["metadata"]>>;
  try {
    meta = await sharp(input, { limitInputPixels: 80_000_000 }).metadata();
  } catch {
    throw new ImageError("Ce fichier n'est pas une image lisible.");
  }
  if (!meta.format || !ALLOWED_FORMATS.has(meta.format)) {
    throw new ImageError("Format non accepté. Formats acceptés : JPEG, PNG, WebP, AVIF.");
  }
  if (!meta.width || !meta.height) throw new ImageError("Dimensions de l'image illisibles.");
  if (Math.min(meta.width, meta.height) < 320) throw new ImageError("Image trop petite (320 px minimum sur le plus petit côté).");

  const base = () => sharp(input, { limitInputPixels: 80_000_000 }).rotate();
  const variants = {} as ProcessedImage["variants"];
  for (const [name, width] of Object.entries(SIZES) as [keyof typeof SIZES, number][]) {
    const { data, info } = await base()
      .resize({ width, height: width, fit: "inside", withoutEnlargement: true })
      .webp({ quality: name === "sm" ? 74 : 80, effort: 4 })
      .toBuffer({ resolveWithObject: true });
    variants[name] = { data, width: info.width, height: info.height };
  }
  const tiny = await base().resize({ width: 24, height: 24, fit: "inside" }).webp({ quality: 40 }).toBuffer();
  return { variants, blur: `data:image/webp;base64,${tiny.toString("base64")}` };
}
