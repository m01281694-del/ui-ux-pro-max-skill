// Clés d'API (API REST v1).
// - Format : rk_live_<identifiant public 12 car.>_<secret 43 car.> (256 bits aléatoires au total).
// - Stockage : empreinte SHA-256 uniquement ; la clé complète n'est montrée qu'une seule fois, à la création.
// - Une clé appartient à une entreprise et agit au nom de la personne qui l'a créée : ses droits effectifs
//   sont l'INTERSECTION de la portée de la clé (read < write < admin) et des droits actuels de cette
//   personne dans l'entreprise (rôle, offre, statut d'abonnement, RLS). Si la personne quitte l'entreprise,
//   la clé cesse aussitôt de fonctionner.
import { createHash, randomBytes } from 'node:crypto';
import { AppError } from './entitlements.js';

export const SCOPES = ['read', 'write', 'admin'];
const RANK = { read: 1, write: 2, admin: 3 };
const KEY_RE = /^rk_live_([A-Za-z0-9]{12})_([A-Za-z0-9_-]{43})$/;
export const MAX_ACTIVE_KEYS = 20;

export const hashKey = (key) => createHash('sha256').update(String(key)).digest('hex');

export function generateKey() {
  const id = randomBytes(9).toString('base64url').replace(/[-_]/g, 'x').slice(0, 12);
  const secret = randomBytes(32).toString('base64url');
  const key = `rk_live_${id}_${secret}`;
  return { key, prefix: `rk_live_${id}`, hash: hashKey(key) };
}

export const scopeAllows = (scope, needed) => (RANK[scope] ?? 0) >= (RANK[needed] ?? 99);

// Gestion des clés : réservée aux propriétaires et administrateurs de l'entreprise.
export function requireKeyManager(ctx) {
  if (!['owner', 'admin'].includes(ctx.ent?.role)) {
    throw new AppError(403, 'forbidden_role', 'Seuls le propriétaire et les administrateurs peuvent gérer les clés d\'API.');
  }
}

const PUBLIC_COLS = `k.id, k.name, k.prefix, k.scope, k.created_at, k.expires_at, k.last_used_at, k.revoked_at,
  u.email as created_by_email`;

export async function listKeys(ctx) {
  requireKeyManager(ctx);
  return ctx.db.asService((tx) => tx.query(
    `select ${PUBLIC_COLS} from api_keys k join users u on u.id = k.created_by
      where k.tenant_id = $1 order by k.revoked_at nulls first, k.created_at desc`, [ctx.tenantId]), 'api-keys');
}

export async function createKey(ctx, { name, scope, expiresInDays }) {
  requireKeyManager(ctx);
  const n = String(name ?? '').trim().slice(0, 80);
  if (!n) throw new AppError(400, 'invalid_input', 'Donnez un nom à la clé (ex. « Serveur MCP »).');
  if (!SCOPES.includes(scope)) throw new AppError(400, 'invalid_input', 'Permission invalide : read, write ou admin.');
  // Une clé ne peut pas dépasser les droits de son créateur : un administrateur sans droit d'administration
  // de l'équipe n'obtiendra pas plus via l'API (les droits sont de toute façon recalculés à chaque appel).
  let days = null;
  if (expiresInDays != null && expiresInDays !== '') {
    days = Number(expiresInDays);
    if (!Number.isInteger(days) || days < 1 || days > 730) throw new AppError(400, 'invalid_input', 'Durée de validité : 1 à 730 jours.');
  }
  const { key, prefix, hash } = generateKey();
  const row = await ctx.db.asService(async (tx) => {
    const active = await tx.one('select count(*)::int as n from api_keys where tenant_id = $1 and revoked_at is null', [ctx.tenantId]);
    if (active.n >= MAX_ACTIVE_KEYS) throw new AppError(409, 'too_many_keys', `${MAX_ACTIVE_KEYS} clés actives au maximum. Révoquez une clé inutilisée.`);
    return tx.one(
      `insert into api_keys (tenant_id, created_by, name, prefix, key_hash, scope, expires_at)
       values ($1, $2, $3, $4, $5, $6, case when $7::int is null then null else app.now() + make_interval(days => $7::int) end)
       returning id, name, prefix, scope, created_at, expires_at`,
      [ctx.tenantId, ctx.userId, n, prefix, hash, scope, days]);
  }, 'api-keys');
  // La clé en clair ne quitte le serveur qu'ici, une seule fois ; elle n'est ni stockée ni journalisée.
  return { ...row, key };
}

export async function revokeKey(ctx, id) {
  requireKeyManager(ctx);
  const row = await ctx.db.asService((tx) => tx.one(
    `update api_keys set revoked_at = coalesce(revoked_at, app.now()), revoked_by = coalesce(revoked_by, $3)
      where id = $1 and tenant_id = $2 returning id, prefix, revoked_at`, [id, ctx.tenantId, ctx.userId]), 'api-keys');
  if (!row) throw new AppError(404, 'not_found', 'Clé introuvable.');
  return row;
}

export async function keyActivity(ctx, id) {
  requireKeyManager(ctx);
  return ctx.db.asService(async (tx) => {
    const k = await tx.one('select id from api_keys where id = $1 and tenant_id = $2', [id, ctx.tenantId]);
    if (!k) throw new AppError(404, 'not_found', 'Clé introuvable.');
    return tx.query(
      `select method, path, status, error_code, ip, duration_ms, created_at from api_request_log
        where key_id = $1 order by id desc limit 100`, [id]);
  }, 'api-keys');
}

// Authentification d'un appel /api/v1 : renvoie la clé si elle est valide, active et non expirée.
export async function authenticateKey(db, authorization) {
  const raw = /^Bearer\s+(\S+)$/.exec(String(authorization ?? ''))?.[1];
  if (!raw) throw new AppError(401, 'unauthenticated', 'Clé d\'API requise : en-tête « Authorization: Bearer rk_live_… ».');
  if (!KEY_RE.test(raw)) throw new AppError(401, 'invalid_api_key', 'Clé d\'API invalide.');
  const k = await db.asService((tx) => tx.one(
    `select k.id, k.tenant_id, k.created_by, k.scope, k.prefix, k.name, k.expires_at, k.revoked_at,
            (k.expires_at is not null and k.expires_at <= app.now()) as expired
       from api_keys k where k.key_hash = $1`, [hashKey(raw)]), 'api-auth');
  // Même réponse pour une clé inconnue, révoquée ou expirée : on ne renseigne pas un attaquant.
  if (!k || k.revoked_at || k.expired) throw new AppError(401, 'invalid_api_key', 'Clé d\'API invalide, révoquée ou expirée.');
  return k;
}

// Limitation du nombre de requêtes par clé, partagée entre instances (table auth_throttle, fenêtre 1 min).
export async function rateLimitKey(db, keyId, limit) {
  const r = await db.asService((tx) => tx.one(
    `insert into auth_throttle (key, window_start, attempts) values ($1, date_trunc('minute', app.now()), 1)
     on conflict (key, window_start) do update set attempts = auth_throttle.attempts + 1
     returning attempts, extract(epoch from (date_trunc('minute', app.now()) + interval '1 minute' - app.now()))::int as reset_in`,
    [`api:${keyId}`]), 'api-rate');
  return { limit, remaining: Math.max(0, limit - r.attempts), resetIn: Math.max(1, r.reset_in), exceeded: r.attempts > limit };
}

export async function logApiCall(db, entry) {
  try {
    await db.asService(async (tx) => {
      await tx.query(
        `insert into api_request_log (key_id, tenant_id, method, path, status, ip, duration_ms, error_code)
         values ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [entry.keyId ?? null, entry.tenantId ?? null, entry.method, String(entry.path).slice(0, 300), entry.status,
          entry.ip ? String(entry.ip).slice(0, 64) : null, entry.durationMs ?? null, entry.errorCode ?? null]);
      if (entry.keyId) {
        await tx.query('update api_keys set last_used_at = app.now(), last_used_ip = $2 where id = $1', [entry.keyId, entry.ip ? String(entry.ip).slice(0, 64) : null]);
      }
    }, 'api-log');
  } catch (err) {
    console.error('[relanceo] journal API indisponible', err?.message);
  }
}
