import type { Db } from "../db/client";
import { hmac } from "../secret";
import { consume, peek, resetLimit } from "../rate-limit";
import { createSession, findUserByEmail } from "../repo/users";
import { dummyHash, verifyPassword } from "./password";

export const LOGIN_LIMITS = {
  perEmail: { limit: 5, windowSec: 15 * 60 },
  perIp: { limit: 20, windowSec: 15 * 60 },
};

export type LoginResult =
  | { ok: true; token: string; expiresAt: Date }
  | { ok: false; reason: "invalid" }
  | { ok: false; reason: "rate"; retryAfterSec: number };

/**
 * Vérifie les identifiants avec limitation des tentatives (par e-mail et par IP),
 * temps de réponse constant que l'e-mail existe ou non, et création de session.
 */
export async function attemptLogin(db: Db, input: { email: string; password: string; ip: string }): Promise<LoginResult> {
  const email = input.email.trim().toLowerCase();
  const emailKey = `login:email:${hmac(email)}`;
  const ipKey = `login:ip:${hmac(input.ip)}`;

  const [byEmail, byIp] = await Promise.all([
    peek(db, emailKey, LOGIN_LIMITS.perEmail.limit, LOGIN_LIMITS.perEmail.windowSec),
    peek(db, ipKey, LOGIN_LIMITS.perIp.limit, LOGIN_LIMITS.perIp.windowSec),
  ]);
  if (!byEmail.allowed || !byIp.allowed) {
    return { ok: false, reason: "rate", retryAfterSec: Math.max(byEmail.retryAfterSec, byIp.retryAfterSec) };
  }

  const user = email.length <= 200 ? await findUserByEmail(db, email) : null;
  let valid = false;
  if (user) valid = await verifyPassword(input.password, user.password_hash);
  else await verifyPassword(input.password, await dummyHash());

  if (!user || !valid) {
    await consume(db, emailKey, LOGIN_LIMITS.perEmail.limit, LOGIN_LIMITS.perEmail.windowSec);
    await consume(db, ipKey, LOGIN_LIMITS.perIp.limit, LOGIN_LIMITS.perIp.windowSec);
    return { ok: false, reason: "invalid" };
  }

  await resetLimit(db, emailKey);
  const session = await createSession(db, user.id);
  return { ok: true, ...session };
}
