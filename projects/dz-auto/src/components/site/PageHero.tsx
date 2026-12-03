import Link from "next/link";
import type { ReactNode } from "react";

export function PageHero({
  crumbs,
  eyebrow,
  title,
  children,
}: {
  crumbs: { href?: string; label: string }[];
  eyebrow?: string;
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="page-hero">
      <div className="container">
        <nav aria-label="Fil d'Ariane">
          <ol className="breadcrumb">
            <li>
              <Link href="/">Accueil</Link>
            </li>
            {crumbs.map((c) => (
              <li key={c.label}>{c.href ? <Link href={c.href}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}</li>
            ))}
          </ol>
        </nav>
        {eyebrow ? (
          <p className="eyebrow" style={{ marginBottom: 20 }}>
            {eyebrow}
          </p>
        ) : null}
        <div className="page-hero__row">
          <h1 className="page-hero__title">{title}</h1>
          {children}
        </div>
      </div>
    </header>
  );
}
