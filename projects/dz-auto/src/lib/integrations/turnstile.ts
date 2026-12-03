import "server-only";

/**
 * Cloudflare Turnstile (anti-robot invisible, sans cookie publicitaire).
 * Désactivé tant que TURNSTILE_SITE_KEY et TURNSTILE_SECRET_KEY ne sont pas définies : le formulaire
 * reste alors protégé par le champ piège, le jeton signé avec délai minimal et la limitation de débit.
 * La clé de site est publique par conception ; la clé secrète ne quitte jamais le serveur.
 */
export function turnstileSiteKey(): string | null {
  return process.env.TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET_KEY ? process.env.TURNSTILE_SITE_KEY : null;
}

export async function verifyTurnstile(token: string | undefined, ip: string | null): Promise<"ok" | "invalid" | "unavailable"> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || !process.env.TURNSTILE_SITE_KEY) return "ok";
  if (!token || token.length > 4096) return "invalid";
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) return "unavailable";
    const data = (await res.json()) as { success?: boolean };
    return data.success ? "ok" : "invalid";
  } catch {
    return "unavailable";
  }
}
