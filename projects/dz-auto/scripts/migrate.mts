/** Applique les migrations SQL (migrations/*.sql) à la base configurée. Idempotent. */
import { createDb, runMigrations } from "../src/lib/db/client";

const db = await createDb({ databaseUrl: process.env.DATABASE_URL, dataDir: process.env.PGLITE_DIR ?? ".data/pglite", migrate: false });
const applied = await runMigrations(db);
console.log(applied.length ? `✓ Migrations appliquées : ${applied.join(", ")}` : "✓ Base déjà à jour.");
await db.close();
