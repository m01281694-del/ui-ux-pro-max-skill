import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { ImageError, processVehicleImage } from "@/lib/images";
import { resolveLocalPath } from "@/lib/storage";
import { formatKm, formatPrice, slugify, telHref } from "@/lib/format";

async function jpeg(width: number, height: number, withExif = false) {
  let img = sharp({ create: { width, height, channels: 3, background: { r: 200, g: 80, b: 10 } } }).jpeg();
  if (withExif) img = img.withMetadata({ orientation: 6, exif: { IFD0: { Make: "TestCam" } } });
  return img.toBuffer();
}

describe("traitement des photos", () => {
  it("produit 3 déclinaisons WebP et un aperçu flou, sans métadonnées", async () => {
    const out = await processVehicleImage(await jpeg(3000, 2000, true));
    expect(out.variants.lg.width).toBeLessThanOrEqual(2000);
    expect(out.variants.md.width).toBeLessThanOrEqual(1280);
    expect(out.variants.sm.width).toBeLessThanOrEqual(640);
    // orientation EXIF 6 appliquée : l'image devient verticale
    expect(out.variants.lg.height).toBeGreaterThan(out.variants.lg.width);
    const meta = await sharp(out.variants.lg.data).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.exif).toBeUndefined();
    expect(out.blur.startsWith("data:image/webp;base64,")).toBe(true);
  });

  it("n'agrandit pas les petites images", async () => {
    const out = await processVehicleImage(await jpeg(800, 600));
    expect(out.variants.lg.width).toBe(800);
  });

  it("refuse les faux fichiers, les formats non acceptés et les images trop petites", async () => {
    await expect(processVehicleImage(Buffer.from("<?php echo 'x'; ?>"))).rejects.toBeInstanceOf(ImageError);
    const gif = await sharp({ create: { width: 500, height: 500, channels: 3, background: "#000" } }).gif().toBuffer();
    await expect(processVehicleImage(gif)).rejects.toThrow(/Format non accepté/);
    await expect(processVehicleImage(await jpeg(200, 150))).rejects.toThrow(/trop petite/);
    await expect(processVehicleImage(Buffer.alloc(0))).rejects.toThrow(/vide/);
  });
});

describe("stockage local", () => {
  it("bloque les traversées de répertoire", () => {
    expect(resolveLocalPath("vehicles/abc/img-lg.webp")).not.toBeNull();
    expect(resolveLocalPath("../../etc/passwd")).toBeNull();
    expect(resolveLocalPath("vehicles/../../x.webp")).toBeNull();
    expect(resolveLocalPath("/etc/x.webp")).toBeNull();
    expect(resolveLocalPath("vehicles/a.php")).toBeNull();
  });
});

describe("formatage", () => {
  it("formate prix, kilométrage, liens téléphone et slugs", () => {
    expect(formatPrice(12500)).toBe("12 500 €");
    expect(formatKm(80000)).toBe("80 000 km");
    expect(telHref("06 12 34 56 78")).toBe("tel:+33612345678");
    expect(telHref("+33 6 12 34 56 78")).toBe("tel:+33612345678");
    expect(slugify("Citroën C3 Aircross — Shine")).toBe("citroen-c3-aircross-shine");
  });
});
