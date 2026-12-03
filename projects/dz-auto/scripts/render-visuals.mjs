/**
 * Génère les visuels de synthèse (affiche du héros, visuels éditoriaux) à partir de la
 * VRAIE scène 3D du site, rendue dans Chromium. Ce sont des rendus du véhicule conceptuel
 * générique DZ AUTO — jamais des photos d'un véhicule du stock.
 *
 * Usage : démarrer le site avec DZ_ENABLE_RENDER=1 (ex. `DZ_ENABLE_RENDER=1 npx next dev -p 3100`)
 * puis `node scripts/render-visuals.mjs [http://localhost:3100]`.
 */
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const BASE = process.argv[2] || "http://localhost:3100";
const OUT = path.resolve("public/visuals");

const JOBS = [
  { view: "hero-desktop", w: 1600, h: 900, outputs: [{ name: "hero-desktop-2400", width: 2400 }, { name: "hero-desktop-1400", width: 1400 }] },
  { view: "hero-mobile", w: 430, h: 900, outputs: [{ name: "hero-mobile-860", width: 860 }] },
  { view: "profile", w: 1600, h: 900, outputs: [{ name: "profile-1600", width: 1600 }, { name: "profile-900", width: 900 }] },
  { view: "detail", w: 900, h: 1200, outputs: [{ name: "detail-900", width: 900 }, { name: "detail-600", width: 600 }] },
  { view: "rear", w: 1600, h: 900, outputs: [{ name: "rear-1600", width: 1600 }, { name: "rear-900", width: 900 }] },
  { view: "front", w: 1600, h: 900, outputs: [{ name: "front-1600", width: 1600 }, { name: "front-900", width: 900 }] },
];

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const only = process.argv.slice(3);
for (const job of JOBS.filter((j) => !only.length || only.includes(j.view))) {
  const page = await browser.newPage({ viewport: { width: job.w, height: job.h }, deviceScaleFactor: 2 });
  page.on("pageerror", (e) => console.error("pageerror:", e.message));
  await page.goto(`${BASE}/render/${job.view}`, { waitUntil: "networkidle", timeout: 180_000 });
  await page.waitForFunction(() => window.__renderReady === true, null, { timeout: 180_000 });
  await page.waitForTimeout(1500);
  const png = await page.locator("canvas").screenshot();
  for (const o of job.outputs) {
    const file = path.join(OUT, `${o.name}.webp`);
    await sharp(png).resize({ width: o.width }).webp({ quality: 78, effort: 6 }).toFile(file);
    console.log("✓", path.relative(process.cwd(), file));
  }
  await page.close();
}
await browser.close();
