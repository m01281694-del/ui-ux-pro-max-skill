import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow } from "./helpers";

test.describe("Mobile", () => {
  test("version allégée : 3D sur demande uniquement", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Escape");
    const hero = page.locator("section.hero");
    await expect(hero).toHaveAttribute("data-mode", "on-demand");
    await expect(hero.locator("canvas")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.getByRole("button", { name: /explorer en 3d/i }).click();
    await expect(hero.locator("canvas")).toHaveCount(1, { timeout: 30_000 });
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

  for (const path of ["/", "/vehicules", "/contact", "/a-propos", "/mentions-legales"]) {
    test(`aucun débordement horizontal ${path}`, async ({ page }) => {
      await page.goto(path);
      await page.keyboard.press("Escape");
      await expectNoHorizontalOverflow(page);
    });
  }
});
