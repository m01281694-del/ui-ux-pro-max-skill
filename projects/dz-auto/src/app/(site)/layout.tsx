import type { ReactNode } from "react";
import { Cursor } from "@/components/site/Cursor";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { RevealObserver } from "@/components/site/RevealObserver";
import { ScrollFx } from "@/components/site/ScrollFx";
import { getDb } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const settings = await getSettings(await getDb());
  return (
    <>
      <a href="#contenu" className="skip-link">
        Aller au contenu
      </a>
      <div className="scroll-progress" aria-hidden="true" />
      <Header phone={settings.contact.phone} />
      <main id="contenu" tabIndex={-1}>
        {children}
      </main>
      <Footer settings={settings} />
      <div className="grain" aria-hidden="true" />
      <Cursor />
      <RevealObserver />
      <ScrollFx />
    </>
  );
}
