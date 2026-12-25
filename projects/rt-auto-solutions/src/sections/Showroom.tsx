'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { jantes, lumieres, reperes, teintes, type Choix } from '@/components/3d/reglages'
import type { Pilote } from '@/components/3d/Scene'
import { ouvre } from '@/components/forms/Fenetres'
import { Icone } from '@/components/ui/commun'
import { allerA } from '@/lib/defilement'

gsap.registerPlugin(ScrollTrigger, useGSAP)
const Scene = dynamic(() => import('@/components/3d/Scene'), { ssr: false })

const ETAPES = 4
const mots = ['Pièces neuves', 'Pièces d’occasion', 'Véhicules d’occasion', 'Toutes marques', 'Envoi par colis', 'Depuis 2005']

/** Le téléphone ou l'ordinateur peut-il afficher la voiture en 3D sans peiner ? */
function peut3D() {
  const n = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string }; deviceMemory?: number }
  if (new URLSearchParams(location.search).get('3d') === 'oui') return true
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || n.connection?.saveData || /2g/.test(n.connection?.effectiveType ?? '') || (n.deviceMemory ?? 8) < 3) return false
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    const info = gl?.getExtension('WEBGL_debug_renderer_info')
    return !!gl && !(info && /swiftshader|llvmpipe|basic render/i.test(String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))))
  } catch { return false }
}

function Image3D({ etape, teinte, vu, premier }: { etape: number; teinte: string; vu: boolean; premier?: boolean }) {
  const nom = etape === 3 ? `3-${teinte}` : etape
  return (
    <picture className={`scene__image ${vu ? 'est-vu' : ''}`}>
      <source media="(max-aspect-ratio: 9/10)" srcSet={`/showroom/${nom}-m.webp`} width={780} height={1688} />
      <img src={`/showroom/${nom}.webp`} alt="" width={1920} height={1080} fetchPriority={premier ? 'high' : 'auto'} />
    </picture>
  )
}

export function Showroom() {
  const piste = useRef<HTMLElement>(null)
  const etiquettes = useRef<HTMLDivElement>(null)
  const pilote = useRef<Pilote>({ p: 0, az: 0, el: 0, zoom: 1 })
  const [etape, setEtape] = useState(0)
  const [mode, setMode] = useState<'attente' | 'image' | '3d'>('attente')
  const [pret, setPret] = useState(false)
  const [riche, setRiche] = useState(false)
  const [choix, setChoix] = useState<Choix>({ teinte: 'rouge', jantes: 'chrome', lumiere: 'studio' })

  // La 3D n'arrive qu'une fois la page affichée et le navigateur au repos.
  useEffect(() => {
    let fini = false
    const lance = () => {
      if (fini) return
      setRiche(matchMedia('(min-width: 1024px) and (pointer: fine)').matches)
      setMode(peut3D() ? '3d' : 'image')
    }
    const repos = () => ('requestIdleCallback' in window ? requestIdleCallback(lance, { timeout: 2500 }) : setTimeout(lance, 400))
    if (document.readyState === 'complete') repos()
    else addEventListener('load', repos, { once: true })
    return () => { fini = true; removeEventListener('load', repos) }
  }, [])

  useGSAP(() => {
    ScrollTrigger.create({
      trigger: piste.current, start: 'top top', end: 'bottom bottom',
      onUpdate: ({ progress }) => {
        const p = progress * (ETAPES - 1)
        pilote.current.p = p
        pilote.current.relance?.()
        piste.current!.style.setProperty('--p', String(progress))
        setEtape(Math.round(p))
      },
    })
  }, { scope: piste })

  const va = (i: number) => {
    const s = piste.current!
    allerA(s.offsetTop + ((s.offsetHeight - innerHeight) * i) / (ETAPES - 1))
  }
  const regle = (f: (p: Pilote) => void) => { f(pilote.current); pilote.current.relance?.() }

  // Tourner la voiture au doigt ou à la souris
  const glisse = useRef<{ x: number; y: number } | null>(null)
  const surPret = useCallback(() => setPret(true), [])
  const surPerdu = useCallback(() => { setPret(false); setMode('image') }, [])
  const en3d = mode === '3d'
  const lisible = (i: number) => ({ className: `hero__stage ${etape === i ? 'is-active' : etape > i ? 'is-leaving' : ''}`, inert: etape !== i })

  return (
    <section className="hero" id="accueil" ref={piste} aria-label="Showroom">
      <div className="hero__sticky">
        <div className="scene" aria-hidden="true">
          <span className="hero__watermark">RT</span>
          <Image3D etape={0} teinte="" vu={etape === 0 || (en3d && !pret)} premier />
          {mode === 'image' && [1, 2].map((i) => <Image3D key={i} etape={i} teinte="" vu={etape === i} />)}
          {mode === 'image' && etape > 0 && <Image3D key={choix.teinte} etape={3} teinte={choix.teinte} vu={etape === 3} />}
          {en3d && <div className={`scene__canvas ${pret ? 'est-pret' : ''}`}><Scene pilote={pilote} choix={choix} etiquettes={etiquettes} pret={surPret} perdu={surPerdu} riche={riche} /></div>}
        </div>
        <div className="scene__ombre" aria-hidden="true" />

        {en3d && pret && (
          <div
            className="scene__prise" data-tourne={etape === 3 || undefined} aria-hidden="true"
            onPointerDown={(e) => { if (etape === 3) { glisse.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId) } }}
            onPointerMove={(e) => {
              const g = glisse.current
              if (g) {
                regle((p) => { p.az -= (e.clientX - g.x) * 0.35; if (e.pointerType === 'mouse') p.el = Math.max(-6, Math.min(26, p.el + (e.clientY - g.y) * 0.15)) })
                glisse.current = { x: e.clientX, y: e.clientY }
              }
            }}
            onPointerUp={() => { glisse.current = null }} onPointerCancel={() => { glisse.current = null }}
          />
        )}

        <div className="reperes" ref={etiquettes} inert={etape !== 1}>
          {en3d && pret && reperes.map((r) => <button key={r.piece} type="button" onClick={() => ouvre('piece', { piece: r.nom })} aria-label={`Demander une pièce : ${r.nom}`}><i /><span>{r.nom}</span></button>)}
        </div>

        <div className="hero__content container-fluid">
          <div className="hero__stages">
            <article {...lisible(0)}>
              <p className="eyebrow eyebrow--light"><span className="eyebrow__bar" />L’expertise automobile depuis 2005</p>
              <h1 className="hero__title"><span><b>De la pièce</b></span><span><b><em>au véhicule</em></b></span></h1>
              <p className="hero__text">Votre spécialiste des pièces automobiles neuves et d’occasion et des véhicules d’occasion.</p>
              <div className="hero__ctas">
                <Link className="btn btn--red" href="/#vehicules">Découvrir les véhicules <span className="btn__arrow" aria-hidden="true">→</span></Link>
                <Link className="btn btn--ghost" href="/#pieces">Nos services</Link>
                <button className="btn btn--ghost" type="button" data-open="rendezvous">Prendre rendez-vous</button>
              </div>
            </article>
            <article {...lisible(1)}>
              <p className="eyebrow eyebrow--light"><span className="eyebrow__bar" />Pièces neuves et d’occasion</p>
              <h2 className="hero__title"><span><b>Chaque pièce</b></span><span><b><em>compte</em></b></span></h2>
              <p className="hero__text">{en3d ? 'Touchez une pièce de la voiture pour la demander.' : 'Moteur, freinage, carrosserie, électricité, accessoires.'} Nous la cherchons pour vous, neuve ou d’occasion.</p>
              <div className="hero__ctas">
                <button className="btn btn--red" type="button" data-open="piece">Rechercher une pièce <span className="btn__arrow" aria-hidden="true">→</span></button>
                <Link className="btn btn--ghost" href="/#pieces">Toutes les catégories</Link>
              </div>
            </article>
            <article {...lisible(2)}>
              <p className="eyebrow eyebrow--light"><span className="eyebrow__bar" />Votre solution automobile</p>
              <h2 className="hero__title"><span><b>Toutes</b></span><span><b><em>marques</em></b></span></h2>
              <p className="hero__text">Une solution adaptée à vos besoins, avec un accompagnement personnalisé et une attention particulière portée à la qualité.</p>
              <div className="hero__ctas">
                <Link className="btn btn--red" href="/vehicules">Voir le catalogue <span className="btn__arrow" aria-hidden="true">→</span></Link>
                <button className="btn btn--ghost" type="button" data-open="devis">Demander un devis</button>
              </div>
            </article>
            <article {...lisible(3)}>
              <p className="eyebrow eyebrow--light"><span className="eyebrow__bar" />Showroom {en3d ? '3D' : ''}</p>
              <h2 className="hero__title hero__title--petit"><span><b>À vous de <em>choisir</em></b></span></h2>
              <div className="config">
                <fieldset>
                  <legend>Peinture <span>{teintes.find((t) => t.id === choix.teinte)!.nom}</span></legend>
                  {teintes.map((t) => <label key={t.id} className="pastille" style={{ '--c': t.id === 'rouge' ? '#c3101c' : t.id === 'bleu' ? '#17438f' : t.hex } as React.CSSProperties}><input type="radio" name="teinte" checked={choix.teinte === t.id} onChange={() => setChoix({ ...choix, teinte: t.id })} aria-label={t.nom} /><i /></label>)}
                </fieldset>
                {en3d && (
                  <>
                    <fieldset>
                      <legend>Jantes <span>{jantes.find((t) => t.id === choix.jantes)!.nom}</span></legend>
                      {jantes.map((t) => <label key={t.id} className="pastille" style={{ '--c': t.hex } as React.CSSProperties}><input type="radio" name="jantes" checked={choix.jantes === t.id} onChange={() => setChoix({ ...choix, jantes: t.id })} aria-label={t.nom} /><i /></label>)}
                    </fieldset>
                    <fieldset className="config__lumiere">
                      <legend>Lumière</legend>
                      {lumieres.map((t) => <label key={t.id} className="seg"><input type="radio" name="lumiere" checked={choix.lumiere === t.id} onChange={() => setChoix({ ...choix, lumiere: t.id })} /><span>{t.nom}</span></label>)}
                    </fieldset>
                    <div className="config__vue" role="group" aria-label="Point de vue">
                      <button type="button" className="icon-btn icon-btn--line" aria-label="Tourner à gauche" onClick={() => regle((p) => { p.az += 45 })}><Icone nom="arrow-left" /></button>
                      <button type="button" className="icon-btn icon-btn--line" aria-label="Tourner à droite" onClick={() => regle((p) => { p.az -= 45 })}><Icone nom="arrow-right" /></button>
                      <button type="button" className="icon-btn icon-btn--line" aria-label="Reculer" onClick={() => regle((p) => { p.zoom = Math.min(1.25, p.zoom + 0.15) })}>−</button>
                      <button type="button" className="icon-btn icon-btn--line" aria-label="Approcher" onClick={() => regle((p) => { p.zoom = Math.max(0.7, p.zoom - 0.15) })}>+</button>
                    </div>
                  </>
                )}
              </div>
              <p className="config__note">{en3d && 'Faites glisser la voiture pour la tourner. '}Voiture de démonstration, pas un modèle en vente.</p>
            </article>
          </div>
          <div className="hero__hud">
            <div className="hero__steps">{[...Array(ETAPES).keys()].map((i) => <button key={i} type="button" className={`hero__step ${etape === i ? 'is-active' : ''}`} aria-label={`0${i + 1}, étape sur ${ETAPES}`} aria-current={etape === i ? 'step' : undefined} onClick={() => va(i)}>0{i + 1}</button>)}</div>
            <div className="hero__bar"><span className="hero__bar-fill" /></div>
          </div>
        </div>
        <div className="hero__ticker" aria-hidden="true"><div className="hero__ticker-track">{[0, 1].flatMap((k) => mots.map((t) => <span key={t + k}>{t}<i>✦</i></span>))}</div></div>
      </div>
    </section>
  )
}
