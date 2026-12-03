import type { CatalogueFilters } from "./validation/schemas";

/** Sérialise les filtres du catalogue en query string propre (valeurs vides omises). */
export function catalogueQuery(f: Partial<CatalogueFilters>, overrides: Partial<Record<keyof CatalogueFilters, unknown>> = {}): string {
  const merged = { ...f, ...overrides } as Record<string, unknown>;
  const qs = new URLSearchParams();
  const order: (keyof CatalogueFilters)[] = ["q", "brand", "model", "priceMin", "priceMax", "kmMax", "yearMin", "yearMax", "fuel", "transmission", "availability", "sort", "page"];
  for (const key of order) {
    const v = merged[key];
    if (v === undefined || v === null || v === "") continue;
    if (Array.isArray(v)) {
      if (v.length) qs.set(key, v.join(","));
      continue;
    }
    if (key === "sort" && v === "recent") continue;
    if (key === "page" && Number(v) <= 1) continue;
    qs.set(key, String(v));
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
}
