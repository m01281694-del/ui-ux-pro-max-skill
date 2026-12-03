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
  {
    // react-three-fiber : la caméra, la scène et les objets Three.js sont mutés
    // image par image dans useFrame — c'est le modèle d'exécution prévu par R3F
    // (aucun état React n'est modifié). La règle du compilateur React ne s'applique pas.
    files: ["src/components/three/**/*.tsx"],
    rules: { "react-hooks/immutability": "off" },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", ".data/**", "storage/**", "test-results/**", "playwright-report/**"]),
]);
