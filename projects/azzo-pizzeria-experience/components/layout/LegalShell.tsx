import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Wordmark } from '@/components/ui/Icons'
import { Footer } from '@/components/layout/Footer'
import { LEGAL } from '@/data/site'

/** Placeholder clearly marked « à compléter » — never a guessed value. */
export function Todo({ k, label }: { k?: keyof typeof LEGAL; label: string }) {
  const v = k ? LEGAL[k] : ''
  if (v) return <>{v}</>
  return <span className="todo">[À compléter : {label}]</span>
}

export function LegalShell({ title, lead, children }: { title: string; lead: ReactNode; children: ReactNode }) {
  return (
    <>
      <header className="border-b border-line">
        <div className="mx-auto flex h-20 max-w-[1600px] items-center justify-between px-5 sm:px-8">
          <Link href="/" aria-label="AZZO PIZZERIA, accueil">
            <Wordmark />
          </Link>
          <Link href="/" className="btn btn-ghost h-11 px-4 text-sm">
            <ArrowLeft className="size-4" aria-hidden="true" /> Retour au site
          </Link>
        </div>
      </header>
      <main id="contenu" className="mx-auto max-w-3xl px-5 py-20 sm:px-8 sm:py-28">
        <h1 className="font-display text-[clamp(2.8rem,7vw,5.2rem)] leading-[0.92]">{title}</h1>
        <p className="mt-6 text-lg leading-relaxed text-muted">{lead}</p>
        <div className="legal mt-14">{children}</div>
      </main>
      <Footer />
    </>
  )
}
