import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Les photos sont déjà optimisées à l'envoi (WebP 2000/1280/640 + srcset) :
      // <img> natif évite une seconde compression par next/image.
      "@next/next/no-img-element": "off",
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", ".data/**", "storage/**", "test-results/**", "playwright-report/**"]),
]);
