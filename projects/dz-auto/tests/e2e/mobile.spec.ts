import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow } from "./helpers";

test.describe("Mobile", () => {
  test("héros mobile : recadrage portrait léger, aucune 3D", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Escape");
    const img = page.locator("section.hero img.hero__img");
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBeGreaterThan(300); // largeur en px CSS (srcset)
    expect(await img.evaluate((el: HTMLImageElement) => el.currentSrc)).toMatch(/hero-m-\d+\.(avif|webp)/);
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("menu mobile : ouverture, navigation, fermeture", async ({ page }) => {
    await page.goto("/contact");
    await page.getByRole("button", { name: /ouvrir le menu/i }).click();
    const nav = page.getByRole("navigation", { name: /navigation mobile/i });
    await expect(nav).toBeVisible();
    await nav.getByRole("link", { name: /véhicules/i }).click();
    await expect(page).toHaveURL(/\/vehicules$/);
    await expect(nav).toBeHidden();
  });

  for (const path of ["/", "/vehicules", "/contact", "/a-propos", "/mentions-legales", "/vitrine"]) {
    test(`aucun débordement horizontal ${path}`, async ({ page }) => {
      await page.goto(path);
      await page.keyboard.press("Escape");
      await expectNoHorizontalOverflow(page);
    });
  }
});
