-- API REST v1 : clés d'API par entreprise et journal d'activité.
-- Le secret d'une clé n'est JAMAIS stocké : seule son empreinte SHA-256 l'est (la clé contient 256 bits
-- aléatoires, une empreinte rapide suffit et permet la recherche indexée). Le préfixe affiché permet de
-- reconnaître une clé sans la révéler.
-- Tables réservées au serveur (service_role) : aucune politique pour "authenticated", comme les sessions.
create table if not exists api_keys (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  created_by uuid not null references users(id) on delete cascade,
  name text not null check (length(name) between 1 and 80),
  prefix text not null check (length(prefix) between 8 and 40),
  key_hash text not null unique check (length(key_hash) = 64),
  scope text not null check (scope in ('read', 'write', 'admin')),
  expires_at timestamptz,
  last_used_at timestamptz,
  last_used_ip text,
  revoked_at timestamptz,
  revoked_by uuid references users(id) on delete set null,
  created_at timestamptz not null default app.now()
);
create index if not exists api_keys_tenant_idx on api_keys (tenant_id, created_at desc);

create table if not exists api_request_log (
  id bigserial primary key,
  key_id uuid references api_keys(id) on delete cascade,
  tenant_id uuid references tenants(id) on delete cascade,
  method text not null,
  path text not null check (length(path) <= 300),
  status integer not null,
  ip text,
  duration_ms integer,
  error_code text,
  created_at timestamptz not null default app.now()
);
create index if not exists api_request_log_key_idx on api_request_log (key_id, created_at desc);
create index if not exists api_request_log_created_idx on api_request_log (created_at);

alter table api_keys enable row level security;
alter table api_keys force row level security;
alter table api_request_log enable row level security;
alter table api_request_log force row level security;
grant all on api_keys, api_request_log to service_role;
grant usage on sequence api_request_log_id_seq to service_role;
revoke all on api_keys, api_request_log from public;
revoke all on api_keys, api_request_log from authenticated;
