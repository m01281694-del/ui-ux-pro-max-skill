'use client'

import Link from 'next/link'
import { useEffect, useId, useRef, useState } from 'react'
import { Icone } from '@/components/ui/commun'
import { site } from '@/data/site'
import { formulaires, PHOTOS_MAX, POIDS_MAX, redige, verifie, type Champ, type TypeDemande } from '@/lib/demandes'

/** Réduit une photo avant l'envoi : 1600 px, JPEG. */
async function allege(f: File) {
  const b = await createImageBitmap(f)
  const e = Math.min(1, 1600 / Math.max(b.width, b.height))
  const c = document.createElement('canvas')
  c.width = Math.round(b.width * e); c.height = Math.round(b.height * e)
  c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height)
  b.close()
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.78))
  return blob ? new File([blob], f.name.replace(/\.\w+$/, '.jpg'), { type: 'image/jpeg' }) : f
}

type Etat = { nom: 'saisie' } | { nom: 'envoi' } | { nom: 'envoye' } | { nom: 'messagerie'; texte: string; sujet: string; photos: number }

export function Formulaire({ type, valeurs = {} }: { type: TypeDemande; valeurs?: Record<string, string> }) {
  const uid = useId()
  const F = formulaires[type]
  const ref = useRef<HTMLFormElement>(null)
  const suite = useRef<HTMLDivElement>(null)
  const [erreurs, setErreurs] = useState<Record<string, string>>({})
  const [photos, setPhotos] = useState<{ f: File; url: string }[]>([])
  const [etat, setEtat] = useState<Etat>({ nom: 'saisie' })
  const [copie, setCopie] = useState('')
  const urls = useRef<string[]>([])
  useEffect(() => () => urls.current.forEach(URL.revokeObjectURL), [])
  useEffect(() => { if (etat.nom === 'envoye' || etat.nom === 'messagerie') suite.current?.focus() }, [etat])

  const lit = () => Object.fromEntries([...new FormData(ref.current!)].filter(([, v]) => typeof v === 'string')) as Record<string, string>
  const controle = () => {
    const v = lit()
    const e = verifie(type, v)
    if (v.consentement !== 'on') e.consentement = 'Votre accord est nécessaire pour traiter la demande.'
    return e
  }

  async function ajoute(liste: FileList | null) {
    const refus: string[] = []
    const ok: { f: File; url: string }[] = []
    for (const f of [...(liste ?? [])]) {
      if (photos.length + ok.length >= PHOTOS_MAX) { refus.push(`${PHOTOS_MAX} photos maximum.`); break }
      if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { refus.push(`${f.name} : format non accepté (JPG, PNG ou WEBP).`); continue }
      try {
        const p = await allege(f)
        const url = URL.createObjectURL(p)
        urls.current.push(url)
        ok.push({ f: p, url })
      } catch { refus.push(`${f.name} : image illisible.`) }
    }
    const tout = [...photos, ...ok]
    if (tout.reduce((s, p) => s + p.f.size, 0) > POIDS_MAX) refus.push('Photos trop lourdes au total : retirez-en une.')
    else setPhotos(tout)
    setErreurs((e) => ({ ...e, photos: refus.join(' ') }))
  }

  async function envoie(ev: React.FormEvent) {
    ev.preventDefault()
    const e = controle()
    setErreurs(e)
    const premier = Object.keys(e).find((k) => e[k])
    if (premier) { ref.current!.querySelector<HTMLElement>(`[name="${premier}"]`)?.focus(); return }
    const v = lit()
    const corps = new FormData(ref.current!)
    corps.delete('photos')
    photos.forEach((p) => corps.append('photos', p.f))
    corps.set('formulaire', type)
    setEtat({ nom: 'envoi' })
    try {
      const r = await fetch('/api/demandes', { method: 'POST', body: corps })
      if (r.ok) return setEtat({ nom: 'envoye' })
      if (r.status === 422) { setErreurs((await r.json()).erreurs ?? {}); return setEtat({ nom: 'saisie' }) }
    } catch { /* hors ligne : on passe par la messagerie */ }
    setEtat({ nom: 'messagerie', texte: redige(type, v), sujet: `${F.surtitre} : ${v.nom}`, photos: photos.length })
  }

  if (etat.nom === 'envoye' || etat.nom === 'messagerie') {
    return (
      <div className="success" ref={suite} tabIndex={-1}>
        <div className="success__icon"><Icone nom={etat.nom === 'envoye' ? 'check' : 'mail'} /></div>
        {etat.nom === 'envoye' ? (
          <><h3>Demande envoyée</h3><p>Merci. RT AUTO SOLUTIONS a reçu votre demande et revient vers vous.</p></>
        ) : (
          <>
            <h3>Votre demande est prête</h3>
            <p>Il reste à l’envoyer depuis votre messagerie, à {site.email}.{etat.photos > 0 && ` Pensez à y joindre ${etat.photos > 1 ? `vos ${etat.photos} photos` : 'votre photo'}.`}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <a className="btn btn--red" href={`mailto:${site.email}?subject=${encodeURIComponent(etat.sujet)}&body=${encodeURIComponent(etat.texte.replace(/\n/g, '\r\n'))}`}>Ouvrir ma messagerie</a>
              <button type="button" className="btn btn--ghost" onClick={() => navigator.clipboard.writeText(etat.texte).then(() => setCopie('Demande copiée'), () => setCopie('Copie impossible'))}>{copie || 'Copier la demande'}</button>
            </div>
          </>
        )}
        <button type="button" className="link-btn mt-6 min-h-11" onClick={() => setEtat({ nom: 'saisie' })}>Faire une autre demande</button>
      </div>
    )
  }

  const id = (n: string) => `${uid}${n}`
  const commun = (c: Champ) => ({
    id: id(c.nom), name: c.nom, defaultValue: valeurs[c.nom] ?? '', required: c.requis, placeholder: c.aide,
    'aria-invalid': !!erreurs[c.nom] || undefined, 'aria-describedby': erreurs[c.nom] ? id(`e-${c.nom}`) : undefined,
  })
  const erreur = (n: string) => (erreurs[n] ? <p className="field__error" id={id(`e-${n}`)}>{erreurs[n]}</p> : null)
  const etoile = (c: Champ) => c.requis && <span aria-hidden="true"> *</span>

  return (
    <form
      ref={ref} className="form form--grille" noValidate onSubmit={envoie}
      onChange={(ev) => {
        const n = (ev.target as unknown as HTMLInputElement).name
        if (n !== 'photos' && erreurs[n]) setErreurs((e) => ({ ...e, [n]: controle()[n] ?? '' }))
      }}
    >
      {F.champs.map((c) => {
        const cl = `field part-${c.part ?? 1} ${erreurs[c.nom] ? 'has-error' : ''}`
        if (c.type === 'choix')
          return (
            <fieldset key={c.nom} className={`${cl} field--radios`}>
              <legend>{c.label}{etoile(c)}</legend>
              {c.options!.map((o) => <label key={o} className="radio"><input type="radio" name={c.nom} value={o} defaultChecked={valeurs[c.nom] === o} required={c.requis} /><span>{o}</span></label>)}
              {erreur(c.nom)}
            </fieldset>
          )
        if (c.type === 'photos')
          return (
            <div key={c.nom} className={cl}>
              <label className="upload" htmlFor={id('photos')}>
                <Icone nom="upload" />
                <span className="upload__text">{c.label}<small>JPG, PNG ou WEBP. Les photos sont allégées avant l’envoi.</small></span>
                <input id={id('photos')} name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(ev) => { ajoute(ev.target.files); ev.target.value = '' }} />
              </label>
              {photos.length > 0 && (
                <ul className="apercus">
                  {photos.map((p, i) => (
                    <li key={p.url}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- aperçu local */}
                      <img src={p.url} alt={`Photo ${i + 1}`} />
                      <button type="button" aria-label={`Retirer la photo ${i + 1}`} onClick={() => setPhotos((l) => l.filter((x) => x !== p))}><Icone nom="close" /></button>
                    </li>
                  ))}
                </ul>
              )}
              {erreur('photos')}
            </div>
          )
        return (
          <div key={c.nom} className={cl}>
            <label htmlFor={id(c.nom)}>{c.label}{etoile(c)}</label>
            {c.type === 'zone' ? <textarea rows={4} {...commun(c)} />
              : c.type === 'liste' ? <select {...commun(c)}><option value="">Choisir…</option>{c.options!.map((o) => <option key={o}>{o}</option>)}</select>
              : <input {...commun(c)} autoComplete={c.auto} type={c.type === 'email' || c.type === 'tel' || c.type === 'date' ? c.type : 'text'} inputMode={c.type === 'annee' || c.type === 'nombre' ? 'numeric' : undefined} />}
            {erreur(c.nom)}
          </div>
        )
      })}
      <input className="sr-only" name="site_web" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <div className={`field field--check part-1 ${erreurs.consentement ? 'has-error' : ''}`}>
        <input id={id('ok')} name="consentement" type="checkbox" required aria-describedby={erreurs.consentement ? id('e-consentement') : undefined} />
        <label htmlFor={id('ok')}>J’accepte que mes données soient utilisées pour traiter ma demande (<Link href="/informations-legales#confidentialite">politique de confidentialité</Link>).</label>
        {erreur('consentement')}
      </div>
      <button className="btn btn--red btn--block part-1" type="submit" disabled={etat.nom === 'envoi'}>{etat.nom === 'envoi' ? 'Envoi…' : F.bouton} <span className="btn__arrow" aria-hidden="true">→</span></button>
      <p className="form__legal part-1">* Champs obligatoires.</p>
    </form>
  )
}
