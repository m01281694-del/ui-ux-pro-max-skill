import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

let cached: string | null = null;

/**
 * Secret serveur (HMAC des jetons de formulaire, empreintes d'IP).
 * En production il DOIT venir de la variable AUTH_SECRET. En développement, un secret
 * aléatoire est généré une fois dans .data/dev-secret (jamais commité).
 */
export function getServerSecret(): string {
  if (cached) return cached;
  const fromEnv = process.env.AUTH_SECRET;
  if (fromEnv && fromEnv.length >= 32) {
    cached = fromEnv;
    return cached;
  }
  if (process.env.NODE_ENV === "production" && process.env.DZ_ALLOW_DEV_SECRET !== "1") {
    throw new Error("AUTH_SECRET manquant ou trop court (32 caractères minimum). Voir .env.example.");
  }
  const file = path.join(process.cwd(), ".data", "dev-secret");
  try {
    cached = fs.readFileSync(file, "utf8").trim();
  } catch {
    cached = crypto.randomBytes(48).toString("base64url");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, cached, { mode: 0o600 });
  }
  return cached;
}

export function hmac(value: string): string {
  return crypto.createHmac("sha256", getServerSecret()).update(value).digest("base64url");
}
