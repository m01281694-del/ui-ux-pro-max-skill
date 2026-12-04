import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow } from "./helpers";

test.describe("Site public", () => {
  test("accueil : atterrissage direct (sans rideau d'intro), message principal, navigation", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".intro")).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveClass(/intro-on/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/on la rachète/i);
    // Positionnement : ZD AUTO rachète tout, ce n'est pas un vendeur.
    await expect(page.locator("section.hero")).toContainText(/ZD AUTO rachète tout/i);
    await expect(page.locator("body")).not.toContainText(/DZ AUTO|véhicules automobiles|revend/i);
    await expect(page.getByRole("link", { name: /estimer mon véhicule/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /contacter zd auto/i }).first()).toBeVisible();
    await expect(page.getByRole("navigation", { name: /principale/i }).getByRole("link", { name: /véhicules/i })).toHaveCount(0);
    await page.getByRole("navigation", { name: /principale/i }).getByRole("link", { name: /estimation/i }).click();
    await expect(page).toHaveURL(/\/estimation$/);
    await expectNoHorizontalOverflow(page);
  });

  test("héros : vraie photo HD (AVIF/WebP), aucune 3D, légende d'illustration", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await page.keyboard.press("Escape");
    const hero = page.locator("section.hero");
    const img = hero.locator("img.hero__img");
    await expect(img).toBeVisible();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBeGreaterThan(1000);
    expect(await img.evaluate((el: HTMLImageElement) => el.currentSrc)).toMatch(/hero-\d+\.(avif|webp)/);
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(hero).toContainText(/photo d.illustration/i);
    expect(errors).toEqual([]);
  });

  test("narration : texte mot à mot, démarche en défilement horizontal, parcours tracé", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Escape");
    for (const id of ["presentation", "selection", "demarche", "accompagnement"]) await expect(page.locator(`#${id}`)).toHaveCount(1);
    // Les onglets du héros pointent vers des sections qui existent.
    await expect(page.locator(".hero__tab")).toHaveCount(4);

    const words = page.locator(".statement__w");
    expect(await words.count()).toBeGreaterThan(8);

    const pan = page.locator("#demarche");
    await expect(pan.locator(".pan__panel")).toHaveCount(3);
    await pan.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + ((el as HTMLElement).offsetHeight - window.innerHeight) / 2));
    await expect.poll(() => pan.evaluate((el) => parseFloat(getComputedStyle(el).getPropertyValue("--p") || "0"))).toBeGreaterThan(0.3);
    const tx = await pan.locator(".pan__track").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);
    expect(tx).toBeLessThan(-200);

    const route = page.locator(".route");
    await route.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 120));
    await expect.poll(() => route.evaluate((el) => parseFloat(getComputedStyle(el).getPropertyValue("--p") || "0"))).toBeGreaterThan(0.5);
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

  for (const path of ["/estimation", "/a-propos", "/contact", "/mentions-legales", "/politique-de-confidentialite"]) {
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

  test("estimation véhicule : validation puis enregistrement réel", async ({ page }) => {
    await page.goto("/estimation");
    await expect(page.locator("body")).toContainText(/ZD AUTO rachète tout/i);
    const form = page.locator("form").filter({ has: page.getByRole("button", { name: /demander une estimation/i }) });
    await page.waitForTimeout(2800); // délai anti-robot minimal
    await form.evaluate((f: HTMLFormElement) => (f.noValidate = true));
    await form.getByRole("button", { name: /demander une estimation/i }).click();
    await expect(form.getByText(/indiquez la marque/i)).toBeVisible();
    await expect(page.getByText(/demande envoyée/i)).toHaveCount(0);

    await form.getByLabel(/^marque/i).fill("Peugeot");
    await form.getByLabel(/^modèle/i).fill("206");
    await form.getByLabel(/^année/i).fill("2004");
    await form.getByLabel(/^kilométrage/i).fill("210000");
    await form.getByLabel(/^carburant/i).selectOption("diesel");
    await form.getByLabel(/^état/i).selectOption("accidente");
    await form.getByLabel(/^nom/i).fill("Vendeur Test E2E");
    await form.getByLabel(/e-mail/i).fill("vendeur.e2e@example.test");
    await form.locator('input[name="privacy_consent"]').check();
    await form.getByRole("button", { name: /demander une estimation/i }).click();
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

  test("pré-lancement : CGU, icônes, manifeste, partage social, cookies", async ({ page, request }) => {
    for (const u of ["/favicon.ico", "/apple-icon.png", "/icon.svg", "/manifest.webmanifest", "/icons/icon-512.png"]) {
      expect((await request.get(u)).status(), u).toBe(200);
    }
    await page.goto("/conditions-generales-utilisation");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/conditions/i);
    await expect(page.locator("footer").getByRole("link", { name: /^cgu$/i })).toBeVisible();
    for (const path of ["/", "/vehicules", "/a-propos", "/contact"]) {
      await page.goto(path);
      await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
      await expect(page.locator('meta[name="twitter:image"]')).toHaveCount(1);
      expect((await page.locator('meta[name="description"]').getAttribute("content"))!.length).toBeGreaterThan(70);
    }
    // Sans mesure d'audience configurée : aucun script tiers, aucun cookie sur le site public.
    await page.goto("/");
    await expect(page.locator("script[data-website-id]")).toHaveCount(0);
    expect(await page.context().cookies()).toEqual([]);
    await page.goto("/politique-de-confidentialite");
    await expect(page.locator("#cookies")).toBeVisible();
  });
});

