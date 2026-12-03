import { expect, type Page } from "@playwright/test";
import sharp from "sharp";

/** Identifiants du compte créé dans la base TEMPORAIRE des tests (jamais en production). */
export const E2E_ADMIN = { email: "e2e-admin@example.test", password: "E2e-Test-Passw0rd!" };

export async function login(page: Page) {
  await page.goto("/admin/connexion");
  await page.getByLabel("E-mail").fill(E2E_ADMIN.email);
  await page.getByLabel("Mot de passe").fill(E2E_ADMIN.password);
  await page.getByRole("button", { name: /se connecter/i }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

/** Image JPEG générée à la volée (dégradé) pour tester l'envoi de photos. */
export async function testJpeg(width = 1600, height = 1000) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs><linearGradient id="g"><stop offset="0" stop-color="#15171B"/><stop offset="1" stop-color="#FF6A00"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 80 }).toBuffer();
}

/** Aucun débordement horizontal de la page. */
export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, "débordement horizontal (px)").toBeLessThanOrEqual(0);
}
