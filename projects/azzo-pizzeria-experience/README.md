# AZZO PIZZERIA — l’expérience

Site vitrine cinématique et interactif d’AZZO PIZZERIA (Les Pennes-Mirabeau) :
film d’ouverture, pizza qui se décompose ingrédient par ingrédient, fromage qui file au défilement,
histoire en défilement horizontal, carte interactive avec panier, galerie et accès.

Ce site a remplacé l’ancien site statique à l’adresse azzo-pizzeria.vercel.app (projet Vercel
`azzo-pizzeria`) ; le code de l’ancien reste dans `../azzo-pizzeria`. Ses anciennes adresses
(`/index.html`, `/mentions-legales.html`, `/confidentialite.html`, images de partage, icônes) sont
redirigées dans `next.config.ts`, et ses ancres (`#contact`, `#pizzas`, `#pizza-du-mois`…) mènent à
la bonne section. Comme l’ancien, il n’est pas indexé par les moteurs de recherche tant que ce
n’est pas demandé.

## Démarrer

Node.js 22 ou plus récent.

```bash
npm install
npm run dev         # http://localhost:3000
npm run typecheck   # TypeScript
npm run lint        # ESLint (règles React Compiler comprises)
npm run build && npm start
```

## Pile technique

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript · Tailwind CSS 4 · GSAP 3
(ScrollTrigger, SplitText) · Lenis · Motion · Three.js + React Three Fiber + Drei · Zod · Lucide.

Polices : Bodoni Moda (titres) et Manrope (texte). Le signe € est toujours dessiné avec Manrope
(`app/fonts/manrope-euro.woff2`, 1 Ko, U+20AC seulement) : dans Bodoni Moda ses barres sont des
filets et « 9 € » se lisait « 9 C ».

## Où modifier les informations réelles

Tout ce qui concerne l’établissement est centralisé ; rien n’est écrit en dur dans les sections.

| Fichier | Contenu |
| --- | --- |
| `data/site.ts` | adresse, téléphones, horaires, livraison, Instagram, offres, avertissement alcool, **mentions légales (`LEGAL`)** |
| `data/menu.ts` | la carte complète : noms, ingrédients, prix (en centimes), boissons, dessert |
| `data/media.ts` | photos réelles, images IA et photos d’illustration, avec leur mention |
| `data/anatomy.ts` | ingrédients de la séquence « Anatomie » (Végétarienne) |
| `data/film.ts` | film du hero : plans, sources vidéo, affiches |

Règles : ne jamais inventer une donnée. Un champ de `LEGAL` laissé vide s’affiche
« [À compléter : …] » sur les pages légales ; c’est volontaire. Les prix et ingrédients
ne changent qu’à partir de la carte réelle de l’établissement.

À compléter par l’établissement (`data/site.ts` → `LEGAL`) : dénomination, forme juridique,
capital, siège, SIREN/SIRET, RCS, TVA, e-mail, directeur de la publication, hébergeur
(nom, adresse, téléphone), crédits des photos réelles. Les durées de conservation sont aussi
à préciser dans `app/confidentialite/page.tsx`.

## Images : ce qui est réel, ce qui ne l’est pas

- **Photos réelles AZZO** (badge « Photo réelle ») : devanture, four, pizzas en boîte, Végétarienne.
- **Images générées par IA** (badge « Image IA » / mention « Vidéo générée par IA ») : le film du hero
  et ses images fixes, la séquence du fromage, le fond de la séquence Anatomie, les lamelles de poivron
  et les oignons de cette séquence. Toutes sont réalisées d’après la Végétarienne réelle et signalées
  comme non contractuelles.
- **Photos d’illustration** (Unsplash, crédits dans le pied de page et les mentions légales) : chapitres
  de l’histoire et ingrédients détourés.
- Les olives de la séquence Anatomie sont des modèles 3D.

Aucune photo réelle n’est associée à une autre pizza que la sienne ; aucune composition n’est déduite
d’une photo.

## Commande en ligne

### Aujourd’hui

La commande se fait **par téléphone uniquement**. Le panier aide à préparer l’appel : il calcule un
sous-total indicatif, affiche les offres sans les appliquer, puis génère un récapitulatif à lire ou à
copier, avec les deux numéros. Aucune commande n’est envoyée et aucun paiement n’est demandé.
Le panier est gardé dans le navigateur (`localStorage`, clé `azzo-panier-v1`, contenu seulement) ;
le nom et le téléphone saisis restent en mémoire dans la page et ne sont ni enregistrés ni envoyés.

`/api/orders` existe déjà, mais refuse tout (`503 ORDERING_DISABLED`) tant que le service n’est pas
configuré : le site ne prétend jamais qu’une commande est partie.

### Architecture prévue pour l’activer

1. **Contrat partagé** — `lib/order.ts` : schéma Zod de la commande (lignes, retrait/livraison,
   client, heure, note), mêmes règles côté navigateur et côté serveur. Le serveur **recalcule toujours
   les prix** depuis `data/menu.ts` : un client n’envoie jamais de montant.
2. **Réception** — implémenter `deliver()` dans `app/api/orders/route.ts` selon l’outil choisi par la
   pizzeria : e-mail transactionnel vers la boîte de commandes, logiciel de caisse ou plateforme de
   commande (via son API), ou base de données + notification. Ajouter alors un identifiant de commande,
   une protection anti-abus (limite de débit) et un accusé de réception réel.
3. **Paiement (facultatif)** — uniquement via une page de paiement hébergée par un prestataire
   (session créée côté serveur à partir du total recalculé, confirmation par webhook signé).
   Aucune donnée de carte ne transite par ce site.
4. **Activation** — `ORDERING_ENABLED=true` (serveur) et `NEXT_PUBLIC_ORDERING_ENABLED=true`
   (affiche le bouton d’envoi), uniquement une fois la réception testée de bout en bout.
5. **Avant d’ouvrir** — conditions générales de vente, mise à jour de la politique de confidentialité
   (données collectées, durée, destinataires), information sur les allergènes.

## Accessibilité, mouvement et repli

- **Mouvement réduit** (réglage système) : pas de défilement doux, film en pause sur son affiche,
  Anatomie et fromage en version fixe, aucune animation continue.
- **Sans WebGL** (ou `?nowebgl` dans l’adresse) : versions photographiques fixes, sans canvas.
- **Réseau économe** (Data Saver, 2G) : le film ne se lance pas tout seul ; il reste un bouton lecture.
- Clavier : lien d’évitement, focus visible, dialogues (panier, personnalisation, galerie) avec
  piège du focus, Échap et retour du focus.
- Contrastes vérifiés (axe-core : 0 violation sur l’accueil, les dialogues et les pages légales).
- Fluidité : aucun flou d’arrière-plan ni mode de fusion recalculé à chaque image au-dessus du film,
  de la scène 3D ou des cartes ; résolution de la scène 3D réglée selon l’appareil (de 1 à 1,75) ;
  braises 3D sur ordinateur seulement ; défilement et scènes amortis (Lenis, GSAP).

## SEO et indexation

- `noindex` partout (en-tête `X-Robots-Tag`, balise robots, `robots.txt`) tant que
  `NEXT_PUBLIC_SITE_INDEXABLE` n’est pas `true`.
- Pour en faire l’adresse officielle : définir `NEXT_PUBLIC_SITE_URL` (sitemap, liens canoniques)
  puis `NEXT_PUBLIC_SITE_INDEXABLE=true`.
- Données structurées `Restaurant` (JSON-LD) construites depuis `data/site.ts`.

## Structure

```
app/            pages (accueil, mentions légales, confidentialité, 404), API, robots, sitemap, manifeste
sections/       sections de l’accueil (Hero, Manifesto, Anatomy, CheesePull, Story, Menu, Offers, Gallery, Visit)
components/     3D (IngredientBurst, EmberField), panier, mise en page, animations, interface
data/           informations réelles et contenus (source unique)
lib/            panier, commande, formats, GSAP, médias, filtres de la carte
hooks/          requêtes média, WebGL, réseau, visibilité, film
public/         film (AV1 / HEVC / H.264, carré et large), images, détourages, histoire
```

## Vérifications faites

TypeScript, ESLint et build sans erreur ; 80 tests de comportement (intro, navigation, carte, filtres,
recherche, personnalisation, panier, récapitulatif, confidentialité, galerie, carte Google après
consentement, piège du focus au clavier, mouvement réduit, sans WebGL, pages légales, 404, API, robots,
anciennes adresses et ancres du premier site) ; 5 tailles d’écran sans erreur ni débordement horizontal ;
axe-core sans violation ; Lighthouse en ligne : ordinateur performance 93, mobile 73, accessibilité et
bonnes pratiques 100.
