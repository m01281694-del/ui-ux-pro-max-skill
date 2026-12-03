-- DZ AUTO — schéma initial
-- Aucune donnée commerciale n'est insérée par les migrations.

CREATE TABLE IF NOT EXISTS admin_users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text NOT NULL UNIQUE,
  name          text NOT NULL DEFAULT '',
  password_hash text NOT NULL,
  role          text NOT NULL DEFAULT 'admin' CHECK (role IN ('admin')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  last_login_at timestamptz
);

-- L'identifiant de session stocké est le SHA-256 du jeton : un vol de la base ne
-- permet pas de réutiliser une session.
CREATE TABLE IF NOT EXISTS sessions (
  id          text PRIMARY KEY,
  user_id     uuid NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);
CREATE INDEX IF NOT EXISTS sessions_expires_idx ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS vehicles (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug          text NOT NULL UNIQUE,
  brand         text NOT NULL,
  model         text NOT NULL,
  version       text,
  year          integer CHECK (year IS NULL OR (year BETWEEN 1900 AND 2100)),
  price         integer CHECK (price IS NULL OR price >= 0),
  mileage       integer CHECK (mileage IS NULL OR mileage >= 0),
  fuel          text CHECK (fuel IS NULL OR fuel IN ('essence','diesel','hybride','hybride_rechargeable','electrique','gpl','ethanol','autre')),
  transmission  text CHECK (transmission IS NULL OR transmission IN ('manuelle','automatique')),
  power_hp      integer CHECK (power_hp IS NULL OR power_hp > 0),
  engine        text,
  body_type     text,
  color         text,
  doors         integer CHECK (doors IS NULL OR doors BETWEEN 1 AND 9),
  seats         integer CHECK (seats IS NULL OR seats BETWEEN 1 AND 99),
  description   text,
  specifications jsonb NOT NULL DEFAULT '[]'::jsonb,
  status        text NOT NULL DEFAULT 'available' CHECK (status IN ('available','reserved','sold')),
  published     boolean NOT NULL DEFAULT false,
  featured      boolean NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  sold_at       timestamptz
);
CREATE INDEX IF NOT EXISTS vehicles_public_idx ON vehicles(published, status);
CREATE INDEX IF NOT EXISTS vehicles_brand_idx ON vehicles(lower(brand));

CREATE TABLE IF NOT EXISTS vehicle_images (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id  uuid NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  storage_key text NOT NULL,
  image_url   text NOT NULL,
  url_md      text NOT NULL,
  url_sm      text NOT NULL,
  width       integer NOT NULL,
  height      integer NOT NULL,
  blur        text,
  alt         text,
  position    integer NOT NULL DEFAULT 0,
  is_primary  boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS vehicle_images_vehicle_idx ON vehicle_images(vehicle_id, position);
-- Une seule image principale par véhicule.
CREATE UNIQUE INDEX IF NOT EXISTS vehicle_images_primary_uniq ON vehicle_images(vehicle_id) WHERE is_primary;

CREATE TABLE IF NOT EXISTS contact_requests (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id      uuid REFERENCES vehicles(id) ON DELETE SET NULL,
  vehicle_label   text,
  topic           text NOT NULL DEFAULT 'general' CHECK (topic IN ('general','vehicle','sell')),
  name            text NOT NULL,
  email           text NOT NULL,
  phone           text,
  message         text NOT NULL,
  privacy_consent boolean NOT NULL CHECK (privacy_consent),
  consent_at      timestamptz NOT NULL DEFAULT now(),
  status          text NOT NULL DEFAULT 'new' CHECK (status IN ('new','in_progress','closed')),
  notified        boolean NOT NULL DEFAULT false,
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS contact_requests_created_idx ON contact_requests(created_at DESC);

-- Limitation de débit : la clé contient une empreinte HMAC de l'IP, jamais l'IP en clair.
CREATE TABLE IF NOT EXISTS rate_limits (
  key          text PRIMARY KEY,
  window_start timestamptz NOT NULL,
  count        integer NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key        text PRIMARY KEY,
  value      jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
