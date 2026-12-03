import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/client";
import { memoryDb } from "./helpers";
import {
  addImage,
  createVehicle,
  deleteImage,
  deleteVehicle,
  getCatalogueFacets,
  getHomeVehicles,
  getPublicVehicleBySlug,
  getRelatedVehicles,
  getVehicleById,
  listImages,
  moveImage,
  searchCatalogue,
  setPrimaryImage,
  setVehiclePublished,
  setVehicleStatus,
  updateVehicle,
  vehicleStats,
} from "@/lib/repo/vehicles";
import { parseCatalogueFilters, vehicleInputSchema, vehicleFormToObject } from "@/lib/validation/schemas";

let db: Db;

const input = (over: Record<string, unknown> = {}) =>
  vehicleInputSchema.parse({ brand: "Marque A", model: "Modèle 1", status: "available", published: "on", ...over });

describe("catalogue vide", () => {
  beforeAll(async () => {
    db = await memoryDb();
  });
  afterAll(() => db.close());

  it("renvoie zéro résultat et des facettes vides", async () => {
    const res = await searchCatalogue(db, parseCatalogueFilters({}));
    expect(res.total).toBe(0);
    expect(res.items).toEqual([]);
    expect(res.pageCount).toBe(1);
    const facets = await getCatalogueFacets(db);
    expect(facets.total).toBe(0);
    expect(facets.brands).toEqual([]);
    expect(await getHomeVehicles(db)).toEqual([]);
  });
});

describe("véhicules", () => {
  beforeAll(async () => {
    db = await memoryDb();
    // Jeu de données de TEST uniquement (marques fictives), jamais inséré en production.
    await createVehicle(db, input({ brand: "Alpha", model: "Un", year: "2019", price: "12 500 €", mileage: "80 000", fuel: "diesel", transmission: "manuelle" }));
    await createVehicle(db, input({ brand: "Alpha", model: "Deux", year: "2022", price: "24000", mileage: "15000", fuel: "essence", transmission: "automatique" }));
    await createVehicle(db, input({ brand: "Beta", model: "Trois", year: "2016", price: "8900", mileage: "140000", fuel: "diesel", transmission: "manuelle", status: "reserved" }));
    await createVehicle(db, input({ brand: "Beta", model: "Quatre", year: "2021", price: "31000", mileage: "30000", fuel: "electrique", transmission: "automatique", status: "sold" }));
    await createVehicle(db, input({ brand: "Gamma", model: "Cinq", year: "2020", fuel: "hybride", published: "" })); // brouillon
    await createVehicle(db, input({ brand: "Gamma", model: "Six" })); // aucune donnée chiffrée
  });
  afterAll(() => db.close());

  it("normalise les champs saisis librement", () => {
    const v = input({ price: "12 500 €", mileage: "80 000 km", version: "  ", year: "" });
    expect(v.price).toBe(12500);
    expect(v.mileage).toBe(80000);
    expect(v.version).toBeNull();
    expect(v.year).toBeNull();
    expect(() => input({ year: "1800" })).toThrow();
    expect(() => input({ price: "abc" })).toThrow();
    expect(() => input({ brand: "" })).toThrow();
  });

  it("lit les caractéristiques saisies en lignes", () => {
    const fd = new FormData();
    fd.set("brand", "X");
    fd.set("model", "Y");
    fd.set("specifications", "Couleur intérieure : Noir\nCarnet d'entretien\n\n");
    const parsed = vehicleInputSchema.parse(vehicleFormToObject(fd));
    expect(parsed.specifications).toEqual([
      { label: "Couleur intérieure", value: "Noir" },
      { label: "Carnet d'entretien", value: "Oui" },
    ]);
  });

  it("n'affiche ni les brouillons ni les vendus par défaut", async () => {
    const res = await searchCatalogue(db, parseCatalogueFilters({}));
    expect(res.items.map((v) => v.model).sort()).toEqual(["Deux", "Six", "Trois", "Un"]);
    expect(res.items.every((v) => v.published)).toBe(true);
  });

  it("filtre par disponibilité, y compris les vendus sur demande explicite", async () => {
    const sold = await searchCatalogue(db, parseCatalogueFilters({ availability: "sold" }));
    expect(sold.items.map((v) => v.model)).toEqual(["Quatre"]);
    const reserved = await searchCatalogue(db, parseCatalogueFilters({ availability: "reserved" }));
    expect(reserved.items.map((v) => v.model)).toEqual(["Trois"]);
  });

  it("filtre par marque, modèle, prix, km, année, énergie et boîte", async () => {
    const q = async (sp: Record<string, string>) => (await searchCatalogue(db, parseCatalogueFilters(sp))).items.map((v) => v.model).sort();
    expect(await q({ brand: "alpha" })).toEqual(["Deux", "Un"]);
    expect(await q({ brand: "Alpha", model: "deux" })).toEqual(["Deux"]);
    expect(await q({ priceMin: "10000", priceMax: "25000" })).toEqual(["Deux", "Un"]);
    expect(await q({ kmMax: "50000" })).toEqual(["Deux"]);
    expect(await q({ yearMin: "2019", yearMax: "2021" })).toEqual(["Un"]);
    expect(await q({ fuel: "diesel" })).toEqual(["Trois", "Un"]);
    expect(await q({ fuel: "diesel,essence" })).toEqual(["Deux", "Trois", "Un"]);
    expect(await q({ transmission: "automatique" })).toEqual(["Deux"]);
    expect(await q({ q: "alp deu" })).toEqual(["Deux"]);
  });

  it("résiste aux valeurs invalides et aux tentatives d'injection", async () => {
    const f = parseCatalogueFilters({ brand: "x' OR 1=1 --", priceMax: "abc", fuel: "nucleaire", sort: "DROP TABLE", page: "-4" });
    expect(f.priceMax).toBeUndefined();
    expect(f.fuel).toEqual([]);
    expect(f.sort).toBe("recent");
    expect(f.page).toBe(1);
    const res = await searchCatalogue(db, f);
    expect(res.total).toBe(0);
    const pct = await searchCatalogue(db, parseCatalogueFilters({ q: "%" }));
    expect(pct.total).toBe(0);
  });

  it("trie par prix et par année", async () => {
    const asc = await searchCatalogue(db, parseCatalogueFilters({ sort: "price_asc" }));
    expect(asc.items.map((v) => v.price)).toEqual([8900, 12500, 24000, null]);
    const desc = await searchCatalogue(db, parseCatalogueFilters({ sort: "price_desc" }));
    expect(desc.items.map((v) => v.price)).toEqual([24000, 12500, 8900, null]);
    const year = await searchCatalogue(db, parseCatalogueFilters({ sort: "year_desc" }));
    expect(year.items.map((v) => v.year)).toEqual([2022, 2019, 2016, null]);
  });

  it("pagine", async () => {
    const p1 = await searchCatalogue(db, parseCatalogueFilters({ sort: "price_asc" }), 3);
    expect(p1.pageCount).toBe(2);
    expect(p1.items).toHaveLength(3);
    const p2 = await searchCatalogue(db, parseCatalogueFilters({ sort: "price_asc", page: "2" }), 3);
    expect(p2.items).toHaveLength(1);
    const beyond = await searchCatalogue(db, parseCatalogueFilters({ page: "99" }), 3);
    expect(beyond.page).toBe(2);
  });

  it("calcule les facettes sur les véhicules publiés", async () => {
    const f = await getCatalogueFacets(db, "Alpha");
    expect(f.brands.map((b) => b.brand)).toEqual(["Alpha", "Beta", "Gamma"]);
    expect(f.models.map((m) => m.model)).toEqual(["Deux", "Un"]);
    expect(f.fuels.sort()).toEqual(["diesel", "electrique", "essence"]);
    expect(f.price).toEqual({ min: 8900, max: 31000 });
  });

  it("modifie, change le statut, publie/dépublie", async () => {
    const res = await searchCatalogue(db, parseCatalogueFilters({ q: "Six" }));
    const v = res.items[0];
    const updated = await updateVehicle(db, v.id, input({ brand: "Gamma", model: "Six", price: "9990", description: "Texte" }));
    expect(updated?.price).toBe(9990);
    expect(updated?.slug).toBe(v.slug); // URL stable
    await setVehicleStatus(db, v.id, "sold");
    expect((await getVehicleById(db, v.id))?.sold_at).not.toBeNull();
    expect((await searchCatalogue(db, parseCatalogueFilters({ q: "Six" }))).total).toBe(0);
    await setVehicleStatus(db, v.id, "available");
    expect((await getVehicleById(db, v.id))?.sold_at).toBeNull();
    await setVehiclePublished(db, v.id, false);
    expect(await getPublicVehicleBySlug(db, v.slug)).toBeNull();
    await setVehiclePublished(db, v.id, true);
    expect((await getPublicVehicleBySlug(db, v.slug))?.model).toBe("Six");
  });

  it("gère les images : principale, ordre, suppression", async () => {
    const v = await createVehicle(db, input({ brand: "Delta", model: "Images" }));
    const mk = (n: number) =>
      addImage(db, { vehicle_id: v.id, storage_key: `vehicles/${v.id}/img${n}`, image_url: `/a${n}`, url_md: `/m${n}`, url_sm: `/s${n}`, width: 100, height: 75, blur: null, alt: null });
    const a = await mk(1);
    const b = await mk(2);
    const c = await mk(3);
    expect(a.is_primary).toBe(true);
    expect(b.is_primary).toBe(false);
    await setPrimaryImage(db, v.id, c.id);
    let imgs = await listImages(db, v.id);
    expect(imgs[0].id).toBe(c.id);
    expect(imgs.filter((i) => i.is_primary)).toHaveLength(1);
    await moveImage(db, v.id, b.id, -1);
    imgs = await listImages(db, v.id);
    expect(imgs.map((i) => i.id)).toEqual([c.id, b.id, a.id]);
    const key = await deleteImage(db, v.id, c.id);
    expect(key).toBe(`vehicles/${v.id}/img3`);
    imgs = await listImages(db, v.id);
    expect(imgs.filter((i) => i.is_primary)).toHaveLength(1);
    expect(await deleteImage(db, v.id, c.id)).toBeNull();
    const del = await deleteVehicle(db, v.id);
    expect(del.deleted).toBe(true);
    expect(del.storageKeys.sort()).toEqual([`vehicles/${v.id}/img1`, `vehicles/${v.id}/img2`]);
    expect(await listImages(db, v.id)).toEqual([]);
  });

  it("propose des véhicules similaires sans le véhicule courant ni les vendus", async () => {
    const all = await searchCatalogue(db, parseCatalogueFilters({ brand: "Alpha" }));
    const related = await getRelatedVehicles(db, all.items[0]);
    expect(related.find((r) => r.id === all.items[0].id)).toBeUndefined();
    expect(related.every((r) => r.status !== "sold")).toBe(true);
  });

  it("calcule des statistiques réelles", async () => {
    const s = await vehicleStats(db);
    expect(s.total).toBe(6);
    expect(s.sold).toBe(1);
    expect(s.reserved).toBe(1);
    expect(s.drafts).toBe(1);
  });
});
