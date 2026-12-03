import { createDb } from "../src/lib/db/client";

/** Connexion pour les scripts en ligne de commande (même configuration que le serveur). */
export async function scriptDb() {
  if (!process.env.DATABASE_URL) {
    console.log(`ℹ Base locale PGlite : ${process.env.PGLITE_DIR ?? ".data/pglite"} (arrêtez le serveur Next.js pendant ce script).`);
  }
  return createDb({ databaseUrl: process.env.DATABASE_URL, dataDir: process.env.PGLITE_DIR ?? ".data/pglite", migrate: true });
}
