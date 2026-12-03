import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";
import { listPublicSlugs } from "@/lib/repo/vehicles";
import { absoluteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/vehicules"), changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/a-propos"), changeFrequency: "monthly", priority: 0.6 },
    { url: absoluteUrl("/contact"), changeFrequency: "monthly", priority: 0.6 },
    { url: absoluteUrl("/mentions-legales"), changeFrequency: "yearly", priority: 0.2 },
    { url: absoluteUrl("/politique-de-confidentialite"), changeFrequency: "yearly", priority: 0.2 },
    { url: absoluteUrl("/conditions-generales-utilisation"), changeFrequency: "yearly", priority: 0.2 },
  ];
  try {
    const vehicles = await listPublicSlugs(await getDb());
    for (const v of vehicles) {
      pages.push({ url: absoluteUrl(`/vehicules/${v.slug}`), lastModified: v.updated_at, changeFrequency: "weekly", priority: 0.8 });
    }
  } catch {
    /* base indisponible : pages statiques seulement */
  }
  return pages;
}
