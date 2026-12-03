import crypto from "node:crypto";
import type { Db } from "../db/client";
import { hashPassword } from "../auth/password";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  role: "admin";
  created_at: Date;
  last_login_at: Date | null;
}

export type PublicAdminUser = Omit<AdminUser, "password_hash">;

export const SESSION_TTL_DAYS = 7;

export async function findUserByEmail(db: Db, email: string): Promise<AdminUser | null> {
  const { rows } = await db.query<AdminUser>("SELECT * FROM admin_users WHERE email = lower($1)", [email.trim()]);
  return rows[0] ?? null;
}

export async function countUsers(db: Db) {
  const { rows } = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM admin_users");
  return Number(rows[0]?.n ?? 0);
}

export async function createUser(db: Db, email: string, password: string, name = ""): Promise<PublicAdminUser> {
  const hash = await hashPassword(password);
  const { rows } = await db.query<PublicAdminUser>(
    `INSERT INTO admin_users (email, name, password_hash) VALUES (lower($1), $2, $3)
     RETURNING id, email, name, role, created_at, last_login_at`,
    [email.trim(), name.trim(), hash],
  );
  return rows[0];
}

export async function setUserPassword(db: Db, userId: string, password: string) {
  const hash = await hashPassword(password);
  await db.query("UPDATE admin_users SET password_hash = $2, updated_at = now() WHERE id = $1", [userId, hash]);
}

export const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

export async function createSession(db: Db, userId: string): Promise<{ token: string; expiresAt: Date }> {
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 3600 * 1000);
  await db.query("INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, $3)", [hashToken(token), userId, expiresAt]);
  await db.query("UPDATE admin_users SET last_login_at = now() WHERE id = $1", [userId]);
  return { token, expiresAt };
}

export async function getSessionUser(db: Db, token: string): Promise<PublicAdminUser | null> {
  if (!token || token.length > 100) return null;
  const { rows } = await db.query<PublicAdminUser>(
    `SELECT u.id, u.email, u.name, u.role, u.created_at, u.last_login_at
     FROM sessions s JOIN admin_users u ON u.id = s.user_id
     WHERE s.id = $1 AND s.expires_at > now()`,
    [hashToken(token)],
  );
  return rows[0] ?? null;
}

export async function deleteSession(db: Db, token: string) {
  await db.query("DELETE FROM sessions WHERE id = $1", [hashToken(token)]);
}

export async function deleteUserSessions(db: Db, userId: string, exceptToken?: string) {
  if (exceptToken) await db.query("DELETE FROM sessions WHERE user_id = $1 AND id <> $2", [userId, hashToken(exceptToken)]);
  else await db.query("DELETE FROM sessions WHERE user_id = $1", [userId]);
}

export async function purgeExpiredSessions(db: Db) {
  await db.query("DELETE FROM sessions WHERE expires_at < now()");
}
