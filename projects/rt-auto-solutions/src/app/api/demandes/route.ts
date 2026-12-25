import { site } from '@/data/site'
import { formulaires, PHOTOS_MAX, POIDS_MAX, redige, TYPES, verifie, type TypeDemande } from '@/lib/demandes'

/**
 * Reçoit les formulaires et les transmet par e-mail avec Resend.
 * Variables : RESEND_API_KEY, EMAIL_EXPEDITEUR (domaine vérifié), EMAIL_DESTINATAIRE (facultatif).
 * Sans clé, répond 503 : le navigateur propose alors d'envoyer la demande depuis sa messagerie.
 */
export async function POST(req: Request) {
  const { RESEND_API_KEY: cle, EMAIL_EXPEDITEUR: de, EMAIL_DESTINATAIRE: vers } = process.env
  const origine = req.headers.get('origin')
  if (origine && new URL(origine).host !== req.headers.get('host')) return Response.json({ erreur: 'origine' }, { status: 403 })
  if (Number(req.headers.get('content-length') ?? 0) > POIDS_MAX + 100_000) return Response.json({ erreur: 'poids' }, { status: 413 })

  let f: FormData
  try { f = await req.formData() } catch { return Response.json({ erreur: 'format' }, { status: 400 }) }
  const type = f.get('formulaire') as TypeDemande
  if (!TYPES.includes(type)) return Response.json({ erreur: 'type' }, { status: 400 })
  // Champ piège, invisible pour un humain.
  if (f.get('site_web')) return Response.json({ ok: true })

  const valeurs = Object.fromEntries(formulaires[type].champs.map((c) => [c.nom, typeof f.get(c.nom) === 'string' ? String(f.get(c.nom)) : '']))
  const erreurs = verifie(type, valeurs)
  if (f.get('consentement') !== 'on') erreurs.consentement = 'Votre accord est nécessaire.'
  if (Object.keys(erreurs).length) return Response.json({ erreurs }, { status: 422 })

  const photos = f.getAll('photos').filter((p): p is File => p instanceof File && p.size > 0)
  if (photos.length > PHOTOS_MAX || photos.some((p) => !/^image\/(jpeg|png|webp)$/.test(p.type)) || photos.reduce((s, p) => s + p.size, 0) > POIDS_MAX)
    return Response.json({ erreurs: { photos: 'Photos refusées : 6 images JPG, PNG ou WEBP, 4 Mo au total.' } }, { status: 422 })

  if (!cle || !de) return Response.json({ erreur: 'non_configure' }, { status: 503 })
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: de, to: [vers || site.email], reply_to: valeurs.email,
      subject: `${formulaires[type].surtitre} : ${valeurs.nom}`.replace(/[\r\n]+/g, ' '),
      text: redige(type, valeurs),
      attachments: await Promise.all(photos.map(async (p, i) => ({ filename: `photo-${i + 1}.${p.type.split('/')[1]}`, content: Buffer.from(await p.arrayBuffer()).toString('base64') }))),
    }),
  })
  if (!r.ok) {
    console.error('Envoi refusé', r.status)
    return Response.json({ erreur: 'envoi' }, { status: 502 })
  }
  return Response.json({ ok: true })
}
