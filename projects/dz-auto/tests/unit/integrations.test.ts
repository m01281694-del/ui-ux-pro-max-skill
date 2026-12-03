import { afterEach, describe, expect, it, vi } from "vitest";
import { umamiConfig } from "@/lib/integrations/analytics";
import { turnstileSiteKey, verifyTurnstile } from "@/lib/integrations/turnstile";

const ENV = { ...process.env };
afterEach(() => {
  process.env = { ...ENV };
  vi.unstubAllGlobals();
});

describe("Turnstile", () => {
  it("désactivé sans les deux clés : aucune requête, envoi autorisé", async () => {
    delete process.env.TURNSTILE_SECRET_KEY;
    process.env.TURNSTILE_SITE_KEY = "site";
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    expect(turnstileSiteKey()).toBeNull();
    expect(await verifyTurnstile(undefined, null)).toBe("ok");
    expect(f).not.toHaveBeenCalled();
  });

  it("configuré : jeton absent refusé, réponse Cloudflare respectée, panne signalée", async () => {
    process.env.TURNSTILE_SITE_KEY = "site";
    process.env.TURNSTILE_SECRET_KEY = "secret";
    expect(await verifyTurnstile(undefined, null)).toBe("invalid");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ success: true }))));
    expect(await verifyTurnstile("tok", "1.2.3.4")).toBe("ok");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ success: false }))));
    expect(await verifyTurnstile("tok", null)).toBe("invalid");
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("réseau"); }));
    expect(await verifyTurnstile("tok", null)).toBe("unavailable");
  });
});

describe("Umami", () => {
  it("inactif sans identifiant valide", () => {
    delete process.env.UMAMI_WEBSITE_ID;
    expect(umamiConfig()).toBeNull();
    process.env.UMAMI_WEBSITE_ID = "pas-un-uuid";
    expect(umamiConfig()).toBeNull();
  });
  it("Umami Cloud : script et passerelles autorisés dans la CSP", () => {
    process.env.UMAMI_WEBSITE_ID = "11111111-2222-3333-4444-555555555555";
    const c = umamiConfig()!;
    expect(c.scriptUrl).toBe("https://cloud.umami.is/script.js");
    expect(c.origins).toContain("https://gateway.umami.is");
  });
});
