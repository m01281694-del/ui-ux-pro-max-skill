import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "../db";
import { getSessionUser, type PublicAdminUser } from "../repo/users";

export const SESSION_COOKIE = process.env.NODE_ENV === "production" ? "__Host-dz_session" : "dz_session";

export async function setSessionCookie(token: string, expiresAt: Date) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

export async function getSessionToken(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(SESSION_COOKIE)?.value ?? null;
}

/** Utilisateur connecté (vérifié en base), mémorisé pour la durée de la requête. */
export const getCurrentUser = cache(async (): Promise<PublicAdminUser | null> => {
  const token = await getSessionToken();
  if (!token) return null;
  const db = await getDb();
  return getSessionUser(db, token);
});

/** À appeler dans CHAQUE page, action serveur et route d'administration. */
export async function requireAdmin(): Promise<PublicAdminUser> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") redirect("/admin/connexion");
  return user;
}

export async function getClientIp(): Promise<string> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return h.get("x-real-ip") ?? "unknown";
}
