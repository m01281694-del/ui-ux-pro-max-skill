"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Phone } from "../icons";
import { Logo } from "./Logo";
import { NAV } from "./nav";
import { telHref } from "@/lib/format";

export function Header({ phone }: { phone: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);

  // Fond vitré après quelques pixels ; masqué en descendant, réaffiché en remontant.
  useEffect(() => {
    let last = window.scrollY;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled(y > 24);
        setHidden(y > 640 && y > last + 4);
        if (y < last - 4 || y < 640) setHidden(false);
        last = y;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Fermeture du menu au changement de page.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const first = menuRef.current?.querySelector<HTMLElement>("a");
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        burgerRef.current?.focus();
      }
      if (e.key === "Tab" && menuRef.current) {
        const items = [burgerRef.current, ...menuRef.current.querySelectorAll<HTMLElement>("a, button")].filter(Boolean) as HTMLElement[];
        const i = items.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && i <= 0) {
          e.preventDefault();
          items[items.length - 1].focus();
        } else if (!e.shiftKey && i === items.length - 1) {
          e.preventDefault();
          items[0].focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const isCurrent = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <>
      <header className="site-header" data-scrolled={scrolled || open} data-hidden={hidden && !open} data-open={open}>
        <div className="container site-header__inner">
          <nav className="nav" aria-label="Navigation principale">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} className="nav__link" aria-current={isCurrent(item.href) ? "page" : undefined}>
                <span className="nav__label">
                  <span>{item.label}</span>
                </span>
              </Link>
            ))}
          </nav>
          <button
            ref={burgerRef}
            type="button"
            className="burger"
            aria-expanded={open}
            aria-controls="menu-mobile"
            aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="burger__lines" aria-hidden="true">
              <span />
              <span />
            </span>
            <span className="burger__text" aria-hidden="true">
              {open ? "Fermer" : "Menu"}
            </span>
          </button>
          <Logo />
          <div className="header-cta">
            {phone ? (
              <a className="header-phone" href={telHref(phone)}>
                <Phone width={15} height={15} />
                <span className="sr-only">Appeler ZD AUTO au</span> {phone}
              </a>
            ) : null}
            <Link className="btn btn--ghost btn--sm" href="/estimation" data-magnetic data-umami-event="cta-entete-estimation">
              Estimer mon véhicule
              <ArrowUpRight width={15} height={15} />
            </Link>
          </div>
        </div>
      </header>
      <div id="menu-mobile" ref={menuRef} className="mobile-menu" data-open={open} aria-hidden={!open} inert={!open}>
        <nav aria-label="Navigation mobile">
          <ul className="mobile-menu__list">
            {NAV.map((item, i) => (
              <li key={item.href} style={{ "--i": i } as React.CSSProperties}>
                <Link
                  href={item.href}
                  className="mobile-menu__link"
                  aria-current={isCurrent(item.href) ? "page" : undefined}
                  onClick={() => setOpen(false)}
                >
                  <small>0{i + 1}</small>
                  <span>{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mobile-menu__foot">
          <p className="mobile-menu__tag">Rachat · Tous états · Marseille</p>
          {phone ? (
            <a className="btn btn--ghost" href={telHref(phone)}>
              <Phone width={18} height={18} /> {phone}
            </a>
          ) : null}
          <Link className="btn btn--primary" href="/estimation" onClick={() => setOpen(false)}>
            Estimer mon véhicule
            <ArrowUpRight width={16} height={16} />
          </Link>
        </div>
      </div>
    </>
  );
}
