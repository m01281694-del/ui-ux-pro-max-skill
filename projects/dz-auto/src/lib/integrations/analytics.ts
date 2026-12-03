import "server-only";

/**
 * Mesure d'audience Umami : sans cookie, sans donnée personnelle, conforme aux conditions d'exemption
 * de consentement de la CNIL (statistiques anonymes, opposition possible). Inactive tant que
 * UMAMI_WEBSITE_ID n'est pas définie. L'identifiant de site est public par conception (aucun secret).
 */
const DEFAULT_SCRIPT = "https://cloud.umami.is/script.js";

export function umamiConfig(): { websiteId: string; scriptUrl: string; origins: string[] } | null {
  const websiteId = process.env.UMAMI_WEBSITE_ID?.trim();
  if (!websiteId || !/^[0-9a-f-]{36}$/i.test(websiteId)) return null;
  const scriptUrl = process.env.UMAMI_SCRIPT_URL?.trim() || DEFAULT_SCRIPT;
  let origin: string;
  try {
    origin = new URL(scriptUrl).origin;
  } catch {
    return null;
  }
  // Umami Cloud envoie les statistiques vers sa passerelle d'API.
  const origins = origin === "https://cloud.umami.is" ? [origin, "https://gateway.umami.is", "https://api-gateway.umami.dev"] : [origin];
  return { websiteId, scriptUrl, origins };
}
