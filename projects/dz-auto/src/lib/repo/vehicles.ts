import crypto from "node:crypto";
import type { Db } from "../db/client";
import { slugify } from "../format";
import type { CatalogueFilters, VehicleInput } from "../validation/schemas";
import { PAGE_SIZE, type SpinFrame, type Vehicle, type VehicleImage, type VehicleListItem, type VehicleWithImages } from "../vehicles/constants";

const IMAGE_JSON = `json_build_object('id', i.id, 'vehicle_id', i.vehicle_id, 'storage_key', i.storage_key, 'image_url', i.image_url,
  'url_md', i.url_md, 'url_sm', i.url_sm, 'width', i.width, 'height', i.height, 'blur', i.blur, 'alt', i.alt,
  'position', i.position, 'is_primary', i.is_primary)`;

const LIST_SELECT = `SELECT v.*,
  (SELECT ${IMAGE_JSON} FROM vehicle_images i WHERE i.vehicle_id = v.id ORDER BY i.is_primary DESC, i.position ASC LIMIT 1) AS primary_image,
  (SELECT count(*)::int FROM vehicle_images i WHERE i.vehicle_id = v.id) AS image_count,
  (SELECT count(*)::int FROM vehicle_spin_frames f WHERE f.vehicle_id = v.id) AS spin_count
  FROM vehicles v`;

function normalize<T extends Vehicle>(row: T): T {
  return {
    ...row,
    specifications: Array.isArray(row.specifications) ? row.specifications : [],
    year: row.year === null ? null : Number(row.year),
    price: row.price === null ? null : Number(row.price),
    mileage: row.mileage === null ? null : Number(row.mileage),
  };
}

export function buildSlug(input: Pick<VehicleInput, "brand" | "model" | "version" | "year">): string {
  const base = slugify([input.brand, input.model, input.version, input.year].filter(Boolean).join(" ")) || "vehicule";
  return `${base.slice(0, 70)}-${crypto.randomBytes(3).toString("hex")}`;
}

/* ------------------------------------------------------------------ public */

export interface CatalogueResult {
  items: VehicleListItem[];
  total: number;
  page: number;
  pageCount: number;
}

/** Construit la clause WHERE du catalogue public. Toutes les valeurs passent en paramètres SQL. */
export function buildCatalogueWhere(f: Partial<CatalogueFilters>) {
  const where: string[] = ["v.published = true"];
  const params: unknown[] = [];
  const p = (value: unknown) => {
    params.push(value);
    return `$${params.length}`;
  };

  if (f.availability && f.availability.length) where.push(`v.status = ANY(${p(f.availability)}::text[])`);
  else where.push(`v.status IN ('available','reserved')`);

  if (f.q) {
    const terms = f.q.split(/\s+/).filter(Boolean).slice(0, 6);
    for (const t of terms) {
      const ph = p(`%${t.replace(/[\\%_]/g, (m) => `\\${m}`)}%`);
      where.push(`(v.brand ILIKE ${ph} OR v.model ILIKE ${ph} OR coalesce(v.version,'') ILIKE ${ph} OR coalesce(v.engine,'') ILIKE ${ph})`);
    }
  }
  if (f.brand) where.push(`lower(v.brand) = lower(${p(f.brand)})`);
  if (f.model) where.push(`lower(v.model) = lower(${p(f.model)})`);
  if (f.priceMin !== undefined) where.push(`v.price >= ${p(f.priceMin)}`);
  if (f.priceMax !== undefined) where.push(`v.price <= ${p(f.priceMax)}`);
  if (f.kmMax !== undefined) where.push(`v.mileage <= ${p(f.kmMax)}`);
  if (f.yearMin !== undefined) where.push(`v.year >= ${p(f.yearMin)}`);
  if (f.yearMax !== undefined) where.push(`v.year <= ${p(f.yearMax)}`);
  if (f.fuel && f.fuel.length) where.push(`v.fuel = ANY(${p(f.fuel)}::text[])`);
  if (f.transmission && f.transmission.length) where.push(`v.transmission = ANY(${p(f.transmission)}::text[])`);
  return { where: where.join(" AND "), params };
}

const ORDER: Record<string, string> = {
  recent: "v.featured DESC, v.created_at DESC",
  price_asc: "v.price ASC NULLS LAST, v.created_at DESC",
  price_desc: "v.price DESC NULLS LAST, v.created_at DESC",
  year_desc: "v.year DESC NULLS LAST, v.created_at DESC",
  year_asc: "v.year ASC NULLS LAST, v.created_at DESC",
  km_asc: "v.mileage ASC NULLS LAST, v.created_at DESC",
};

export async function searchCatalogue(db: Db, f: CatalogueFilters, pageSize = PAGE_SIZE): Promise<CatalogueResult> {
  const { where, params } = buildCatalogueWhere(f);
  const countRes = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM vehicles v WHERE ${where}`, params);
  const total = Number(countRes.rows[0]?.n ?? 0);
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, f.page ?? 1), pageCount);
  const order = ORDER[f.sort ?? "recent"] ?? ORDER.recent;
  const { rows } = await db.query<VehicleListItem>(
    `${LIST_SELECT} WHERE ${where} ORDER BY ${order} LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`,
    params,
  );
  return { items: rows.map(normalize), total, page, pageCount };
}

export interface CatalogueFacets {
  brands: { brand: string; count: number }[];
  models: { model: string; count: number }[];
  fuels: string[];
  transmissions: string[];
  statuses: string[];
  price: { min: number | null; max: number | null };
  year: { min: number | null; max: number | null };
  mileage: { min: number | null; max: number | null };
  total: number;
}

/** Valeurs disponibles pour les filtres, calculées sur les véhicules publiés. */
export async function getCatalogueFacets(db: Db, brand?: string): Promise<CatalogueFacets> {
  const base = "FROM vehicles v WHERE v.published = true";
  const [brands, models, misc] = await Promise.all([
    db.query<{ brand: string; count: number }>(
      `SELECT min(v.brand) AS brand, count(*)::int AS count ${base} AND v.status <> 'sold' GROUP BY lower(v.brand) ORDER BY lower(v.brand)`,
    ),
    brand
      ? db.query<{ model: string; count: number }>(
          `SELECT min(v.model) AS model, count(*)::int AS count ${base} AND v.status <> 'sold' AND lower(v.brand) = lower($1) GROUP BY lower(v.model) ORDER BY lower(v.model)`,
          [brand],
        )
      : Promise.resolve({ rows: [] as { model: string; count: number }[], rowCount: 0 }),
    db.query<{
      fuels: string[] | null;
      transmissions: string[] | null;
      statuses: string[] | null;
      pmin: number | null;
      pmax: number | null;
      ymin: number | null;
      ymax: number | null;
      kmin: number | null;
      kmax: number | null;
      total: number;
    }>(
      `SELECT array_agg(DISTINCT v.fuel) FILTER (WHERE v.fuel IS NOT NULL) AS fuels,
              array_agg(DISTINCT v.transmission) FILTER (WHERE v.transmission IS NOT NULL) AS transmissions,
              array_agg(DISTINCT v.status) AS statuses,
              min(v.price) AS pmin, max(v.price) AS pmax, min(v.year) AS ymin, max(v.year) AS ymax,
              min(v.mileage) AS kmin, max(v.mileage) AS kmax, count(*)::int AS total ${base}`,
    ),
  ]);
  const m = misc.rows[0];
  const num = (x: unknown) => (x === null || x === undefined ? null : Number(x));
  return {
    brands: brands.rows.map((r) => ({ brand: r.brand, count: Number(r.count) })),
    models: models.rows.map((r) => ({ model: r.model, count: Number(r.count) })),
    fuels: m?.fuels ?? [],
    transmissions: m?.transmissions ?? [],
    statuses: m?.statuses ?? [],
    price: { min: num(m?.pmin), max: num(m?.pmax) },
    year: { min: num(m?.ymin), max: num(m?.ymax) },
    mileage: { min: num(m?.kmin), max: num(m?.kmax) },
    total: Number(m?.total ?? 0),
  };
}

export async function getPublicVehicleBySlug(db: Db, slug: string, includeDrafts = false): Promise<VehicleWithImages | null> {
  const { rows } = await db.query<Vehicle>(`SELECT * FROM vehicles WHERE slug = $1${includeDrafts ? "" : " AND published = true"}`, [slug]);
  if (!rows[0]) return null;
  const [images, spin] = await Promise.all([listImages(db, rows[0].id), listSpinFrames(db, rows[0].id)]);
  return { ...normalize(rows[0]), images, spin };
}

export async function getHomeVehicles(db: Db, limit = 6): Promise<VehicleListItem[]> {
  const { rows } = await db.query<VehicleListItem>(
    `${LIST_SELECT} WHERE v.published = true AND v.status IN ('available','reserved')
     ORDER BY v.featured DESC, (v.status = 'available') DESC, v.created_at DESC LIMIT $1`,
    [limit],
  );
  return rows.map(normalize);
}

export async function getRelatedVehicles(db: Db, v: Vehicle, limit = 3): Promise<VehicleListItem[]> {
  const { rows } = await db.query<VehicleListItem>(
    `${LIST_SELECT} WHERE v.published = true AND v.status IN ('available','reserved') AND v.id <> $1
     ORDER BY (lower(v.brand) = lower($2)) DESC, (v.status = 'available') DESC, v.created_at DESC LIMIT $3`,
    [v.id, v.brand, limit],
  );
  return rows.map(normalize);
}

export async function listPublicSlugs(db: Db) {
  const { rows } = await db.query<{ slug: string; updated_at: Date }>(
    "SELECT slug, updated_at FROM vehicles WHERE published = true AND status <> 'sold' ORDER BY updated_at DESC",
  );
  return rows;
}

/* ------------------------------------------------------------------- admin */

export async function listAllVehicles(db: Db, opts: { q?: string; status?: string; published?: string } = {}): Promise<VehicleListItem[]> {
  const where: string[] = [];
  const params: unknown[] = [];
  if (opts.q) {
    params.push(`%${opts.q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`);
    where.push(`(v.brand ILIKE $${params.length} OR v.model ILIKE $${params.length} OR coalesce(v.version,'') ILIKE $${params.length})`);
  }
  if (opts.status && ["available", "reserved", "sold"].includes(opts.status)) {
    params.push(opts.status);
    where.push(`v.status = $${params.length}`);
  }
  if (opts.published === "yes") where.push("v.published = true");
  if (opts.published === "no") where.push("v.published = false");
  const { rows } = await db.query<VehicleListItem>(
    `${LIST_SELECT} ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY v.updated_at DESC`,
    params,
  );
  return rows.map(normalize);
}

export async function getVehicleById(db: Db, id: string): Promise<VehicleWithImages | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { rows } = await db.query<Vehicle>("SELECT * FROM vehicles WHERE id = $1", [id]);
  if (!rows[0]) return null;
  const [images, spin] = await Promise.all([listImages(db, id), listSpinFrames(db, id)]);
  return { ...normalize(rows[0]), images, spin };
}

const COLUMNS = ["brand", "model", "version", "year", "price", "mileage", "fuel", "transmission", "power_hp", "engine", "body_type", "color", "doors", "seats", "description", "status", "published", "featured"] as const;

export async function createVehicle(db: Db, input: VehicleInput): Promise<Vehicle> {
  const values = COLUMNS.map((c) => input[c]);
  const placeholders = COLUMNS.map((_, i) => `$${i + 1}`);
  const { rows } = await db.query<Vehicle>(
    `INSERT INTO vehicles (${COLUMNS.join(", ")}, specifications, slug, sold_at)
     VALUES (${placeholders.join(", ")}, $${COLUMNS.length + 1}::jsonb, $${COLUMNS.length + 2}, ${input.status === "sold" ? "now()" : "NULL"})
     RETURNING *`,
    [...values, JSON.stringify(input.specifications), buildSlug(input)],
  );
  return normalize(rows[0]);
}

export async function updateVehicle(db: Db, id: string, input: VehicleInput): Promise<Vehicle | null> {
  const sets = COLUMNS.map((c, i) => `${c} = $${i + 2}`);
  const { rows } = await db.query<Vehicle>(
    `UPDATE vehicles SET ${sets.join(", ")}, specifications = $${COLUMNS.length + 2}::jsonb, updated_at = now(),
       sold_at = CASE WHEN $${COLUMNS.indexOf("status") + 2} = 'sold' THEN coalesce(sold_at, now()) ELSE NULL END
     WHERE id = $1 RETURNING *`,
    [id, ...COLUMNS.map((c) => input[c]), JSON.stringify(input.specifications)],
  );
  return rows[0] ? normalize(rows[0]) : null;
}

export async function setVehicleStatus(db: Db, id: string, status: "available" | "reserved" | "sold") {
  const { rowCount } = await db.query(
    `UPDATE vehicles SET status = $2, updated_at = now(), sold_at = CASE WHEN $2 = 'sold' THEN coalesce(sold_at, now()) ELSE NULL END WHERE id = $1`,
    [id, status],
  );
  return rowCount > 0;
}

export async function setVehiclePublished(db: Db, id: string, published: boolean) {
  const { rowCount } = await db.query("UPDATE vehicles SET published = $2, updated_at = now() WHERE id = $1", [id, published]);
  return rowCount > 0;
}

/** Supprime le véhicule et renvoie les clés de stockage des photos à effacer. */
export async function deleteVehicle(db: Db, id: string): Promise<{ deleted: boolean; storageKeys: string[] }> {
  return db.transaction(async (tx) => {
    const { rows } = await tx.query<{ storage_key: string }>(
      "SELECT storage_key FROM vehicle_images WHERE vehicle_id = $1 UNION ALL SELECT storage_key FROM vehicle_spin_frames WHERE vehicle_id = $1",
      [id],
    );
    const res = await tx.query("DELETE FROM vehicles WHERE id = $1", [id]);
    return { deleted: res.rowCount > 0, storageKeys: rows.map((r) => r.storage_key) };
  });
}

export async function vehicleStats(db: Db) {
  const { rows } = await db.query<{ total: number; available: number; reserved: number; sold: number; published: number; drafts: number; online: number }>(
    `SELECT count(*)::int AS total,
            count(*) FILTER (WHERE status = 'available')::int AS available,
            count(*) FILTER (WHERE status = 'reserved')::int AS reserved,
            count(*) FILTER (WHERE status = 'sold')::int AS sold,
            count(*) FILTER (WHERE published)::int AS published,
            count(*) FILTER (WHERE NOT published)::int AS drafts,
            count(*) FILTER (WHERE published AND status IN ('available','reserved'))::int AS online
     FROM vehicles`,
  );
  return rows[0];
}

/* ------------------------------------------------------------------ images */

export async function listImages(db: Db, vehicleId: string): Promise<VehicleImage[]> {
  const { rows } = await db.query<VehicleImage>(
    "SELECT * FROM vehicle_images WHERE vehicle_id = $1 ORDER BY is_primary DESC, position ASC, created_at ASC",
    [vehicleId],
  );
  return rows;
}

export async function addImage(
  db: Db,
  img: Omit<VehicleImage, "id" | "position" | "is_primary"> & { id?: string },
): Promise<VehicleImage> {
  return db.transaction(async (tx) => {
    const { rows: meta } = await tx.query<{ n: number; maxpos: number | null }>(
      "SELECT count(*)::int AS n, max(position) AS maxpos FROM vehicle_images WHERE vehicle_id = $1",
      [img.vehicle_id],
    );
    const isFirst = Number(meta[0].n) === 0;
    const position = meta[0].maxpos === null ? 0 : Number(meta[0].maxpos) + 1;
    const { rows } = await tx.query<VehicleImage>(
      `INSERT INTO vehicle_images (id, vehicle_id, storage_key, image_url, url_md, url_sm, width, height, blur, alt, position, is_primary)
       VALUES (coalesce($1::uuid, gen_random_uuid()), $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING *`,
      [img.id ?? null, img.vehicle_id, img.storage_key, img.image_url, img.url_md, img.url_sm, img.width, img.height, img.blur, img.alt, position, isFirst],
    );
    await tx.query("UPDATE vehicles SET updated_at = now() WHERE id = $1", [img.vehicle_id]);
    return rows[0];
  });
}

export async function countImages(db: Db, vehicleId: string) {
  const { rows } = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM vehicle_images WHERE vehicle_id = $1", [vehicleId]);
  return Number(rows[0]?.n ?? 0);
}

export async function setPrimaryImage(db: Db, vehicleId: string, imageId: string) {
  return db.transaction(async (tx) => {
    const { rowCount } = await tx.query("SELECT 1 FROM vehicle_images WHERE id = $1 AND vehicle_id = $2", [imageId, vehicleId]);
    if (!rowCount) return false;
    await tx.query("UPDATE vehicle_images SET is_primary = false WHERE vehicle_id = $1 AND is_primary", [vehicleId]);
    await tx.query("UPDATE vehicle_images SET is_primary = true WHERE id = $1", [imageId]);
    await tx.query("UPDATE vehicles SET updated_at = now() WHERE id = $1", [vehicleId]);
    return true;
  });
}

/** Déplace une image d'un cran (direction -1 = avant, +1 = après). */
export async function moveImage(db: Db, vehicleId: string, imageId: string, direction: -1 | 1) {
  return db.transaction(async (tx) => {
    const { rows } = await tx.query<{ id: string; position: number }>(
      "SELECT id, position FROM vehicle_images WHERE vehicle_id = $1 ORDER BY position ASC, created_at ASC",
      [vehicleId],
    );
    const idx = rows.findIndex((r) => r.id === imageId);
    const target = idx + direction;
    if (idx === -1 || target < 0 || target >= rows.length) return false;
    const order = rows.map((r) => r.id);
    [order[idx], order[target]] = [order[target], order[idx]];
    for (let i = 0; i < order.length; i++) await tx.query("UPDATE vehicle_images SET position = $2 WHERE id = $1", [order[i], i]);
    return true;
  });
}

export async function updateImageAlt(db: Db, vehicleId: string, imageId: string, alt: string | null) {
  const { rowCount } = await db.query("UPDATE vehicle_images SET alt = $3 WHERE id = $1 AND vehicle_id = $2", [imageId, vehicleId, alt]);
  return rowCount > 0;
}

/** Supprime une image ; si c'était la principale, la suivante devient principale. Renvoie la clé de stockage. */
export async function deleteImage(db: Db, vehicleId: string, imageId: string): Promise<string | null> {
  return db.transaction(async (tx) => {
    const { rows } = await tx.query<{ storage_key: string; is_primary: boolean }>(
      "DELETE FROM vehicle_images WHERE id = $1 AND vehicle_id = $2 RETURNING storage_key, is_primary",
      [imageId, vehicleId],
    );
    if (!rows[0]) return null;
    if (rows[0].is_primary) {
      await tx.query(
        `UPDATE vehicle_images SET is_primary = true WHERE id = (
           SELECT id FROM vehicle_images WHERE vehicle_id = $1 ORDER BY position ASC, created_at ASC LIMIT 1)`,
        [vehicleId],
      );
    }
    await tx.query("UPDATE vehicles SET updated_at = now() WHERE id = $1", [vehicleId]);
    return rows[0].storage_key;
  });
}

export async function allStorageKeys(db: Db): Promise<Set<string>> {
  const { rows } = await db.query<{ storage_key: string }>("SELECT storage_key FROM vehicle_images UNION ALL SELECT storage_key FROM vehicle_spin_frames");
  return new Set(rows.map((r) => r.storage_key));
}

/* ------------------------------------------------------------- vue 360° */

export async function listSpinFrames(db: Db, vehicleId: string): Promise<SpinFrame[]> {
  const { rows } = await db.query<SpinFrame>(
    "SELECT id, vehicle_id, storage_key, url_lg, url_md, url_sm, width, height, position FROM vehicle_spin_frames WHERE vehicle_id = $1 ORDER BY position ASC, created_at ASC",
    [vehicleId],
  );
  return rows;
}

export async function countSpinFrames(db: Db, vehicleId: string) {
  const { rows } = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM vehicle_spin_frames WHERE vehicle_id = $1", [vehicleId]);
  return rows[0].n;
}

/** Ajoute une image à la fin de la séquence (l'ordre d'envoi est l'ordre de rotation). */
export async function addSpinFrame(db: Db, f: Omit<SpinFrame, "id" | "position">): Promise<SpinFrame> {
  return db.transaction(async (tx) => {
    const { rows: m } = await tx.query<{ maxpos: number | null }>("SELECT max(position) AS maxpos FROM vehicle_spin_frames WHERE vehicle_id = $1", [f.vehicle_id]);
    const position = m[0].maxpos === null ? 0 : Number(m[0].maxpos) + 1;
    const { rows } = await tx.query<SpinFrame>(
      `INSERT INTO vehicle_spin_frames (vehicle_id, storage_key, url_lg, url_md, url_sm, width, height, position)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING id, vehicle_id, storage_key, url_lg, url_md, url_sm, width, height, position`,
      [f.vehicle_id, f.storage_key, f.url_lg, f.url_md, f.url_sm, f.width, f.height, position],
    );
    return rows[0];
  });
}

/** Supprime toute la séquence 360° d'un véhicule et renvoie les clés de stockage à effacer. */
export async function clearSpinFrames(db: Db, vehicleId: string): Promise<string[]> {
  const { rows } = await db.query<{ storage_key: string }>("DELETE FROM vehicle_spin_frames WHERE vehicle_id = $1 RETURNING storage_key", [vehicleId]);
  return rows.map((r) => r.storage_key);
}
