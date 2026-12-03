/**
 * Maintenance RGPD et stockage (à planifier, ex. quotidiennement) :
 * - supprime les demandes plus anciennes que la durée de conservation (Paramètres) ;
 * - supprime les sessions expirées et les compteurs anti-abus périmés ;
 * - supprime les fichiers photo orphelins (présents dans le stockage, absents de la base).
 * Option --dry-run : affiche sans supprimer.
 */
import { purgeRateLimits } from "../src/lib/rate-limit";
import { purgeOldRequests } from "../src/lib/repo/requests";
import { purgeExpiredSessions } from "../src/lib/repo/users";
import { allStorageKeys } from "../src/lib/repo/vehicles";
import { getSettings } from "../src/lib/settings";
import { getStorage } from "../src/lib/storage";
import { scriptDb } from "./_db.mts";

const dry = process.argv.includes("--dry-run");
const db = await scriptDb();
const settings = await getSettings(db);

if (!dry) {
  const n = await purgeOldRequests(db, settings.privacy.retentionMonths);
  console.log(`✓ Demandes supprimées (> ${settings.privacy.retentionMonths} mois) : ${n}`);
  await purgeExpiredSessions(db);
  await purgeRateLimits(db);
  console.log("✓ Sessions expirées et compteurs anti-abus purgés");
}

const storage = getStorage();
const known = await allStorageKeys(db);
const files = await storage.listKeys("vehicles/");
const orphans = files.filter((f) => !known.has(f.replace(/-(lg|md|sm)\.webp$/, "")));
if (orphans.length) {
  if (dry) console.log(`ℹ ${orphans.length} fichier(s) orphelin(s) :\n  ${orphans.join("\n  ")}`);
  else {
    await storage.remove(orphans);
    console.log(`✓ Fichiers orphelins supprimés : ${orphans.length}`);
  }
} else console.log("✓ Aucun fichier orphelin");
await db.close();
