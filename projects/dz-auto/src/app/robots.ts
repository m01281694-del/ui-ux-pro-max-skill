import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { absoluteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

/** Tant que l'indexation n'est pas activée dans l'administration, les moteurs sont tenus à l'écart. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  let indexing = false;
  try {
    indexing = (await getSettings(await getDb())).seo.indexing;
  } catch {
    indexing = false;
  }
  if (!indexing) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/render", "/api"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
