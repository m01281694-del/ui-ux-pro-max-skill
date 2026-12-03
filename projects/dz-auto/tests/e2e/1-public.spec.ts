import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow } from "./helpers";

test.describe("Site public", () => {
  test("accueil : intro passable, message principal, navigation jamais bloquée", async ({ page }) => {
    await page.goto("/");
    const skip = page.getByRole("button", { name: /passer l.introduction/i });
    if (await skip.isVisible().catch(() => false)) await skip.click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/UNE AUTRE DIMENSION/i);
    await expect(page.getByRole("link", { name: /découvrir les véhicules/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /contacter dz auto/i }).first()).toBeVisible();
    // Le menu reste utilisable pendant / après l'intro.
    await page.getByRole("navigation", { name: /principale/i }).getByRole("link", { name: /véhicules/i }).click();
    await expect(page).toHaveURL(/\/vehicules$/);
    await expectNoHorizontalOverflow(page);
  });

  test("scène 3D réelle chargée sur ordinateur (canvas WebGL)", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Escape");
    const hero = page.locator("section.hero");
    await expect(hero).toHaveAttribute("data-mode", "auto");
    await expect(hero.locator("canvas")).toHaveCount(1, { timeout: 30_000 });
    await expect(hero).toHaveAttribute("data-live", "true", { timeout: 30_000 });
  });

  test("sans WebGL : affiche de repli, aucune erreur bloquante", async ({ browser }) => {
    const ctx = await browser.newContext();
    await ctx.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      // @ts-expect-error — simulation d'un navigateur sans WebGL
      HTMLCanvasElement.prototype.getContext = function (type: string, ...rest: unknown[]) {
        if (/webgl/i.test(type)) return null;
        return (orig as (...a: unknown[]) => unknown).call(this, type, ...rest);
      };
    });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await page.keyboard.press("Escape");
    const hero = page.locator("section.hero");
    await expect(hero).toHaveAttribute("data-mode", "poster");
    await expect(hero.locator("canvas")).toHaveCount(0);
    await expect(hero.locator("img").first()).toBeVisible();
    expect(errors).toEqual([]);
    await ctx.close();
  });

  test("mouvement réduit : pas de rideau d'intro", async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto("/");
    await expect(page.locator("html")).not.toHaveClass(/intro-on/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await ctx.close();
  });

  test("catalogue vide : état premium, sans faux véhicule", async ({ page }) => {
    await page.goto("/vehicules");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/les prochains véhicules arrivent/i)).toBeVisible();
    await expect(page.locator(".vcard")).toHaveCount(0);
  });

  for (const path of ["/a-propos", "/contact", "/mentions-legales", "/politique-de-confidentialite"]) {
    test(`page ${path} accessible`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoHorizontalOverflow(page);
    });
  }

  test("404 personnalisée", async ({ page }) => {
    const res = await page.goto("/cette-page-n-existe-pas");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("link", { name: /accueil/i }).first()).toBeVisible();
    const res2 = await page.goto("/vehicules/vehicule-inexistant");
    expect(res2?.status()).toBe(404);
  });

  test("SEO : robots, sitemap, canonical, en-têtes de sécurité", async ({ request, page }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.ok()).toBeTruthy();
    // Indexation désactivée par défaut tant que l'administrateur ne l'a pas activée.
    expect(await robots.text()).toMatch(/Disallow: \//);
    expect((await request.get("/sitemap.xml")).ok()).toBeTruthy();

    const res = await page.goto("/contact");
    const h = res!.headers();
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["x-powered-by"]).toBeUndefined();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/contact$/);
  });

  test("formulaire de contact : validation serveur puis enregistrement réel", async ({ page }) => {
    await page.goto("/contact");
    const form = page.locator("form").filter({ has: page.getByRole("button", { name: /envoyer la demande/i }) });
    // Envoi incomplet → erreurs, aucun succès affiché.
    await form.getByLabel(/^nom/i).fill("A");
    await page.waitForTimeout(2800); // délai anti-robot minimal
    await form.evaluate((f: HTMLFormElement) => (f.noValidate = true));
    await form.getByRole("button", { name: /envoyer la demande/i }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();
    await expect(page.getByText(/demande envoyée/i)).toHaveCount(0);

    await form.getByLabel(/^nom/i).fill("Client Test E2E");
    await form.getByLabel(/e-mail/i).fill("client.e2e@example.test");
    await form.getByLabel(/message/i).fill("Message de test automatisé : je souhaite des informations sur vos véhicules.");
    await form.locator('input[name="privacy_consent"]').check();
    await form.getByRole("button", { name: /envoyer la demande/i }).click();
    await expect(page.getByText(/demande envoyée/i)).toBeVisible();
  });

  test("anti-spam : champ piège rempli → refus", async ({ page }) => {
    await page.goto("/contact");
    const form = page.locator("form").filter({ has: page.getByRole("button", { name: /envoyer la demande/i }) });
    await form.getByLabel(/^nom/i).fill("Robot");
    await form.getByLabel(/e-mail/i).fill("robot@example.test");
    await form.getByLabel(/message/i).fill("Message de robot suffisamment long pour passer la validation.");
    await form.locator('input[name="privacy_consent"]').check();
    await form.locator('input[name="website"]').evaluate((el: HTMLInputElement) => (el.value = "http://spam.example"));
    await page.waitForTimeout(2800);
    await form.getByRole("button", { name: /envoyer la demande/i }).click();
    await expect(page.getByText(/demande envoyée/i)).toHaveCount(0);
  });
});
