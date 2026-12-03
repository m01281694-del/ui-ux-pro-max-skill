# DZ AUTO — Drive the experience

Site web de DZ AUTO (achat et revente de véhicules automobiles, Marseille et environs) :
site public cinématique (vraies photographies, narration en 7 temps, défilement horizontal), catalogue administrable,
fiches véhicules avec vue 360° (à partir de vraies séquences photo),
formulaire de contact enregistré en base, et espace d'administration sécurisé.

> **Aucune information commerciale n'a été inventée.** Téléphone, adresse, horaires,
> raison sociale, SIRET, réseaux sociaux, hébergeur… sont **vides par défaut** et se
> renseignent dans `/admin/parametres`. Tant qu'un champ est vide, il n'apparaît nulle
> part (ni dans les pages, ni dans les données structurées).
>
> Les photos d'ambiance (accueil, présentation) sont des **photos d'illustration** issues de
> Pexels (licence Pexels, crédits dans les mentions légales) : elles sont légendées comme telles
> et ne représentent aucun véhicule à vendre.

---

## 1. Architecture

| Élément | Choix |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript strict |
| Animation | CSS (scroll-driven animations, transitions) + ~3 Ko de JS (`ScrollFx` : variable `--p` par section) — aucune bibliothèque 3D ou d'animation |
| Base de données | PostgreSQL (`DATABASE_URL`) ou PGlite embarqué en local (aucune installation) |
| Photos | Vercel Blob (`BLOB_READ_WRITE_TOKEN`) ou disque local (`storage/uploads`) |
| Images | sharp : 3 tailles WebP (2000/1280/640 px), métadonnées EXIF/GPS supprimées |
| E-mail | Resend (facultatif) — les demandes sont enregistrées même sans e-mail |
| Tests | Vitest (unitaires/intégration) + Playwright (bout en bout, build de production) |

```
src/
├── app/
│   ├── (site)/                 pages publiques : accueil, vehicules, vehicules/[slug],
│   │                           a-propos, contact, mentions-legales, politique-de-confidentialite
│   ├── admin/                  connexion + (panel)/ : tableau de bord, véhicules, demandes,
│   │                           paramètres, compte — actions serveur dans admin/actions.ts
│   ├── api/admin/upload/       envoi sécurisé des photos
│   ├── media/[...key]/         service des photos en stockage local
│   ├── actions/contact.ts      action serveur du formulaire public
│   ├── sitemap.ts, robots.ts   SEO (indexation pilotée depuis l'admin)
├── components/                 site/, home/, vehicles/, forms/, admin/
├── lib/                        db, auth, repo (requêtes SQL), validation (zod), storage,
│                               images, mail, settings, rate-limit, structured-data
├── proxy.ts                    CSP avec nonce + redirection optimiste de /admin
└── styles/                     globals.css (design system), admin.css
migrations/                     schéma SQL versionné
scripts/                        migrate, create-admin, purge, make-og-image
tests/unit, tests/e2e           Vitest, Playwright
```

### Sécurité (résumé)
- Mots de passe : scrypt + sel, 12 caractères min. et 3 types de caractères ; aucun mot de passe dans le code.
- Sessions : jeton aléatoire stocké **haché** (SHA-256), cookie `__Host-` `HttpOnly` `Secure` `SameSite=Lax`, révocables depuis « Compte ».
- Chaque page et chaque action d'administration revérifient la session côté serveur.
- Limitation de débit (connexion, contact) ; formulaire public : champ piège, jeton signé HMAC avec délai minimal, validation zod côté serveur.
- Envoi de photos : session + même origine + en-tête dédié, taille/nombre limités, décodage réel par sharp (un faux fichier est refusé), nettoyage en cas d'échec.
- En-têtes : CSP stricte avec nonce, HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` ; `/admin` en `noindex` + `no-store`.
- Aucun secret côté client : seules des variables serveur sont lues.

---

## 2. Démarrage local

Prérequis : Node.js ≥ 20.9.

```bash
cd projects/dz-auto
npm install
cp .env.example .env.local        # puis compléter si besoin (tout est facultatif en local)
npm run db:migrate                # crée la base locale PGlite dans .data/pglite
npm run admin:create              # crée le premier administrateur (mot de passe masqué)
npm run dev                       # http://localhost:3000
```

En local sans `AUTH_SECRET`, un secret de développement est utilisé ; **en production
`AUTH_SECRET` est obligatoire** : sans lui, connexion et formulaire de contact
renvoient une erreur au lieu de fonctionner avec un secret faible.

> PGlite n'accepte qu'un processus à la fois : arrêtez `npm run dev` avant de lancer
> `db:migrate`, `admin:create` ou `data:purge` sur la base locale.

---

## 3. Création d'un administrateur

```bash
npm run admin:create                 # interactif : e-mail + mot de passe masqué (2 fois)
npm run admin:create -- --reset      # réinitialise le mot de passe d'un compte existant
                                     # (ferme toutes ses sessions)
```

Mode non interactif (déploiement, CI) — variables définies **uniquement le temps de la commande** :

```bash
ADMIN_EMAIL=vous@domaine.fr ADMIN_PASSWORD='…' DATABASE_URL='postgres://…' npm run admin:create
```

Le mot de passe n'est jamais affiché ni écrit sur disque. Ensuite : `/admin/connexion`.

---

## 4. Variables d'environnement

Voir `.env.example` (commenté). Résumé :

| Variable | Obligatoire | Rôle |
| --- | --- | --- |
| `AUTH_SECRET` | **oui en production** | Secret serveur (≥ 32 caractères) : jetons de formulaire, clés de limitation |
| `SITE_URL` | recommandé | URL publique (canonical, sitemap, Open Graph) |
| `DATABASE_URL` | **oui sur Vercel** | PostgreSQL ; vide = PGlite local |
| `BLOB_READ_WRITE_TOKEN` | **oui sur Vercel** | Stockage des photos ; vide = disque local |
| `RESEND_API_KEY`, `MAIL_FROM` | non | Notification e-mail des nouvelles demandes |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | recommandé | Anti-robot Cloudflare Turnstile sur les formulaires (vérifié côté serveur) |
| `UMAMI_WEBSITE_ID` (`UMAMI_SCRIPT_URL`) | non | Mesure d'audience Umami sans cookie (site public uniquement) |
| `NOTIFY_EMAIL` | non | Destinataire par défaut (l'adresse saisie dans l'admin est prioritaire) |
| `PGLITE_DIR`, `STORAGE_DIR` | non | Emplacements locaux |
| `DATABASE_POOL_MAX`, `DATABASE_SSL_REJECT_UNAUTHORIZED` | non | Réglages PostgreSQL |

---

## 5. Déploiement (Vercel recommandé)

**Le site n'a pas été déployé.** Étapes à réaliser par le titulaire du compte :

1. Créer un projet Vercel à partir du dépôt, **Root Directory : `projects/dz-auto`**.
2. Ajouter une base **PostgreSQL** (Neon, Supabase, Vercel Postgres…) → `DATABASE_URL`.
3. Ajouter un store **Vercel Blob** → `BLOB_READ_WRITE_TOKEN` (injecté automatiquement).
4. Définir `AUTH_SECRET` (générer : `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`) et `SITE_URL`.
5. Appliquer le schéma et créer l'administrateur depuis votre poste, avec la `DATABASE_URL` de production :
   ```bash
   DATABASE_URL='postgres://…' npm run db:migrate
   DATABASE_URL='postgres://…' npm run admin:create
   ```
   (Le serveur applique aussi les migrations au premier démarrage, de façon idempotente.)
6. Déployer, puis dans `/admin/parametres` : renseigner les informations légales et de contact,
   l'e-mail de notification, puis **activer l'indexation** (désactivée par défaut).

Notes :
- Limite Vercel de 4,5 Mo par requête : les photos plus lourdes sont **réduites dans le navigateur**
  (≤ 2600 px, JPEG) avant l'envoi, puis retraitées côté serveur.
- Autre hébergeur Node (VPS…) : `npm run build && npm start` derrière HTTPS ; le stockage local
  et PGlite fonctionnent si le disque est persistant (sauvegardez `.data/` et `storage/`).

### Purge RGPD
`npm run data:purge` supprime les demandes plus anciennes que la durée de conservation
(réglable, 12 mois par défaut), les sessions expirées, les compteurs anti-abus et les photos
orphelines. `npm run data:purge -- --dry-run` pour simuler. À planifier (cron mensuel, ou
tâche planifiée de l'hébergeur).

---

## 6. Tests

```bash
npm run lint          # ESLint
npm run typecheck     # TypeScript
npm test              # Vitest — 38 tests (auth, validation, contact, véhicules, images, stockage)
npm run build         # build de production
npm run test:e2e      # Playwright — 33 tests sur le build de production
```

Les tests e2e démarrent `next start` sur le port 3210 avec une base et un stockage
**temporaires** (`$TMPDIR/dz-auto-e2e`, recréés à chaque lancement) : ils ne touchent
jamais `.data/` ni `storage/`. Ils couvrent : navigation, intro passable, scène WebGL réelle,
repli sans WebGL, mouvement réduit, catalogue vide, pages légales, 404, en-têtes de sécurité,
robots/sitemap/canonical, formulaire de contact (validation, enregistrement, anti-spam),
protection de l'admin (redirections, faux cookie, upload non authentifié), connexion refusée,
création d'un véhicule, brouillon invisible, envoi de photos (WebP générés, faux fichier refusé),
publication, filtre, véhicule vendu jamais « disponible », suppression avec nettoyage des fichiers,
vue 360° (envoi d'une séquence, rotation souris/clavier, suppression), onglets collants de la fiche, narration (mot à mot, défilement horizontal, parcours tracé),
déconnexion, héros mobile (recadrage portrait léger), menu mobile, absence de débordement horizontal.

---

## 7. Direction artistique, mouvement, photos et vue 360°

- **Direction artistique** (`src/styles/premium.css`, chargée après `globals.css`) : noir profond, anthracite,
  gris métal, l'orange réservé aux filets et index ; angles vifs, boutons rectangulaires, typographie Archivo
  large (maigre + gras), légendes en bas à gauche, aucune ombre portée.
- **Accueil en 7 temps** : héros (logo dessiné, titre mot à mot, onglets de sections), présentation (phrase
  qui s'allume au fil de la lecture), sélection (véhicules en ligne, ou salle d'exposition vide honnête),
  démarche (panneaux horizontaux épinglés), accompagnement (parcours tracé au défilement), contact, pied de page.
- **Mouvement** : `src/components/site/ScrollFx.tsx` fixe `--p` (0 → 1) sur chaque `[data-scrub]` ; tout le
  rendu est en CSS. « Réduire les animations » : état final immédiat, démarche en colonne.

- **Héros et ambiance** : `public/visuals/*` — photos Pexels optimisées (AVIF + WebP, 3 tailles,
  recadrage portrait dédié au mobile pour le héros). Image du héros préchargée en priorité.
- **Vue 360°** (fiche véhicule) : dans l'admin, section « Vue 360° », envoyer 12 à 72 **vraies photos**
  prises en tournant autour du véhicule (même hauteur, même cadrage, 24 à 36 recommandées ; l'ordre
  suit le nom des fichiers). La vue n'apparaît sur la fiche qu'à partir de 12 images ; sinon la
  galerie photo est seule affichée. Chargement progressif (1 image sur 8 d'abord), différé jusqu'à
  l'approche de la zone, à la demande en mode « économie de données ».

---

## 8. Conformité et pré-lancement

- **Pages légales** : mentions légales, politique de confidentialité (liste des prestataires déduite de la
  configuration réelle : Vercel, Supabase, Resend, Cloudflare, Umami), CGU (`/conditions-generales-utilisation`).
  L'identité de l'entreprise vient de `/admin/parametres` ; les champs manquants sont signalés « à compléter ».
- **Cookies** : aucun cookie sur le site public (vérifié par un test e2e). Umami fonctionne sans cookie et respecte
  « Do Not Track » ; l'opposition est proposée sur la page confidentialité. Aucun bandeau n'est donc requis.
  Si un outil à cookies (GA4, pixel publicitaire…) était ajouté, un bandeau de consentement deviendrait obligatoire.
- **Anti-spam** : champ piège + jeton signé avec délai minimal + limitation de débit + Turnstile (si configuré).
- **SEO** : titre, description, canonique, Open Graph et Twitter Card sur chaque page ; favicon (.ico, SVG),
  apple-touch-icon, manifeste ; sitemap et robots pilotés par l'interrupteur d'indexation de l'admin.
- **Audit** (build de production) : axe-core WCAG 2.1 AA sans violation sur toutes les pages publiques (desktop et mobile),
  aucun lien interne cassé, aucun secret dans le JavaScript client.

## 9. Éléments nécessitant une intervention humaine

- Informations légales réelles (raison sociale, forme, SIREN/SIRET, siège, directeur de publication,
  hébergeur, médiateur) et coordonnées (téléphone, e-mail, adresse, horaires, réseaux) — `/admin/parametres`.
- Création des comptes : base PostgreSQL, Vercel Blob, Resend (domaine expéditeur vérifié), nom de domaine.
- Activation de l'indexation une fois les informations vérifiées.
- Ajout des véhicules réels et de leurs photos (et, si souhaité, de leurs séquences 360°).
- Remplacement éventuel des photos d'illustration Pexels par des photos propres à DZ AUTO.
- Relecture juridique des mentions légales et de la politique de confidentialité.
