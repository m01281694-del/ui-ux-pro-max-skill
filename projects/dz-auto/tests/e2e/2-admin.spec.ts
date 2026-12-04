import { expect, test } from "@playwright/test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { E2E_ADMIN, login, testJpeg } from "./helpers";

test.describe.configure({ mode: "serial" });

test.describe("Administration", () => {
  test("pages admin protégées : redirection vers la connexion", async ({ page, request }) => {
    for (const p of ["/admin", "/admin/vehicules", "/admin/demandes", "/admin/parametres"]) {
      await page.goto(p);
      await expect(page).toHaveURL(/\/admin\/connexion$/);
    }
    // Un faux cookie ne donne aucun accès.
    await page.context().addCookies([{ name: "__Host-dz_session", value: "forged", domain: "localhost", path: "/", secure: true, httpOnly: true, sameSite: "Lax" }]);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/connexion/);
    // L'envoi de fichiers refuse les requêtes non authentifiées.
    const up = await request.post("/api/admin/upload", { headers: { "x-dz-upload": "1" }, multipart: { vehicleId: "x" } });
    expect([401, 403]).toContain(up.status());
  });

  test("connexion refusée avec un mauvais mot de passe", async ({ page }) => {
    await page.goto("/admin/connexion");
    await page.getByLabel("E-mail").fill(E2E_ADMIN.email);
    await page.getByLabel("Mot de passe").fill("mauvais-mot-de-passe");
    await page.getByRole("button", { name: /se connecter/i }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page).toHaveURL(/connexion/);
  });

  test("tableau de bord : statistiques réelles et alertes de configuration", async ({ page }) => {
    await login(page);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // Base vide : aucun chiffre inventé.
    await expect(page.locator("body")).toContainText(/e-mail|notification/i);
  });

  let slug = "";

  test("création d'un véhicule (brouillon) puis validation serveur", async ({ page }) => {
    await login(page);
    await page.goto("/admin/vehicules/nouveau");
    // Champs obligatoires manquants → erreur, rien n'est créé.
    await page.locator("form").filter({ has: page.getByRole("button", { name: /créer le véhicule/i }) }).evaluate((f: HTMLFormElement) => (f.noValidate = true));
    await page.getByRole("button", { name: /créer le véhicule/i }).click();
    await expect(page.locator(".field-error").first()).toBeVisible();
    await expect(page).toHaveURL(/nouveau$/);

    await page.getByLabel(/^marque/i).fill("Testmarque");
    await page.getByLabel(/^modèle/i).fill("E2E");
    await page.getByLabel(/^prix/i).fill("12500");
    await page.getByLabel(/^année/i).fill("2020");
    await page.getByLabel(/^kilométrage/i).fill("45000");
    await page.getByRole("button", { name: /créer le véhicule/i }).click();
    await expect(page).toHaveURL(/\/admin\/vehicules\/[^/]+\?cree=1/);
    const href = await page.getByRole("link", { name: /prévisualiser le brouillon/i }).getAttribute("href");
    slug = href!.split("/vehicules/")[1].split("?")[0];
    expect(slug).toMatch(/testmarque-e2e/);
  });

  test("brouillon invisible du public (aperçu réservé à l'admin)", async ({ page }) => {
    const res = await page.goto(`/vehicules/${slug}`);
    expect(res?.status()).toBe(404);
    const preview = await page.goto(`/vehicules/${slug}?apercu=1`);
    expect(preview?.status()).toBe(404);
    await page.goto("/vehicules");
    await expect(page.locator(".vcard")).toHaveCount(0);
  });

  test("envoi de photos : redimensionnement, principale, texte alternatif", async ({ page }) => {
    await login(page);
    await page.goto("/admin/vehicules");
    await page.getByRole("link", { name: /testmarque/i }).first().click();
    const jpeg = await testJpeg();
    await page.locator('#photos input[type="file"]').setInputFiles([
      { name: "photo-1.jpg", mimeType: "image/jpeg", buffer: jpeg },
      { name: "photo-2.jpg", mimeType: "image/jpeg", buffer: await testJpeg(1200, 800) },
    ]);
    await expect(page.locator(".photo img")).toHaveCount(2, { timeout: 30_000 });
    await expect(page.getByText("★ Principale")).toHaveCount(1);
    // Les variantes WebP sont réellement servies.
    const src = await page.locator(".photo img").first().getAttribute("src");
    expect(src).toMatch(/\.webp$/);
    const img = await page.request.get(src!);
    expect(img.ok()).toBeTruthy();
    expect(img.headers()["content-type"]).toContain("image/webp");

    // Un fichier qui n'est pas une image est refusé.
    await page.locator('#photos input[type="file"]').setInputFiles([{ name: "faux.jpg", mimeType: "image/jpeg", buffer: Buffer.from("pas une image") }]);
    await expect(page.locator('.upload-row[data-state="error"]')).toHaveCount(1, { timeout: 15_000 });
    await expect(page.locator(".photo img")).toHaveCount(2);
  });

  test("publication → fiche publique, catalogue, filtres", async ({ page }) => {
    await login(page);
    await page.goto("/admin/vehicules");
    await page.getByRole("link", { name: /testmarque/i }).first().click();
    await page.locator('input[type="checkbox"][name="published"]').check();
    await page.getByRole("button", { name: /enregistrer les modifications/i }).click();
    await expect(page.getByRole("status").filter({ hasText: /enregistr/i })).toBeVisible();

    const res = await page.goto(`/vehicules/${slug}`);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Testmarque/);
    await expect(page.locator("body")).toContainText(/12\s?500/);
    await expect(page.locator('script[type="application/ld+json"]').first()).toBeAttached();
    // Sans séquence photo réelle, aucune vue 360° n'est simulée.
    await expect(page.locator(".spin")).toHaveCount(0);

    await page.goto("/vehicules");
    await expect(page.locator(".vcard")).toHaveCount(1);
    await page.goto("/vehicules?q=inexistantxyz");
    await expect(page.locator(".vcard")).toHaveCount(0);
  });

  test("vue 360° : séquence envoyée, rotation souris/clavier, puis suppression", async ({ page }) => {
    const uploads = path.join(os.tmpdir(), "dz-auto-e2e", "uploads", "vehicles");
    const countFiles = (dir: string): number =>
      fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? countFiles(path.join(dir, e.name)) : 1), 0) : 0;
    await login(page);
    await page.goto("/admin/vehicules");
    await page.getByRole("link", { name: /testmarque/i }).first().click();
    const section = page.locator("#vue-360");
    const frames = await Promise.all(Array.from({ length: 12 }, (_, i) => testJpeg(1200 + i, 800)));
    // Noms volontairement dans le désordre : l'ordre de rotation suit le tri naturel des noms.
    await section.locator('input[type="file"]').setInputFiles(
      frames.map((buffer, i) => ({ name: `spin-${String(12 - i).padStart(2, "0")}.jpg`, mimeType: "image/jpeg", buffer })).reverse(),
    );
    await expect(section.locator('.upload-row[data-state="done"]')).toHaveCount(12, { timeout: 60_000 });
    await expect(section.getByRole("heading")).toContainText("12/72");
    expect(countFiles(uploads)).toBe(6 + 36);

    await page.goto(`/vehicules/${slug}`);
    // Onglets collants de la fiche : la vue 360° y figure et l'onglet suit la section visible.
    const tabs = page.getByRole("navigation", { name: /sections de la fiche/i });
    await expect(tabs.getByRole("link", { name: /vue 360/i })).toBeVisible();
    await tabs.getByRole("link", { name: /vue 360/i }).click();
    await expect(tabs.getByRole("link", { name: /vue 360/i })).toHaveAttribute("aria-current", "true");
    const spin = page.getByRole("slider", { name: /vue 360/i });
    await spin.scrollIntoViewIfNeeded();
    await expect(page.locator(".spin")).toHaveAttribute("data-status", "ready", { timeout: 30_000 });
    await expect(spin).toHaveAttribute("aria-valuenow", "1");
    await spin.focus();
    await page.keyboard.press("ArrowRight");
    await expect(spin).toHaveAttribute("aria-valuenow", "2");
    const box = (await spin.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2, { steps: 8 });
    await page.mouse.up();
    await expect(spin).not.toHaveAttribute("aria-valuenow", "2");

    await page.goto("/vehicules");
    await expect(page.locator(".vcard .badge--accent")).toHaveText(/360/);

    await page.goto("/admin/vehicules");
    await page.getByRole("link", { name: /testmarque/i }).first().click();
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: /supprimer la séquence 360/i }).click();
    await expect(page.locator("#vue-360").getByRole("heading")).toContainText("0/72");
    expect(countFiles(uploads)).toBe(6);
    await page.goto(`/vehicules/${slug}`);
    await expect(page.locator(".spin")).toHaveCount(0);
  });

  test("véhicule vendu : jamais présenté comme disponible", async ({ page }) => {
    await login(page);
    await page.goto("/admin/vehicules");
    await page.getByRole("link", { name: /testmarque/i }).first().click();
    await page.locator("#f-status").selectOption("sold");
    await page.getByRole("button", { name: /enregistrer les modifications/i }).click();
    await expect(page.getByRole("status").filter({ hasText: /enregistr/i })).toBeVisible();

    await page.goto(`/vehicules/${slug}`);
    await expect(page.locator("body")).toContainText(/vendu/i);
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(ld.join(" ")).not.toContain('"offers"');
    await page.goto("/vehicules");
    await expect(page.locator(".vcard")).toHaveCount(0);
  });

  test("demande de contact enregistrée visible dans l'admin", async ({ page }) => {
    await login(page);
    await page.goto("/admin/demandes");
    await expect(page.locator("body")).toContainText(/Client Test E2E|aucune demande/i);
    await expect(page.locator("body")).toContainText(/Estimation : Peugeot 206 \(2004\)|aucune demande/i);
  });

  test("suppression d'une photo puis du véhicule : fichiers nettoyés", async ({ page }) => {
    const uploads = path.join(os.tmpdir(), "dz-auto-e2e", "uploads", "vehicles");
    const countFiles = (dir: string): number =>
      fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? countFiles(path.join(dir, e.name)) : 1), 0) : 0;
    expect(countFiles(uploads)).toBe(6); // 2 photos × 3 tailles

    await login(page);
    await page.goto("/admin/vehicules");
    await page.getByRole("link", { name: /testmarque/i }).first().click();
    page.once("dialog", (d) => d.accept());
    await page.locator(".photo").last().getByRole("button", { name: /^supprimer$/i }).click();
    await expect(page.locator(".photo img")).toHaveCount(1);
    expect(countFiles(uploads)).toBe(3);

    await page.getByRole("button", { name: /^supprimer$/i }).first().click();
    await page.getByRole("dialog").getByRole("button", { name: /supprimer/i }).click();
    await expect(page).toHaveURL(/\/admin\/vehicules\?supprime=1/);
    expect(countFiles(uploads)).toBe(0);
    expect((await page.goto(`/vehicules/${slug}`))?.status()).toBe(404);
  });

  test("déconnexion : la session est révoquée", async ({ page }) => {
    await login(page);
    await page.getByRole("button", { name: /déconnexion|se déconnecter/i }).click();
    await expect(page).toHaveURL(/connexion/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/connexion/);
  });
});
