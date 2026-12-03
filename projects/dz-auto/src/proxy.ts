import { NextResponse, type NextRequest } from "next/server";
import { umamiConfig } from "@/lib/integrations/analytics";

const SESSION_COOKIES = ["__Host-dz_session", "dz_session"];

/**
 * 1. Politique de sécurité du contenu avec nonce unique par requête.
 * 2. Redirection optimiste de /admin vers la connexion si aucun cookie de session.
 *    (La vérification réelle de la session est faite côté serveur dans chaque page/action.)
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin") && pathname !== "/admin/connexion") {
    const hasCookie = SESSION_COOKIES.some((c) => request.cookies.get(c)?.value);
    if (!hasCookie) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/connexion";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  const nonce = btoa(crypto.randomUUID());
  const isDev = process.env.NODE_ENV === "development";
  const blobHost = "https://*.public.blob.vercel-storage.com";
  // Services tiers activés par configuration uniquement (aucun n'est chargé s'il n'est pas configuré).
  const umami = umamiConfig()?.origins.join(" ") ?? "";
  const turnstile = process.env.TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET_KEY ? "https://challenges.cloudflare.com" : "";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // Attributs style (variables CSS, canvas WebGL) : 'unsafe-inline' limité aux styles.
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${blobHost}`,
    "font-src 'self'",
    `connect-src 'self'${umami ? ` ${umami}` : ""}${turnstile ? ` ${turnstile}` : ""}${isDev ? " ws:" : ""}`,
    `frame-src ${turnstile || "'none'"}`,
    "worker-src 'self' blob:",
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|media/|fonts/|visuals/|api/admin/upload|favicon.ico|icon.svg|apple-icon.png|icons/|manifest.webmanifest|robots.txt|sitemap.xml).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
