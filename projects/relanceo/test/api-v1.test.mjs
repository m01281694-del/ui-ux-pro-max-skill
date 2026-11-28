// API REST v1 : clés d'API, portées, sécurité, limitation, journal, OpenAPI et CHAQUE route v1.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startEnv } from './helpers.mjs';
import { hashKey } from '../src/apikeys.js';
import { V1_ROUTES } from '../src/http/v1.js';

let env;
let A; // Business (propriétaire)
let B; // autre entreprise
let S; // Starter
const keys = {};
const tested = new Set();

const v1 = (key, method, path, body, headers = {}) => {
  tested.add(`${method} ${path.replace(/[0-9a-f-]{36}/g, ':id').replace(/\?.*$/, '')}`);
  return env.api(key, method, `/api/v1${path}`, body, headers);
};
const membershipId = async (t, userId) => (await env.db.asService((tx) => tx.one('select id from memberships where tenant_id = $1 and user_id = $2', [t.tenantId, userId]))).id;
async function mkKey(t, scope, extra = {}) {
  const r = await t.call('POST', '/api/api-keys', { name: `Clé ${scope}`, scope, ...extra });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return r.body;
}

before(async () => {
  env = await startEnv();
  A = await env.tenant('business', { name: 'Entreprise A' });
  B = await env.tenant('business', { name: 'Entreprise B' });
  S = await env.tenant('starter', { name: 'Entreprise Starter' });
  for (const scope of ['read', 'write', 'admin']) keys[scope] = (await mkKey(A, scope)).key;
});
after(() => env.close());

test('Création : clé montrée une seule fois, seule l\'empreinte est stockée', async () => {
  const created = await mkKey(A, 'read', { expires_in_days: 30 });
  assert.match(created.key, /^rk_live_[A-Za-z0-9]{12}_[A-Za-z0-9_-]{43}$/);
  assert.ok(created.expires_at);
  const list = await A.call('GET', '/api/api-keys');
  assert.equal(list.status, 200);
  const row = list.body.find((k) => k.id === created.id);
  assert.ok(row && row.prefix === created.key.slice(0, 20));
  assert.ok(!JSON.stringify(list.body).includes(created.key), 'la liste ne contient jamais la clé');
  assert.ok(!('key_hash' in row) && !('key' in row));
  const stored = await env.db.asService((tx) => tx.one('select key_hash from api_keys where id = $1', [created.id]));
  assert.equal(stored.key_hash, hashKey(created.key));
  const dump = await env.db.asService((tx) => tx.query('select * from api_keys'));
  assert.ok(!JSON.stringify(dump).includes(created.key), 'aucune clé en clair en base');
});

test('Création : validation et réservée au propriétaire / administrateurs', async () => {
  assert.equal((await A.call('POST', '/api/api-keys', { name: '', scope: 'read' })).status, 400);
  assert.equal((await A.call('POST', '/api/api-keys', { name: 'x', scope: 'root' })).status, 400);
  assert.equal((await A.call('POST', '/api/api-keys', { name: 'x', scope: 'read', expires_in_days: 0 })).status, 400);
  const member = await env.addMember(A, 'member');
  const r = await member.call('POST', '/api/api-keys', { name: 'membre', scope: 'read' });
  assert.equal(r.status, 403);
  assert.equal(r.body.error.code, 'forbidden_role');
  assert.equal((await member.call('GET', '/api/api-keys')).status, 403);
  const adminM = await env.addMember(A, 'admin');
  assert.equal((await adminM.call('POST', '/api/api-keys', { name: 'admin', scope: 'read' })).status, 201);
});

test('Authentification : absente, mal formée, inconnue, jeton de session ou cookie refusés', async () => {
  const noKey = await env.api(null, 'GET', '/api/v1/customers');
  assert.equal(noKey.status, 401);
  assert.equal(noKey.body.error.code, 'unauthenticated');
  assert.equal((await env.api('n-importe-quoi', 'GET', '/api/v1/customers')).body.error.code, 'invalid_api_key');
  const forged = `rk_live_AAAAAAAAAAAA_${'A'.repeat(43)}`;
  assert.equal((await env.api(forged, 'GET', '/api/v1/customers')).status, 401);
  assert.equal((await env.api(A.token, 'GET', '/api/v1/customers')).status, 401, 'un jeton de session ne vaut pas clé d\'API');
  const cookie = await env.api(null, 'GET', '/api/v1/customers', undefined, { Cookie: `relanceo_session=${A.token}` });
  assert.equal(cookie.status, 401, 'les cookies sont ignorés sur /api/v1');
  // Une clé d'API ne donne pas accès aux routes internes (ni à la gestion des clés).
  assert.equal((await env.api(keys.admin, 'GET', '/api/customers')).status, 401);
  assert.equal((await env.api(keys.admin, 'POST', '/api/api-keys', { name: 'x', scope: 'admin' })).status, 401);
});

test('Portées : read < write < admin', async () => {
  const r = await v1(keys.read, 'POST', '/customers', { name: 'Interdit' });
  assert.equal(r.status, 403);
  assert.equal(r.body.error.code, 'insufficient_scope');
  assert.equal(r.body.error.required_scope, 'write');
  assert.equal((await v1(keys.write, 'GET', '/export')).body.error.code, 'insufficient_scope');
  assert.equal((await v1(keys.write, 'POST', '/team/invitations', { email: 'x@example.test', role: 'member' })).status, 403);
  assert.equal((await v1(keys.admin, 'GET', '/export')).status, 200);
});

test('Droits du créateur, de l\'offre et isolation entre entreprises', async () => {
  const sKey = (await mkKey(S, 'admin')).key;
  const adv = await v1(sKey, 'GET', '/stats/advanced');
  assert.equal(adv.status, 403);
  assert.equal(adv.body.error.code, 'plan_required', 'une clé admin n\'ouvre pas une fonctionnalité hors offre');
  const bCustomer = (await B.call('POST', '/api/customers', { name: 'Secret B' })).body;
  assert.equal((await v1(keys.admin, 'GET', `/customers/${bCustomer.id}`)).status, 404);
  assert.ok(!(await v1(keys.admin, 'GET', '/customers')).body.some((c) => c.id === bCustomer.id));
  const bReq = (await B.call('POST', '/api/requests', { subject: 'Confidentiel B' })).body;
  assert.equal((await v1(keys.admin, 'PATCH', `/requests/${bReq.id}`, { status: 'closed' })).status, 404);
  assert.equal((await v1(keys.admin, 'GET', '/customers', undefined, { 'X-Tenant-Id': B.tenantId })).status, 200, 'X-Tenant-Id ignoré : la clé fixe l\'entreprise');
  assert.ok(!(await v1(keys.admin, 'GET', '/customers', undefined, { 'X-Tenant-Id': B.tenantId })).body.some((c) => c.id === bCustomer.id));
});

test('Toutes les routes v1 fonctionnent (parcours complet avec une clé admin, offre Business)', async () => {
  const k = keys.admin;
  const ok = (r, s = 200) => { assert.equal(r.status, s, JSON.stringify(r.body)); return r.body; };
  const me = ok(await v1(k, 'GET', '/me'));
  assert.equal(me.key.scope, 'admin');
  assert.equal(me.tenant_id, A.tenantId);
  ok(await v1(k, 'GET', '/entitlements'));
  ok(await v1(k, 'GET', '/usage'));
  ok(await v1(k, 'GET', '/notifications'));
  ok(await v1(k, 'GET', '/billing'));

  const c = ok(await v1(k, 'POST', '/customers', { name: 'Client API', email: 'api@example.test' }), 201);
  ok(await v1(k, 'POST', '/customers/import', { csv: 'nom,email\nImporté API,imp@example.test\n' }));
  ok(await v1(k, 'GET', '/customers'));
  assert.equal(ok(await v1(k, 'GET', `/customers/${c.id}`)).name, 'Client API');
  assert.equal(ok(await v1(k, 'PATCH', `/customers/${c.id}`, { phone: '0600000000' })).phone, '0600000000');

  const q = ok(await v1(k, 'POST', '/requests', { subject: 'Devis via API', customer_id: c.id, body: 'Bonjour' }, { 'Idempotency-Key': 'api-1' }), 201);
  const replay = await v1(k, 'POST', '/requests', { subject: 'Devis via API', customer_id: c.id }, { 'Idempotency-Key': 'api-1' });
  assert.equal(replay.status, 200);
  assert.equal(replay.body.id, q.id);
  ok(await v1(k, 'GET', '/requests?status=new'));
  ok(await v1(k, 'GET', `/requests/${q.id}`));
  ok(await v1(k, 'PATCH', `/requests/${q.id}`, { status: 'in_progress', priority: 'high' }));
  ok(await v1(k, 'GET', `/requests/${q.id}/history`));
  ok(await v1(k, 'POST', `/requests/${q.id}/messages`, { direction: 'outbound', body: 'Appel passé' }), 201);
  const rem = ok(await v1(k, 'POST', `/requests/${q.id}/reminders`, { due_at: '2030-01-01T09:00:00Z', note: 'Rappeler' }), 201);
  ok(await v1(k, 'GET', '/reminders?due=1'));
  ok(await v1(k, 'PATCH', `/reminders/${rem.id}`, { done: true }));
  ok(await v1(k, 'GET', '/stats/basic'));
  ok(await v1(k, 'GET', '/stats/advanced'));
  for (const ai of ['summary', 'classify', 'suggest-reply']) ok(await v1(k, 'POST', `/requests/${q.id}/ai/${ai}`, undefined, { 'Idempotency-Key': `ai-${ai}` }));

  const tpl = ok(await v1(k, 'POST', '/templates', { name: 'Relance', subject: 'Votre devis', body: 'Bonjour {{prenom}}' }), 201);
  ok(await v1(k, 'GET', '/templates'));
  ok(await v1(k, 'PATCH', `/templates/${tpl.id}`, { name: 'Relance devis' }));
  ok(await v1(k, 'POST', `/templates/${tpl.id}/approve`));

  const rule = ok(await v1(k, 'POST', '/automations', { name: 'Relance 48 h', template_id: tpl.id, delay_hours: 48, max_attempts: 2, conditions: { statuses: ['waiting_customer'] } }), 201);
  ok(await v1(k, 'PATCH', `/automations/${rule.id}`, { max_attempts: 3 }));
  ok(await v1(k, 'POST', `/automations/${rule.id}/activate`, { confirm_authorization: true }));
  ok(await v1(k, 'POST', `/automations/${rule.id}/pause`));
  ok(await v1(k, 'POST', '/automations/pause-all', { paused: true }));
  ok(await v1(k, 'POST', '/automations/pause-all', { paused: false }));
  ok(await v1(k, 'GET', '/automations'));
  ok(await v1(k, 'GET', '/automations/jobs'));

  const team = ok(await v1(k, 'GET', '/team'));
  assert.ok(team);
  const inv = ok(await v1(k, 'POST', '/team/invitations', { email: `inv-${Date.now()}@example.test`, role: 'member' }), 201);
  ok(await v1(k, 'POST', `/team/invitations/${inv.id ?? inv.invitation_id}/revoke`));
  const m = await env.addMember(A, 'member');
  const mid = await membershipId(A, m.userId);
  ok(await v1(k, 'PATCH', `/team/${mid}`, { role: 'admin' }));
  // Réactivation : réservée aux membres suspendus pour dépassement de places (comportement existant).
  await env.db.asService((tx) => tx.query(`update memberships set status = 'suspended_over_limit' where id = $1`, [mid]));
  ok(await v1(k, 'POST', `/team/${mid}/reactivate`));
  ok(await v1(k, 'PATCH', `/team/${mid}`, { status: 'removed' }));
  const exp = ok(await v1(k, 'GET', '/export'));
  assert.ok(exp.customers.some((x) => x.id === c.id));

  const all = V1_ROUTES.map((r) => `${r.method} ${r.path}`);
  const missing = all.filter((r) => !tested.has(r));
  assert.deepEqual(missing, [], 'chaque route v1 a été appelée avec succès');
});

test('Révocation, expiration et départ du créateur rendent la clé inutilisable', async () => {
  const c = await mkKey(A, 'read');
  assert.equal((await env.api(c.key, 'GET', '/api/v1/me')).status, 200);
  assert.equal((await A.call('POST', `/api/api-keys/${c.id}/revoke`)).status, 200);
  const r = await env.api(c.key, 'GET', '/api/v1/me');
  assert.equal(r.status, 401);
  assert.equal(r.body.error.code, 'invalid_api_key');
  assert.equal((await B.call('POST', `/api/api-keys/${c.id}/revoke`)).status, 404, 'B ne peut pas révoquer une clé de A');

  const e = await mkKey(A, 'read', { expires_in_days: 1 });
  await env.db.asService((tx) => tx.query(`update api_keys set expires_at = app.now() - interval '1 minute' where id = $1`, [e.id]));
  assert.equal((await env.api(e.key, 'GET', '/api/v1/me')).status, 401);

  const adminM = await env.addMember(A, 'admin');
  const k = (await mkKey(adminM, 'write')).key;
  assert.equal((await env.api(k, 'GET', '/api/v1/customers')).status, 200);
  assert.equal((await A.call('PATCH', `/api/team/${await membershipId(A, adminM.userId)}`, { status: 'removed' })).status, 200);
  assert.equal((await env.api(k, 'GET', '/api/v1/customers')).status, 401, 'membre retiré : sa clé ne fonctionne plus');
});

test('Journal d\'activité et dernière utilisation', async () => {
  const c = await mkKey(A, 'read');
  await env.api(c.key, 'GET', '/api/v1/customers');
  await env.api(c.key, 'POST', '/api/v1/customers', { name: 'x' });
  const log = await A.call('GET', `/api/api-keys/${c.id}/activity`);
  assert.equal(log.status, 200);
  assert.deepEqual(log.body.map((l) => [l.method, l.path, l.status, l.error_code]), [
    ['POST', '/api/v1/customers', 403, 'insufficient_scope'],
    ['GET', '/api/v1/customers', 200, null],
  ]);
  const row = (await A.call('GET', '/api/api-keys')).body.find((k) => k.id === c.id);
  assert.ok(row.last_used_at);
  assert.equal((await B.call('GET', `/api/api-keys/${c.id}/activity`)).status, 404);
  const anon = await env.db.asService((tx) => tx.one(`select count(*)::int as n from api_request_log where key_id is null and status = 401`));
  assert.ok(anon.n > 0, 'les tentatives sans clé valide sont journalisées');
});

test('Sécurité : tables des clés inaccessibles au rôle applicatif, routes et corps invalides', async () => {
  await assert.rejects(env.db.asUser(A.userId, (tx) => tx.query('select * from api_keys')), /permission denied/);
  await assert.rejects(env.db.asUser(A.userId, (tx) => tx.query('select * from api_request_log')), /permission denied/);
  assert.equal((await v1(keys.admin, 'GET', '/inexistante')).status, 404);
  assert.equal((await env.api(keys.admin, 'DELETE', '/api/v1/customers')).status, 405);
  assert.equal((await env.api(keys.write, 'POST', '/api/v1/customers', 'pas du json')).status, 400);
  assert.equal((await env.api(keys.write, 'POST', '/api/v1/customers', 'x', { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await env.api(keys.read, 'GET', '/api/v1/customers/pas-un-uuid')).status, 404);
  const injected = await env.api(keys.read, 'GET', `/api/v1/requests?status=${encodeURIComponent("new' or 1=1 --")}`);
  assert.equal(injected.status, 200);
});

test('OpenAPI : document public, valide et complet', async () => {
  const r = await env.api(null, 'GET', '/api/v1/openapi.json');
  assert.equal(r.status, 200);
  assert.equal(r.body.openapi, '3.1.0');
  assert.equal(r.body.components.securitySchemes.apiKey.scheme, 'bearer');
  for (const route of V1_ROUTES) {
    const p = `/api/v1${route.path.replace(/:([a-z_]+)/g, '{$1}')}`;
    const op = r.body.paths[p]?.[route.method.toLowerCase()];
    assert.ok(op, `${route.method} ${p} documentée`);
    assert.equal(op['x-scope'], route.scope);
  }
});

test('Limitation : 429 au-delà de la limite par minute, en-têtes renseignés', async () => {
  const env2 = await startEnv({ env: { API_RATE_LIMIT_PER_MINUTE: '3' } });
  try {
    const t = await env2.tenant('starter');
    const key = (await t.call('POST', '/api/api-keys', { name: 'limite', scope: 'read' })).body.key;
    const res = [];
    for (let i = 0; i < 4; i++) {
      const r = await fetch(`${env2.base}/api/v1/customers`, { headers: { Authorization: `Bearer ${key}` } });
      res.push({ status: r.status, limit: r.headers.get('x-ratelimit-limit'), remaining: r.headers.get('x-ratelimit-remaining'), retry: r.headers.get('retry-after') });
    }
    assert.deepEqual(res.map((r) => r.status), [200, 200, 200, 429]);
    assert.equal(res[0].limit, '3');
    assert.equal(res[0].remaining, '2');
    assert.ok(Number(res[3].retry) >= 1);
    const other = (await t.call('POST', '/api/api-keys', { name: 'autre', scope: 'read' })).body.key;
    assert.equal((await env2.api(other, 'GET', '/api/v1/customers')).status, 200, 'la limite est propre à chaque clé');
  } finally {
    await env2.close();
  }
});
