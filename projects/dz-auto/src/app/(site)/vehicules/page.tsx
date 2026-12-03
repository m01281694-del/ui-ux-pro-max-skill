import type { Metadata } from "next";
import { social } from "@/lib/seo";
import Link from "next/link";
import { Close } from "@/components/icons";
import { PageHero } from "@/components/site/PageHero";
import { CatalogueFilters as FiltersPanel } from "@/components/vehicles/CatalogueFilters";
import { EmptyCatalogue } from "@/components/vehicles/EmptyCatalogue";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { catalogueQuery } from "@/lib/catalogue-url";
import { getDb } from "@/lib/db";
import { formatInt, formatPrice } from "@/lib/format";
import { getCatalogueFacets, searchCatalogue } from "@/lib/repo/vehicles";
import { getSettings } from "@/lib/settings";
import { FUELS, SORTS, STATUSES, TRANSMISSIONS } from "@/lib/vehicles/constants";
import { parseCatalogueFilters, type CatalogueFilters } from "@/lib/validation/schemas";

type SP = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const sp = await searchParams;
  const filtered = Object.keys(sp).length > 0;
  return {
    title: "Véhicules disponibles à Marseille",
    description:
      "Catalogue DZ AUTO : véhicules automobiles disponibles à la revente à Marseille. Recherche par marque, modèle, prix, kilométrage, année et énergie.",
    alternates: { canonical: "/vehicules" },
    ...social("/vehicules", "Véhicules disponibles à Marseille | DZ AUTO", "Catalogue DZ AUTO : véhicules automobiles disponibles à la revente à Marseille. Recherche par marque, modèle, prix, kilométrage, année et énergie."),
    // Les combinaisons de filtres ne sont pas indexées (contenu dupliqué) ; la page principale l'est.
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

function activeChips(f: CatalogueFilters) {
  const chips: { label: string; href: string }[] = [];
  const without = (o: Partial<Record<keyof CatalogueFilters, unknown>>) => `/vehicules${catalogueQuery(f, { ...o, page: undefined })}`;
  if (f.q) chips.push({ label: `« ${f.q} »`, href: without({ q: undefined }) });
  if (f.brand) chips.push({ label: f.brand, href: without({ brand: undefined, model: undefined }) });
  if (f.model) chips.push({ label: f.model, href: without({ model: undefined }) });
  if (f.priceMin !== undefined) chips.push({ label: `Dès ${formatPrice(f.priceMin)}`, href: without({ priceMin: undefined }) });
  if (f.priceMax !== undefined) chips.push({ label: `Jusqu'à ${formatPrice(f.priceMax)}`, href: without({ priceMax: undefined }) });
  if (f.kmMax !== undefined) chips.push({ label: `≤ ${formatInt(f.kmMax)} km`, href: without({ kmMax: undefined }) });
  if (f.yearMin !== undefined) chips.push({ label: `Dès ${f.yearMin}`, href: without({ yearMin: undefined }) });
  if (f.yearMax !== undefined) chips.push({ label: `Jusqu'à ${f.yearMax}`, href: without({ yearMax: undefined }) });
  for (const x of f.fuel) chips.push({ label: FUELS[x], href: without({ fuel: f.fuel.filter((y) => y !== x) }) });
  for (const x of f.transmission) chips.push({ label: TRANSMISSIONS[x], href: without({ transmission: f.transmission.filter((y) => y !== x) }) });
  for (const x of f.availability) chips.push({ label: STATUSES[x], href: without({ availability: f.availability.filter((y) => y !== x) }) });
  return chips;
}

export default async function CataloguePage({ searchParams }: { searchParams: SP }) {
  const filters = parseCatalogueFilters(await searchParams);
  const db = await getDb();
  const [result, facets, settings] = await Promise.all([searchCatalogue(db, filters), getCatalogueFacets(db, filters.brand), getSettings(db)]);
  const chips = activeChips(filters);
  const catalogueEmpty = facets.total === 0;
  const showReserved = settings.features.reservedStatus || facets.statuses.includes("reserved");

  return (
    <>
      <PageHero crumbs={[{ label: "Véhicules" }]} eyebrow="Catalogue · Marseille" title={<>Véhi&shy;cules</>}>
        <p className="lead">
          Les véhicules proposés à la revente par DZ AUTO. Filtrez, comparez, puis contactez-nous depuis la fiche qui vous intéresse.
        </p>
      </PageHero>

      <section className="section--tight" style={{ paddingTop: 0 }} aria-label="Liste des véhicules">
        <div className="container">
          {catalogueEmpty ? (
            <EmptyCatalogue headingLevel={2} />
          ) : (
            <FiltersPanel filters={filters} facets={facets} total={result.total} showReserved={showReserved}>
              <>
                {chips.length ? (
                  <div className="active-filters" aria-label="Filtres actifs">
                    {chips.map((c) => (
                      <Link key={c.label + c.href} href={c.href} scroll={false} aria-label={`Retirer le filtre ${c.label}`}>
                        {c.label} <Close width={14} height={14} />
                      </Link>
                    ))}
                    <Link href="/vehicules" scroll={false} className="link" style={{ alignSelf: "center", marginLeft: 6 }}>
                      Tout effacer
                    </Link>
                  </div>
                ) : null}
                {result.items.length ? (
                  <div className="vehicle-grid">
                    {result.items.map((v, i) => (
                      <VehicleCard key={v.id} v={v} priority={i < 3} delay={(i % 3) * 80} />
                    ))}
                  </div>
                ) : (
                  <div className="no-results">
                    <h2 className="title-md">Aucun véhicule ne correspond</h2>
                    <p className="muted">Élargissez vos critères ou réinitialisez les filtres.</p>
                    <div className="row" style={{ justifyContent: "center" }}>
                      <Link href="/vehicules" className="btn btn--ghost btn--sm">
                        Réinitialiser les filtres
                      </Link>
                      <Link href="/contact" className="btn btn--primary btn--sm">
                        Nous décrire votre recherche
                      </Link>
                    </div>
                  </div>
                )}
                {result.pageCount > 1 ? (
                  <nav className="pagination" aria-label="Pagination">
                    {Array.from({ length: result.pageCount }, (_, i) => i + 1).map((p) =>
                      p === result.page ? (
                        <span key={p} aria-current="page">
                          {p}
                        </span>
                      ) : (
                        <Link key={p} href={`/vehicules${catalogueQuery(filters, { page: p })}`} aria-label={`Page ${p}`}>
                          {p}
                        </Link>
                      ),
                    )}
                  </nav>
                ) : null}
                <p className="hint" style={{ marginTop: 28 }}>
                  Tri : {SORTS[filters.sort]}. Informations indicatives, à confirmer auprès de DZ AUTO.
                </p>
              </>
            </FiltersPanel>
          )}
        </div>
      </section>
    </>
  );
}
