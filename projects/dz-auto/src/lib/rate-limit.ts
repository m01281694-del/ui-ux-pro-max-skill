import type { Db } from "./db/client";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

/**
 * Fenêtre fixe stockée en base : fonctionne aussi sur plusieurs instances serverless.
 * `consume` incrémente le compteur ; `peek` le lit sans l'incrémenter.
 */
export async function consume(db: Db, key: string, limit: number, windowSec: number): Promise<RateLimitResult> {
  const { rows } = await db.query<{ count: number; window_start: Date }>(
    `INSERT INTO rate_limits(key, window_start, count) VALUES ($1, now(), 1)
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN rate_limits.window_start < now() - make_interval(secs => $2) THEN 1 ELSE rate_limits.count + 1 END,
       window_start = CASE WHEN rate_limits.window_start < now() - make_interval(secs => $2) THEN now() ELSE rate_limits.window_start END
     RETURNING count, window_start`,
    [key, windowSec],
  );
  return toResult(rows[0], limit, windowSec);
}

export async function peek(db: Db, key: string, limit: number, windowSec: number): Promise<RateLimitResult> {
  const { rows } = await db.query<{ count: number; window_start: Date }>(
    `SELECT count, window_start FROM rate_limits WHERE key = $1 AND window_start >= now() - make_interval(secs => $2)`,
    [key, windowSec],
  );
  if (!rows[0]) return { allowed: true, remaining: limit, retryAfterSec: 0 };
  return toResult(rows[0], limit, windowSec, true);
}

export async function resetLimit(db: Db, key: string) {
  await db.query("DELETE FROM rate_limits WHERE key = $1", [key]);
}

function toResult(row: { count: number; window_start: Date }, limit: number, windowSec: number, peeking = false): RateLimitResult {
  const count = Number(row.count);
  const elapsed = (Date.now() - new Date(row.window_start).getTime()) / 1000;
  const retryAfterSec = Math.max(1, Math.ceil(windowSec - elapsed));
  const allowed = peeking ? count < limit : count <= limit;
  return { allowed, remaining: Math.max(0, limit - count), retryAfterSec: allowed ? 0 : retryAfterSec };
}

export async function purgeRateLimits(db: Db) {
  await db.query("DELETE FROM rate_limits WHERE window_start < now() - interval '2 days'");
}
