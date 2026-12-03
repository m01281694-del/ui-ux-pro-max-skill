import type { Metadata } from "next";
import { revokeOtherSessionsAction } from "../../actions";
import { PasswordForm } from "@/components/admin/PasswordForm";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Check } from "@/components/icons";
import { requireAdmin } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Compte" };

export default async function AccountPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireAdmin();
  const sp = await searchParams;
  return (
    <>
      <div className="admin-top">
        <h1>Compte</h1>
      </div>
      <div className="grid-2">
        <section className="card">
          <h2>Identité</h2>
          <dl className="kv">
            <dt>E-mail</dt>
            <dd>{user.email}</dd>
            <dt>Rôle</dt>
            <dd>Administrateur</dd>
            <dt>Dernière connexion</dt>
            <dd>{user.last_login_at ? formatDateTime(user.last_login_at) : "—"}</dd>
          </dl>
          <hr style={{ border: 0, borderTop: "1px solid var(--line)", margin: "20px 0" }} />
          <h2>Sessions</h2>
          {sp.ok === "sessions" ? (
            <div className="alert alert--success" role="status" style={{ marginBottom: 12 }}>
              <Check />
              <div>Toutes les autres sessions ont été fermées.</div>
            </div>
          ) : null}
          <p className="muted" style={{ marginBottom: 12 }}>
            Déconnecte tous les autres appareils (session courante conservée). Les sessions expirent après 7 jours.
          </p>
          <form action={revokeOtherSessionsAction}>
            <SubmitButton className="btn btn--ghost btn--sm">Fermer les autres sessions</SubmitButton>
          </form>
        </section>
        <section className="card">
          <h2>Mot de passe</h2>
          <PasswordForm />
        </section>
      </div>
    </>
  );
}
