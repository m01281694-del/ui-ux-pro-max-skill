import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { LogoMark } from "@/components/site/Logo";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { countUsers } from "@/lib/repo/users";

export const metadata: Metadata = { title: "Connexion" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/admin");
  const users = await countUsers(await getDb());
  return (
    <main className="auth">
      <div className="auth__card">
        <div className="logo">
          <LogoMark />
          <span className="logo__word">
            <span>DZ</span>
            <span>AUTO</span>
          </span>
        </div>
        <div>
          <h1 className="title-md">Administration</h1>
          <p className="muted" style={{ marginTop: 6 }}>
            Accès réservé.
          </p>
        </div>
        {users === 0 ? (
          <div className="alert alert--info" role="note">
            <span aria-hidden="true">ℹ</span>
            <div>
              <strong>Aucun compte administrateur.</strong>
              Créez le premier compte depuis le serveur avec la commande <code>npm run admin:create</code> (voir README).
            </div>
          </div>
        ) : (
          <LoginForm />
        )}
        <Link href="/" className="link" style={{ fontSize: ".85rem" }}>
          ← Retour au site
        </Link>
      </div>
    </main>
  );
}
