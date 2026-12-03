import "server-only";
import { createDb, type Db } from "./client";

/**
 * Connexion partagée par le processus serveur.
 * - DATABASE_URL défini : PostgreSQL (Neon, Supabase, Vercel Postgres, serveur dédié…)
 * - sinon : PGlite (PostgreSQL embarqué) persisté dans .data/pglite — développement / hébergement mono-serveur.
 */
const globalForDb = globalThis as unknown as { __dzDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  if (!globalForDb.__dzDb) {
    globalForDb.__dzDb = createDb({
      databaseUrl: process.env.DATABASE_URL,
      dataDir: process.env.PGLITE_DIR ?? ".data/pglite",
      migrate: true,
    }).catch((err) => {
      globalForDb.__dzDb = undefined;
      throw err;
    });
  }
  return globalForDb.__dzDb;
}

export type { Db } from "./client";
