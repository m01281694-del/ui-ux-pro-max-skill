import fs from "node:fs/promises";
import path from "node:path";

/**
 * Stockage des photos.
 * - BLOB_READ_WRITE_TOKEN défini → Vercel Blob (obligatoire sur Vercel : disque non persistant)
 * - sinon → disque local (STORAGE_DIR, défaut ./storage/uploads), servi par /media/…
 */
export interface MediaStorage {
  kind: "local" | "blob";
  put(key: string, data: Buffer, contentType: string): Promise<string>;
  remove(keys: string[]): Promise<void>;
  listKeys(prefix: string): Promise<string[]>;
}

export const SAFE_KEY = /^[a-z0-9][a-z0-9/_-]*\.(webp)$/;

export function localRoot() {
  return path.resolve(/*turbopackIgnore: true*/ process.env.STORAGE_DIR ?? path.join(process.cwd(), "storage", "uploads"));
}

/** Chemin disque d'une clé, ou null si la clé tente de sortir du dossier. */
export function resolveLocalPath(key: string): string | null {
  if (!SAFE_KEY.test(key) || key.includes("..") || key.includes("//")) return null;
  const root = localRoot();
  const full = path.resolve(root, key);
  return full.startsWith(root + path.sep) ? full : null;
}

const local: MediaStorage = {
  kind: "local",
  async put(key, data) {
    const full = resolveLocalPath(key);
    if (!full) throw new Error("Clé de stockage invalide");
    await fs.mkdir(/*turbopackIgnore: true*/ path.dirname(full), { recursive: true });
    await fs.writeFile(/*turbopackIgnore: true*/ full, data);
    return `/media/${key}`;
  },
  async remove(keys) {
    await Promise.all(
      keys.map(async (k) => {
        const full = resolveLocalPath(k);
        if (full) await fs.rm(/*turbopackIgnore: true*/ full, { force: true });
      }),
    );
  },
  async listKeys(prefix) {
    const root = localRoot();
    const out: string[] = [];
    async function walk(dir: string) {
      let entries: import("node:fs").Dirent[] = [];
      try {
        entries = await fs.readdir(/*turbopackIgnore: true*/ dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const e of entries) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) await walk(full);
        else out.push(path.relative(root, full).split(path.sep).join("/"));
      }
    }
    await walk(path.join(/*turbopackIgnore: true*/ root, prefix));
    return out;
  },
};

const blob: MediaStorage = {
  kind: "blob",
  async put(key, data, contentType) {
    const { put } = await import("@vercel/blob");
    const res = await put(key, data, {
      access: "public",
      contentType,
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 60 * 60 * 24 * 365,
    });
    return res.url;
  },
  async remove(keys) {
    if (!keys.length) return;
    const { del, list } = await import("@vercel/blob");
    // del() accepte des URL ; on retrouve les URL à partir des chemins.
    const urls: string[] = [];
    for (const k of keys) {
      const { blobs } = await list({ prefix: k, limit: 10 });
      for (const b of blobs) if (b.pathname === k) urls.push(b.url);
    }
    if (urls.length) await del(urls);
  },
  async listKeys(prefix) {
    const { list } = await import("@vercel/blob");
    const out: string[] = [];
    let cursor: string | undefined;
    do {
      const res = await list({ prefix, cursor, limit: 1000 });
      out.push(...res.blobs.map((b) => b.pathname));
      cursor = res.hasMore ? res.cursor : undefined;
    } while (cursor);
    return out;
  },
};

export function getStorage(): MediaStorage {
  return process.env.BLOB_READ_WRITE_TOKEN ? blob : local;
}

export const VARIANTS = ["lg", "md", "sm"] as const;
export type Variant = (typeof VARIANTS)[number];

/** Une image = une clé de base + 3 fichiers WebP (lg, md, sm). */
export const variantKey = (base: string, v: Variant) => `${base}-${v}.webp`;
export const allVariantKeys = (base: string) => VARIANTS.map((v) => variantKey(base, v));
