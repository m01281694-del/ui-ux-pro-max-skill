const $ = (s, r = document) => r.querySelector(s)
const tete = $('.tete'), menu = $('.menu'), form = $('form'), suite = $('.suite')

// En-tête : fond sombre dès qu'on quitte le haut de page.
const pose = () => tete.classList.toggle('pose', scrollY > 40)
addEventListener('scroll', pose, { passive: true })
pose()

// Rubrique en cours.
const liens = [...document.querySelectorAll('.liens a')]
const vu = new IntersectionObserver((es) => es.forEach((e) => {
  const a = liens.find((l) => l.hash === '#' + e.target.id)
  if (a) e.isIntersecting ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')
}), { rootMargin: '-50% 0px -50% 0px' })
document.querySelectorAll('main > section').forEach((s) => vu.observe(s))

// Menu du téléphone.
$('.ouvre').onclick = () => menu.showModal()
$('.ferme').onclick = () => menu.close()
menu.onclick = (e) => { if (e.target === menu || e.target.closest('a')) menu.close() }

// Chaque bouton d'univers choisit la bonne recherche dans le formulaire.
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-objet]')
  if (b) form.objet.value = b.dataset.objet
})

const erreurs = { detail: 'Décrivez la pièce ou le véhicule recherché.', nom: 'Indiquez votre nom.' }
const verifie = (c) => {
  const vide = !c.value.trim()
  c.setAttribute('aria-invalid', vide)
  $('#e-' + c.id).textContent = vide ? erreurs[c.id] : ''
  return !vide
}
for (const id in erreurs) form[id].addEventListener('input', () => form[id].ariaInvalid === 'true' && verifie(form[id]))

form.onsubmit = (e) => {
  e.preventDefault()
  const faux = Object.keys(erreurs).map((id) => form[id]).filter((c) => !verifie(c))
  if (faux.length) return faux[0].focus()
  const v = (n) => form[n].value.trim()
  const texte = [
    'Bonjour,', '', v('detail'), '',
    'Recherche : ' + v('objet'),
    v('vehicule') && 'Véhicule : ' + v('vehicule'),
    v('annee') && 'Année : ' + v('annee'), '',
    v('nom'), v('tel') && 'Téléphone : ' + v('tel'),
  ].filter((l) => typeof l === 'string').join('\r\n').replace(/(\r\n){3,}/g, '\r\n\r\n')
  const objet = [v('objet'), v('vehicule')].filter(Boolean).join(', ')
  const adresse = 'rtautosolutions13@gmail.com'
  location.href = `mailto:${adresse}?subject=${encodeURIComponent(objet)}&body=${encodeURIComponent(texte)}`
  suite.innerHTML = '<p>Votre messagerie ne s’est pas ouverte ? Copiez la demande et envoyez-la à <strong></strong>.</p><button class="btn blanc" type="button">Copier la demande</button>'
  $('strong', suite).textContent = adresse
  $('button', suite).onclick = async (ev) => {
    try { await navigator.clipboard.writeText(texte); ev.target.textContent = 'Demande copiée' }
    catch { ev.target.textContent = 'Copie impossible sur cet appareil' }
  }
}
