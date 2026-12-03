import { defineConfig, devices } from "@playwright/test";
import os from "node:os";
import path from "node:path";

/**
 * Tests de bout en bout sur le build de PRODUCTION (`next build` requis avant).
 * Base de données et photos isolées dans un dossier temporaire, recréé à chaque
 * lancement : aucune donnée de test ne touche .data/ ni storage/.
 */
const PORT = 3210;
const TMP = path.join(os.tmpdir(), "dz-auto-e2e");
import { E2E_ADMIN } from "./tests/e2e/helpers";

const env = {
  NODE_ENV: "production",
  PGLITE_DIR: path.join(TMP, "pglite"),
  STORAGE_DIR: path.join(TMP, "uploads"),
  AUTH_SECRET: "e2e-only-secret-0123456789abcdef0123456789abcdef",
  SITE_URL: `http://localhost:${PORT}`,
  ADMIN_EMAIL: E2E_ADMIN.email,
  ADMIN_PASSWORD: E2E_ADMIN.password,
  DATABASE_URL: "",
  BLOB_READ_WRITE_TOKEN: "",
  RESEND_API_KEY: "",
};

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  timeout: 60_000,
  use: { baseURL: `http://localhost:${PORT}`, trace: "off", locale: "fr-FR" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } }, testIgnore: /mobile\.spec\.ts/ },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /mobile\.spec\.ts/ },
  ],
  webServer: {
    command: `rm -rf "${TMP}" && npx tsx scripts/migrate.mts && npx tsx scripts/create-admin.mts && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/robots.txt`,
    env,
    timeout: 120_000,
    reuseExistingServer: false,
  },
});
