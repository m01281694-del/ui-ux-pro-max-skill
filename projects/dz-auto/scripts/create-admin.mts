/**
 * Crée (ou réinitialise avec --reset) un compte administrateur.
 *   npm run admin:create                      → questions interactives (mot de passe masqué)
 *   ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run admin:create   → non interactif (CI, déploiement)
 * Aucun mot de passe n'est jamais écrit dans le code ni affiché.
 */
import readline from "node:readline";
import { passwordProblems } from "../src/lib/auth/password";
import { createUser, deleteUserSessions, findUserByEmail, setUserPassword } from "../src/lib/repo/users";
import { scriptDb } from "./_db.mts";

const reset = process.argv.includes("--reset");

function ask(question: string, hidden = false): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      const out = rl as unknown as { _writeToOutput: (s: string) => void; output: NodeJS.WriteStream };
      out._writeToOutput = (s: string) => {
        if (s.startsWith(question)) out.output.write(s);
        else out.output.write("*".repeat(s.length));
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer);
    });
  });
}

const email = (process.env.ADMIN_EMAIL ?? (await ask("E-mail de l'administrateur : "))).trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
  console.error("✗ Adresse e-mail invalide.");
  process.exit(1);
}
let password = process.env.ADMIN_PASSWORD ?? "";
if (!password) {
  password = await ask("Mot de passe (12 caractères min.) : ", true);
  const confirm = await ask("Confirmer le mot de passe : ", true);
  if (password !== confirm) {
    console.error("✗ Les mots de passe ne correspondent pas.");
    process.exit(1);
  }
}
const problems = passwordProblems(password);
if (problems.length) {
  console.error(`✗ Mot de passe refusé : il faut ${problems.join(" et ")}.`);
  process.exit(1);
}

const db = await scriptDb();
const existing = await findUserByEmail(db, email);
if (existing && !reset) {
  console.error("✗ Ce compte existe déjà. Utilisez --reset pour changer son mot de passe.");
  await db.close();
  process.exit(1);
}
if (existing) {
  await setUserPassword(db, existing.id, password);
  await deleteUserSessions(db, existing.id);
  console.log(`✓ Mot de passe réinitialisé pour ${email} (sessions existantes fermées).`);
} else {
  await createUser(db, email, password);
  console.log(`✓ Administrateur créé : ${email}. Connexion : /admin/connexion`);
}
await db.close();
