import fs from "node:fs";
import path from "node:path";

export interface QueryResult<T> {
  rows: T[];
  rowCount: number;
}

export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<QueryResult<T>>;
  /** Exécute fn dans une transaction (même connexion, BEGIN/COMMIT/ROLLBACK). */
  transaction<R>(fn: (tx: Db) => Promise<R>): Promise<R>;
  close(): Promise<void>;
  kind: "postgres" | "pglite";
}

export interface CreateDbOptions {
  databaseUrl?: string;
  /** Répertoire PGlite ; "memory://" pour une base éphémère (tests). */
  dataDir?: string;
  migrate?: boolean;
}

const MIGRATIONS_DIR = path.join(process.cwd(), "migrations");

export async function createDb(opts: CreateDbOptions): Promise<Db> {
  const db = opts.databaseUrl ? await createPgDb(opts.databaseUrl) : await createPgliteDb(opts.dataDir ?? "memory://");
  if (opts.migrate) await runMigrations(db);
  return db;
}

async function createPgDb(url: string): Promise<Db> {
  const { Pool } = await import("pg");
  const needsSsl = !/localhost|127\.0\.0\.1/.test(url) && !/sslmode=disable/.test(url);
  const pool = new Pool({
    connectionString: url,
    max: Number(process.env.DATABASE_POOL_MAX ?? 5),
    ssl: needsSsl ? { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== "false" } : undefined,
  });
  const wrap = (runner: { query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[]; rowCount: number | null }> }): Omit<Db, "transaction" | "close" | "kind"> => ({
    async query<T>(sql: string, params: unknown[] = []) {
      const res = await runner.query(sql, params);
      return { rows: res.rows as T[], rowCount: res.rowCount ?? 0 };
    },
  });
  const db: Db = {
    kind: "postgres",
    ...wrap(pool),
    async transaction(fn) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const tx: Db = { ...db, ...wrap(client), transaction: (f) => f(tx) };
        const out = await fn(tx);
        await client.query("COMMIT");
        return out;
      } catch (e) {
        await client.query("ROLLBACK").catch(() => {});
        throw e;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
  return db;
}

async function createPgliteDb(dataDir: string): Promise<Db> {
  if (process.env.VERCEL && !dataDir.startsWith("memory://")) {
    throw new Error(
      "DATABASE_URL manquant : sur Vercel, le système de fichiers n'est pas persistant. Configurez une base PostgreSQL (voir README, section Déploiement).",
    );
  }
  const { PGlite } = await import("@electric-sql/pglite");
  if (!dataDir.startsWith("memory://")) fs.mkdirSync(/*turbopackIgnore: true*/ dataDir, { recursive: true });
  const pg = new PGlite(dataDir);
  await pg.waitReady;
  // PGlite n'accepte qu'une connexion : on sérialise les transactions avec une file.
  let chain: Promise<unknown> = Promise.resolve();
  const raw = {
    async query<T>(sql: string, params: unknown[] = []) {
      const res = await pg.query<T>(sql, params);
      return { rows: res.rows, rowCount: res.rows.length > 0 ? res.rows.length : (res.affectedRows ?? 0) };
    },
  };
  const db: Db = {
    kind: "pglite",
    query: (sql, params) => {
      const run = chain.then(() => raw.query(sql, params));
      chain = run.catch(() => {});
      return run as never;
    },
    transaction(fn) {
      const run = chain.then(() =>
        pg.transaction(async (t) => {
          const tx: Db = {
            kind: "pglite",
            async query<T>(sql: string, params: unknown[] = []) {
              const res = await t.query<T>(sql, params);
              return { rows: res.rows, rowCount: res.rows.length > 0 ? res.rows.length : (res.affectedRows ?? 0) };
            },
            transaction: (f) => f(tx),
            close: async () => {},
          };
          return fn(tx);
        }),
      );
      chain = run.catch(() => {});
      return run;
    },
    close: () => pg.close(),
  };
  return db;
}

export async function runMigrations(db: Db, dir = MIGRATIONS_DIR): Promise<string[]> {
  await db.query(`CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`);
  const files = fs
    .readdirSync(/*turbopackIgnore: true*/ dir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  const { rows } = await db.query<{ name: string }>("SELECT name FROM schema_migrations");
  const done = new Set(rows.map((r) => r.name));
  const applied: string[] = [];
  for (const file of files) {
    if (done.has(file)) continue;
    const sql = fs.readFileSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ dir, file), "utf8");
    await db.transaction(async (tx) => {
      for (const statement of splitSql(sql)) await tx.query(statement);
      await tx.query("INSERT INTO schema_migrations(name) VALUES ($1) ON CONFLICT DO NOTHING", [file]);
    });
    applied.push(file);
  }
  return applied;
}

/** Découpe un fichier SQL en instructions (pas de fonctions plpgsql dans nos migrations). */
export function splitSql(sql: string): string[] {
  return sql
    .split("\n")
    .filter((l) => !l.trim().startsWith("--"))
    .join("\n")
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
}
