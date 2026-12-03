import Link from "next/link";
import type { ReactNode } from "react";
import { logoutAction } from "../actions";
import { AdminNav } from "@/components/admin/AdminNav";
import { Logout } from "@/components/icons";
import { LogoMark } from "@/components/site/Logo";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { requestStats } from "@/lib/repo/requests";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const user = await requireAdmin();
  const stats = await requestStats(await getDb());
  return (
    <div className="admin">
      <aside className="admin-side">
        <Link href="/admin" className="logo">
          <LogoMark />
          <span className="logo__word">
            <span>DZ</span>
            <span>ADMIN</span>
          </span>
        </Link>
        <AdminNav newRequests={stats.new} />
        <div className="admin-side__foot">
          <span className="who">{user.email}</span>
          <Link href="/" target="_blank" className="link">
            Voir le site ↗
          </Link>
          <form action={logoutAction}>
            <button type="submit" className="btn btn--ghost btn--xs">
              <Logout width={14} height={14} /> Déconnexion
            </button>
          </form>
        </div>
      </aside>
      <main className="admin-main" id="contenu">
        {children}
      </main>
    </div>
  );
}
