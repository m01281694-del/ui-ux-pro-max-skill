-- DZ AUTO — séquences 360° (photographies réelles du même véhicule, prises à intervalles réguliers)
-- Une séquence n'est affichée en public qu'à partir de SPIN_MIN_FRAMES images.

CREATE TABLE IF NOT EXISTS vehicle_spin_frames (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id  uuid NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  storage_key text NOT NULL,
  url_lg      text NOT NULL,
  url_md      text NOT NULL,
  url_sm      text NOT NULL,
  width       integer NOT NULL,
  height      integer NOT NULL,
  position    integer NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS vehicle_spin_frames_vehicle_idx ON vehicle_spin_frames(vehicle_id, position);
