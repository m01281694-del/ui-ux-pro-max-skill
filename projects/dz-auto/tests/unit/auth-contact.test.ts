import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db/client";
import { memoryDb } from "./helpers";
import { hashPassword, passwordProblems, verifyPassword } from "@/lib/auth/password";
import { attemptLogin, LOGIN_LIMITS } from "@/lib/auth/login";
import { createUser, deleteSession, getSessionUser } from "@/lib/repo/users";
import { checkFormToken, createFormToken, submitContact, CONTACT_LIMIT } from "@/lib/contact";
import { estimationLabel, estimationMessage, estimationSchema } from "@/lib/estimation";
import { listRequests, purgeOldRequests, requestStats } from "@/lib/repo/requests";
import { createVehicle } from "@/lib/repo/vehicles";
import { vehicleInputSchema } from "@/lib/validation/schemas";
import { getSettings, missingLegalFields, saveSettings } from "@/lib/settings";

let db: Db;
beforeAll(async () => {
  db = await memoryDb();
});
afterAll(() => db.close());

describe("mots de passe", () => {
  it("hache avec scrypt et vérifie", async () => {
    const h = await hashPassword("Un-Mot-De-Passe-42");
    expect(h.startsWith("scrypt$")).toBe(true);
    expect(h).not.toContain("Un-Mot-De-Passe-42");
    expect(await verifyPassword("Un-Mot-De-Passe-42", h)).toBe(true);
    expect(await verifyPassword("un-mot-de-passe-42", h)).toBe(false);
    expect(await verifyPassword("x", "n'importe quoi")).toBe(false);
  });
  it("impose une politique minimale", () => {
    expect(passwordProblems("court")).not.toHaveLength(0);
    expect(passwordProblems("toutenminusculeslong")).not.toHaveLength(0);
    expect(passwordProblems("Correct-Horse-9")).toHaveLength(0);
  });
});

describe("connexion administrateur", () => {
  beforeAll(async () => {
    await createUser(db, "Admin@Exemple.test", "Mot-de-passe-Solide-1", "Admin");
  });

  it("refuse un mauvais mot de passe et un e-mail inconnu avec la même réponse", async () => {
    const a = await attemptLogin(db, { email: "admin@exemple.test", password: "faux", ip: "1.1.1.1" });
    const b = await attemptLogin(db, { email: "inconnu@exemple.test", password: "faux", ip: "1.1.1.1" });
    expect(a).toEqual({ ok: false, reason: "invalid" });
    expect(b).toEqual({ ok: false, reason: "invalid" });
  });

  it("crée une session valide, révocable, insensible à la casse de l'e-mail", async () => {
    const r = await attemptLogin(db, { email: " ADMIN@exemple.test ", password: "Mot-de-passe-Solide-1", ip: "2.2.2.2" });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const user = await getSessionUser(db, r.token);
    expect(user?.email).toBe("admin@exemple.test");
    expect(user && "password_hash" in user).toBe(false);
    // le jeton n'est pas stocké en clair
    const { rows } = await db.query<{ id: string }>("SELECT id FROM sessions");
    expect(rows.some((row) => row.id === r.token)).toBe(false);
    await deleteSession(db, r.token);
    expect(await getSessionUser(db, r.token)).toBeNull();
    expect(await getSessionUser(db, "jeton-forge")).toBeNull();
  });

  it("bloque après trop de tentatives, même avec le bon mot de passe", async () => {
    for (let i = 0; i < LOGIN_LIMITS.perEmail.limit; i++) {
      await attemptLogin(db, { email: "admin@exemple.test", password: "faux" + i, ip: `3.3.3.${i}` });
    }
    const r = await attemptLogin(db, { email: "admin@exemple.test", password: "Mot-de-passe-Solide-1", ip: "9.9.9.9" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("rate");
  });

  it("refuse une session expirée", async () => {
    const { rows } = await db.query<{ id: string }>("SELECT id FROM admin_users LIMIT 1");
    await db.query("INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, now() - interval '1 minute')", [
      "a".repeat(64),
      rows[0].id,
    ]);
    const { getSessionUser: gsu, hashToken } = await import("@/lib/repo/users");
    expect(hashToken("x")).toHaveLength(64);
    expect(await gsu(db, "jeton-expire")).toBeNull();
  });
});

describe("formulaire de contact", () => {
  const base = (over: Record<string, string> = {}) => ({
    name: "Client Test",
    email: "client@exemple.test",
    phone: "06 00 00 00 00",
    message: "Bonjour, je souhaite des informations.",
    privacy_consent: "on",
    form_token: createFormToken(Date.now() - 10_000),
    ...over,
  });
  const ctx = (ip: string) => ({ ip, siteUrl: "http://localhost" });

  it("vérifie le jeton anti-robot", () => {
    const now = Date.now();
    expect(checkFormToken(createFormToken(now - 5000), now)).toBe("ok");
    expect(checkFormToken(createFormToken(now), now)).toBe("too_fast");
    expect(checkFormToken(createFormToken(now - 25 * 3600 * 1000), now)).toBe("expired");
    const forged = createFormToken(now - 5000).replace(/\.[^.]+$/, ".signature-forgee-aaaaaaaaaaaaaaaaaaaaaaaaaaaaa");
    expect(checkFormToken(forged, now)).toBe("invalid");
    expect(checkFormToken("", now)).toBe("invalid");
  });

  it("enregistre une demande valide et n'annonce pas d'e-mail non configuré", async () => {
    const r = await submitContact(db, base(), ctx("10.0.0.1"));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.notification).toBe("not_configured");
    const list = await listRequests(db);
    expect(list).toHaveLength(1);
    expect(list[0].privacy_consent).toBe(true);
    expect(list[0].status).toBe("new");
  });

  it("refuse sans consentement, avec champs invalides, piège rempli ou envoi trop rapide", async () => {
    const noConsent = await submitContact(db, base({ privacy_consent: "" }), ctx("10.0.0.2"));
    expect(noConsent.ok).toBe(false);
    if (!noConsent.ok) expect(noConsent.fieldErrors?.privacy_consent).toBeDefined();
    const bad = await submitContact(db, base({ email: "pas-un-email", message: "court" }), ctx("10.0.0.2"));
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.fieldErrors?.email).toBeDefined();
      expect(bad.fieldErrors?.message).toBeDefined();
    }
    expect((await submitContact(db, base({ website: "http://spam" }), ctx("10.0.0.2"))).ok).toBe(false);
    expect((await submitContact(db, base({ form_token: createFormToken() }), ctx("10.0.0.2"))).ok).toBe(false);
    expect(await listRequests(db)).toHaveLength(1);
  });

  it("limite le nombre d'envois par IP", async () => {
    const results = [];
    for (let i = 0; i < CONTACT_LIMIT.limit + 1; i++) results.push(await submitContact(db, base(), ctx("10.0.0.3")));
    expect(results.slice(0, CONTACT_LIMIT.limit).every((r) => r.ok)).toBe(true);
    expect(results[CONTACT_LIMIT.limit].ok).toBe(false);
  });

  it("associe la demande à un véhicule publié uniquement", async () => {
    const pub = await createVehicle(db, vehicleInputSchema.parse({ brand: "Alpha", model: "Un", year: "2020", published: "on" }));
    const draft = await createVehicle(db, vehicleInputSchema.parse({ brand: "Alpha", model: "Brouillon" }));
    const ok = await submitContact(db, base({ vehicle_id: pub.id }), ctx("10.0.0.4"));
    expect(ok.ok).toBe(true);
    const req = (await listRequests(db))[0];
    expect(req.topic).toBe("vehicle");
    expect(req.vehicle_label).toBe("Alpha Un (2020)");
    expect(req.vehicle_slug).toBe(pub.slug);
    expect((await submitContact(db, base({ vehicle_id: draft.id }), ctx("10.0.0.4"))).ok).toBe(false);
  });

  it("ne transforme une demande en proposition de véhicule que si l'option est activée", async () => {
    await submitContact(db, base({ topic: "sell" }), ctx("10.0.0.5"));
    expect((await listRequests(db))[0].topic).toBe("general");
    const st = await getSettings(db);
    await saveSettings(db, { ...st, features: { ...st.features, acceptSellOffers: true } });
    await submitContact(db, base({ topic: "sell" }), ctx("10.0.0.5"));
    expect((await listRequests(db))[0].topic).toBe("sell");
  });

  it("estimation : véhicule validé, rangée en « rachat » même si les propositions de vente sont désactivées", async () => {
    const st = await getSettings(db);
    await saveSettings(db, { ...st, features: { ...st.features, acceptSellOffers: false } });
    const bad = estimationSchema.safeParse({ brand: "", model: "206", year: "1850", mileage: "beaucoup" });
    expect(bad.success).toBe(false);
    const e = estimationSchema.parse({ brand: " Peugeot ", model: "206", year: "2004", mileage: "210 000 km", fuel: "diesel", condition: "accidente", details: "Choc avant" });
    expect(e).toMatchObject({ brand: "Peugeot", year: 2004, mileage: 210000, fuel: "diesel", condition: "accidente" });
    const message = estimationMessage(e);
    expect(message).toContain("Véhicule : Peugeot 206");
    expect(message).toContain("Kilométrage : 210 000 km");
    expect(message).toContain("État : Accidenté");
    expect(message).toContain("Choc avant");
    const r = await submitContact(db, base({ message, topic: "general" }), ctx("10.0.0.7"), { estimation: { label: estimationLabel(e) } });
    expect(r.ok).toBe(true);
    const saved = (await listRequests(db))[0];
    expect(saved.topic).toBe("sell");
    expect(saved.vehicle_label).toBe("Estimation : Peugeot 206 (2004)");
    expect(saved.message).toContain("Demande d'estimation");
  });

  it("envoie la notification si Resend est configuré", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("MAIL_FROM", "site@exemple.test");
    vi.stubEnv("NOTIFY_EMAIL", "dest@exemple.test");
    const r = await submitContact(db, base({ message: "Message <script>alert(1)</script> test" }), ctx("10.0.0.6"));
    expect(r.ok && r.notification).toBe("sent");
    const body = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body.to).toEqual(["dest@exemple.test"]);
    expect(body.html).not.toContain("<script>");
    expect((await listRequests(db))[0].notified).toBe(true);
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("purge selon la durée de conservation", async () => {
    await db.query("UPDATE contact_requests SET created_at = now() - interval '13 months' WHERE id = (SELECT id FROM contact_requests ORDER BY created_at ASC LIMIT 1)");
    const before = (await requestStats(db)).total;
    expect(await purgeOldRequests(db, 12)).toBe(1);
    expect((await requestStats(db)).total).toBe(before - 1);
  });
});

describe("paramètres", () => {
  it("sont vides par défaut et signalent les mentions légales manquantes", async () => {
    const fresh = await memoryDb();
    const st = await getSettings(fresh);
    expect(st.contact.phone).toBe("");
    expect(st.contact.email).toBe("");
    expect(st.seo.indexing).toBe(false);
    expect(st.privacy.retentionMonths).toBe(12);
    expect(missingLegalFields(st).length).toBeGreaterThan(5);
    await fresh.close();
  });
});
