"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Grid, Inbox, Settings, User, CarIcon } from "../icons";

export function AdminNav({ newRequests }: { newRequests: number }) {
  const path = usePathname();
  const items = [
    { href: "/admin", label: "Tableau de bord", icon: Grid, exact: true },
    { href: "/admin/vehicules", label: "Véhicules", icon: CarIcon },
    { href: "/admin/demandes", label: "Demandes", icon: Inbox, count: newRequests },
    { href: "/admin/parametres", label: "Paramètres", icon: Settings },
    { href: "/admin/compte", label: "Compte", icon: User },
  ];
  return (
    <nav className="admin-nav" aria-label="Administration">
      {items.map(({ href, label, icon: Icon, exact, count }) => {
        const current = exact ? path === href : path === href || path.startsWith(`${href}/`);
        return (
          <Link key={href} href={href} aria-current={current ? "page" : undefined}>
            <Icon />
            {label}
            {count ? (
              <span className="count" aria-label={`${count} nouvelle(s)`}>
                {count}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
