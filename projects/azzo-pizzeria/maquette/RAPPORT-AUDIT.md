# AZZO PIZZERIA — Rapport d'audit et de finalisation

Version 2 de la maquette. Ce rapport reprend chaque point du cahier des charges « Audit, corrections et finalisation ».
Le site a été repris et amélioré, pas refait : l'identité, les animations et la structure sont conservées.

---

## 1. Résultats des tests (mesurés, pas estimés)

Site lancé localement et testé avec Chromium (Playwright), axe-core 4 (accessibilité) et Google Lighthouse 12.

| Test | Résultat |
|---|---|
| Lighthouse mobile | Performance **93** · Accessibilité **100** · Bonnes pratiques **100** · SEO **100** |
| Lighthouse ordinateur | Performance **100** · Accessibilité **100** · Bonnes pratiques **100** · SEO **100** |
| Mobile : LCP / CLS / TBT | 3,2 s / 0 / 0 ms (connexion 4G simulée, serveur local sans compression) |
| Erreurs JavaScript (console) | **0**, sur les 5 formats d'écran et les 3 pages secondaires |
| Liens ou fichiers cassés (HTTP ≥ 400) | **0** |
| Défauts d'accessibilité axe (WCAG 2 A/AA) | **0**, sur toutes les pages et tous les formats |
| Défilement horizontal | **0 px** à 360, 390, 768, 1024 et 1440 px de large |
| Zones tactiles < 24 px | **0** |
| Requêtes vers des sites tiers au chargement | **0** (Google Maps uniquement après un clic) |
| Carte : 21 pizzas tomate / 15 crème / 4 boissons / 1 dessert | ✅ identique, octet pour octet, à la version précédente |
| Onglets de la carte (souris et clavier ← → Début Fin) | ✅ |
| Menu mobile : ouverture, focus, fermeture par Échap et par lien | ✅ |
| Liens d'appel `tel:+33458287342` et `tel:+33651422591` | ✅ présents dans l'en-tête mobile, le hero, la carte, le contact, la barre mobile et le pied de page |
| Préférence « réduire les animations » | ✅ tout le contenu s'affiche immédiatement, sans animation |

Formats testés : Android 360 px, iPhone 390 px, tablette 768 px (portrait), tablette 1024 px (paysage), ordinateur 1440 px.

---

## 2. Améliorations effectuées

### Photos
- Nouvelle chaîne de traitement (`_build/images.py`) : chaque photo est convertie en **WebP** (480 / 960 / 1600 px) avec un **JPEG de secours**. Le navigateur choisit la bonne taille (`srcset` / `sizes`).
- **Aucune photo n'est plus agrandie artificiellement** : la v1 doublait la taille des photos ; elles sont maintenant servies à leur résolution d'origine.
- Sur mobile, la galerie passe en 2 colonnes régulières : aucune photo n'y est affichée plus grande que sa taille réelle.
- Recadrage de la pizza aux champignons (le texte et l'icône du flyer sont retirés).
- Textes alternatifs réécrits (description + « AZZO » + contexte). Les images décoratives des offres ont un `alt` vide.
- Image de partage réseaux sociaux (1080×567), icône Apple (180 px), icône 512 px.
- Aucune photo n'est associée à une pizza précise de la carte (voir §4).

### Mobile
- Hero réorganisé : photo plus compacte, titre et boutons visibles plus tôt.
- Onglets de la carte : les 3 tiennent sur l'écran, sans défilement caché.
- Barre d'appel fixe en bas de l'écran (après le hero) : contraste corrigé.
- Bloc « Nous trouver » agrandi : la mention Google n'est plus coupée.
- Liens du pied de page et lien Google Maps agrandis (≥ 44 px de hauteur pour le doigt).
- Menu mobile : le reste de la page est désactivé (`inert`) quand il est ouvert ; le focus va sur le premier lien ; Échap le ferme.

### Juridique
- **Nouvelle page `mentions-legales.html`** (LCEN art. 6) : éditeur, forme juridique, SIREN/SIRET, RCS/RNE, TVA, contact, directeur de publication, hébergeur, propriété intellectuelle, crédits photos, licences des polices.
- **Nouvelle page `confidentialite.html`** (RGPD) : responsable, données traitées, journaux de l'hébergeur, Google Maps, commandes téléphoniques, droits (accès, rectification, effacement, opposition, portabilité), réclamation CNIL.
- **Cookies** : le site n'en dépose aucun et ne contient aucun outil de statistiques. **Aucun bandeau cookies n'est donc nécessaire.** Google Maps n'est chargé qu'après un clic, avec une information juste avant ce clic.
- Mention obligatoire sur l'alcool (vin à la carte) : « L'abus d'alcool est dangereux pour la santé… » + interdiction de vente aux mineurs.
- Toutes les informations inconnues sont des **emplacements « [À compléter : …] » encadrés en pointillés** : 13 dans les mentions légales, 5 dans la confidentialité. Rien n'a été inventé.

### SEO local
- Données structurées Schema.org `Restaurant` : adresse, 2 téléphones, horaires 7j/7 17h–23h, cuisine, et **toute la carte** (`hasMenu` : 4 sections, 41 produits avec leurs prix). Aucune note, aucun avis.
- Titre, description, Open Graph (image, dimensions, texte alternatif), `geo.region` FR-13.
- Hiérarchie : 1 H1, 5 H2 de sections, H3 par catégorie de carte, H4 par pizza.
- Paragraphe local dans le pied de page (« Pizzeria à emporter et en livraison aux Pennes-Mirabeau (13170), Bouches-du-Rhône… »).
- `sitemap.xml`, `robots.txt`, `site.webmanifest`, page `404.html`.
- `canonical` et `og:url` s'activent automatiquement dès que le nom de domaine est renseigné (voir §4).

### Performances
- **Polices hébergées sur le site** (Bodoni Moda + Manrope, sous-ensemble latin, ~124 Ko) : plus aucun appel à Google Fonts (plus rapide et plus conforme au RGPD). Les deux polices principales sont préchargées.
- Image du hero préchargée en WebP, en priorité haute ; les autres images sont chargées à l'approche (`loading="lazy"`).
- Fonds d'écran en `image-set` WebP ; le fond de la carte de contact utilise la version 480 px.
- Poids total de la page : **~505 Ko**.
- Fichier **`.htaccess`** (hébergements Apache : OVH, o2switch, Hostinger, IONOS…) : compression, cache navigateur (6 mois pour les images, 1 an pour les polices), page 404, en-têtes de sécurité, redirection HTTPS prête à activer.

### Accessibilité
- Contrastes renforcés sur la partie crème (libellés, onglets, fourchettes de prix) et dans le pied de page.
- Navigation complète au clavier, lien d'évitement « Aller au contenu », focus visible doré.

### Animations
- Toutes les animations sont conservées (ouverture du hero, apparitions au défilement, parallaxe, onglets, survols).
- Elles n'utilisent que `transform` et `opacity`, sont désactivées avec « réduire les animations », et la carte n'est jamais masquée par une animation.

---

## 3. Fichiers livrés

```
index.html                page principale (HTML, CSS et JS intégrés)
mentions-legales.html     nouveau
confidentialite.html      nouveau
404.html                  nouveau
sitemap.xml, robots.txt, site.webmanifest, .htaccess
assets/img/               photos WebP + JPEG (générées)
assets/fonts/             polices WOFF2
assets/og-image.jpg, apple-touch-icon.png, icon-512.png
_build/build.py           SOURCE UNIQUE : carte, prix, infos légales, domaine
_build/images.py          traitement des photos
_build/sources/           photos d'origine (à remplacer par les HD)
_build/template.html, page.html
```

Pour mettre à jour le site : modifier `_build/build.py` (ou déposer des photos dans `_build/sources/`), puis lancer `python3 _build/build.py`. Il faut Python 3 et Pillow.

---

## 4. À confirmer par le propriétaire

### Informations légales (à renseigner dans `LEGAL` en haut de `_build/build.py`)
1. Nom de l'exploitant ou dénomination sociale
2. Forme juridique (et capital pour une société)
3. Adresse du siège social, si différente du 159 av. François-Mitterrand
4. SIREN et SIRET
5. Immatriculation RCS / RNE
6. N° de TVA intracommunautaire, si applicable
7. Adresse e-mail de contact (obligatoire pour les droits RGPD)
8. Directeur ou directrice de la publication
9. Hébergeur : nom, adresse, téléphone
10. Auteur des photographies (crédits)
11. Durée de conservation des informations des commandes téléphoniques

### Contenu
12. **Nom de domaine** (`SITE_URL`) : active `canonical`, `og:url`, le sitemap et le robots.txt.
13. **LA CARNIVORE** : sur la photo de la carte, la ligne est coupée ; seul « …fraîche, poulet, emmental » est lisible. Composition affichée : « Viande hachée, merguez fraîche, poulet, emmental » (celle du brief).
14. **Prix TTC** : la mention « Prix en euros TTC » a été ajoutée sous la carte. À confirmer.
15. **Allergènes** : la mention « renseignez-vous auprès de l'équipe au moment de votre commande » a été ajoutée. L'information sur les 14 allergènes est obligatoire et doit pouvoir être donnée au client. À confirmer, ou à remplacer par un tableau des allergènes.
16. **Tiramisu** : seuls Spéculoos, Nutella et Oreo sont cités. D'autres parfums ?
17. **Pizza du mois** : la description générique est affichée ; donner la recette du mois pour l'afficher.
18. **Livraison** : seul le minimum de 16 € est indiqué. Zone de livraison et frais éventuels à préciser si souhaité (rien n'a été inventé).
19. **Licence de vente d'alcool** pour le vin, notamment en livraison : à vérifier par l'exploitant.
20. **Droit à l'image** : la photo de la devanture montre des clients de dos, à travers la vitrine. À valider.

### Photos
21. **Les photos actuelles sont des recadrages de captures d'écran** (Instagram, Google Maps) : 300 à 355 px de large pour les pizzas. Elles ne sont plus agrandies, mais elles restent trop petites pour un affichage haut de gamme sur grand écran ou écran Retina. **Il faut les originaux HD.** Dès qu'ils sont déposés dans `_build/sources/` sous le même nom, `build.py` produit automatiquement toutes les tailles.
22. Pour associer une photo à une pizza de la carte, il faut savoir **quelle recette** montre chaque photo.

---

## 5. Limites connues (honnêtes)
- Performance mobile à 93 et non 100 : le plus grand élément affiché (le logo texte) attend le chargement de la police. Sur un vrai hébergement avec compression et cache (`.htaccess` fourni), le résultat sera meilleur que le test local.
- La qualité visuelle des photos dépend des originaux (point 21).
- Aucun système de commande, de paiement ni de réservation en ligne n'a été créé : les commandes se font par téléphone, comme aujourd'hui.

---

## Mise à jour — Accueil en 3D (pizza animée au défilement)

- **Ce qui change :** l'accueil affiche une pizza en 3D temps réel (three.js r188, bundlée et auto-hébergée dans `assets/js/pizza3d.js`, aucune requête externe). En faisant défiler, la pizza tourne, une part est soulevée avec des fils de fromage, puis elle est reposée (depuis la révision 3, la pizza reste entière, voir plus bas). Trois légendes accompagnent l'animation : « Olives dénoyautées & origan » (mention de la carte), « Une part… puis une autre. » et « 36 pizzas, tomate ou crème » (21 + 15).
- **Quelle pizza :** depuis la révision 4, c'est une vraie pizza AZZO, « La Végétarienne », tirée de la photo publiée par la pizzeria (voir plus bas). Les révisions 1 à 3 utilisaient une illustration.
- **Repli automatique :** sans WebGL, avec « réduire les animations » activé, sur un rendu logiciel sans carte graphique ou sur un appareil à très faible mémoire, l'accueil reste la version photo d'origine et le script 3D n'est pas téléchargé. `?3d=1` force la 3D pour les tests.
- **Performance :** le script (≈ 150 Ko compressé) démarre seulement après le chargement de la page. Les shaders sont compilés en arrière-plan. Si l'appareil est lent, la résolution baisse et le rendu se fait uniquement pendant le défilement. Lighthouse mobile (sans GPU, donc version photo) : 93 / 100 / 100 / 100.
- **Tests :** 5 formats d'écran, 3D forcée puis repli : 0 erreur JS, 0 violation axe, aucun débordement, carte 21/15 intacte.
- **Source :** `_build/pizza3d/pizza3d.src.js` ; reconstruction avec `_build/pizza3d/bundle.sh` puis `python3 _build/build.py`.

### Révision 2 de la 3D (fluidité et rendu)

- **Fluidité :**
  - Le calcul de la texture se fait maintenant dans un thread séparé (Web Worker), donc plus de gel de la page au démarrage (de 1 à 3,7 s auparavant).
  - Il n'y a plus d'ombres calculées en temps réel : des ombres de contact précalculées les remplacent.
  - Environ 4 appels de dessin par part au lieu de 6 à 12.
  - La résolution s'adapte à la vitesse de l'appareil, et le rendu passe à 30 images/s quand on ne défile pas.
  - Le flou derrière la barre de menu et la barre d'appel est désactivé au-dessus de la 3D.
- **Rendu :**
  - Fromage fondu en nappes irrégulières, avec la sauce visible par endroits et de nombreuses petites cloques gratinées.
  - Croûte plus dorée, avec quelques taches grillées.
  - La pizza est posée sur une planche en ardoise sombre.
  - Les parts restent serrées au lieu de s'écarter en roue.
  - La rotation est plus lente et la part tirée a des fils de fromage.
  - Une légère vapeur s'élève au début.

### Révision 3 de la 3D (remplacée par la révision 4)

- La révision 3 utilisait une image photo-réaliste **générée par IA** (connecteur Moda), faute de vraie photo vue de dessus. Elle est remplacée par la vraie photo d'une pizza AZZO (révision 4) et supprimée du projet.
- Ce qui reste de la révision 3 : le relief et la brillance calculés à partir de l'image, la part qui monte en fléchissant et montre sa tranche (mie, sauce, fromage), les fils de fromage qui s'étirent puis cassent, la trace sur la planche (léger gras, farine, miettes) et la pizza qui reste entière.
- Connecteurs essayés à ce moment-là : Meshy (connexion non validée dans le navigateur, rien n'a été généré ni facturé), Vercel AI Gateway (refusé, il faut une carte bancaire sur le compte) et Canva (image générée, mais export haute définition refusé).

### Révision 4 de la 3D (vraie photo d'une pizza AZZO)

- **La photo :**
  - La pizza 3D est maintenant la vraie photo de « La Végétarienne », publiée par la pizzeria sur Instagram (@azzopizzeria, publication du 1er décembre) et envoyée avec la demande.
  - La carte n'a pas changé : même prix (12 €), même composition. Les olives noires de la photo correspondent à la mention de la carte : « Toutes nos pizzas sont composées d'olives dénoyautées et d'origan. »
- **Redressement :**
  - Sur la photo, la pizza est dans sa boîte, vue de biais, environ 22° au-dessus de l'horizontale.
  - Elle a été redressée en vue de dessus par calcul. Le contour de la pizza, une ellipse dans l'image, donne la position de l'appareil photo. Chaque point est ensuite replacé en tenant compte de la hauteur de la croûte.
- **Ce qui vient de la photo, ce qui a été complété — à lire :**

  | Part de la pizza | Origine |
  |---|---|
  | 67,6 % | La photo elle-même, redressée. |
  | 19,5 % | La partie gauche, hors du cadre de la photo : la moitié droite de la même pizza, tournée de 180°. |
  | 6,2 % | La croûte avant, cachée par le bord de la boîte : la croûte droite de la photo, tournée de 96°. |
  | 6,8 % | La face extérieure de la croûte, que l'appareil ne voit pas : la croûte juste à côté, resserrée et légèrement assombrie. |

  - Aucune image générée, aucune autre recette : seulement des morceaux de cette même photo, déplacés.
  - La part soulevée est à l'avant droit. Sa garniture vient telle quelle de la photo ; sa croûte est la croûte droite tournée.
- **Rendu :**
  - Couleurs ajustées sur la photo : l'éclairage a été baissé d'environ 28 %. Au rendu, la luminosité médiane de la pizza est à 7 % de celle de la photo, et sa saturation est quasi identique.
  - Olives en volume, lisses et brillantes. Le relief fin passe par une carte de relief dédiée, ce qui évite les facettes.
  - La croûte est légèrement irrégulière, sauf au niveau des coupes de la part.
  - La pizza oscille doucement au lieu de faire des tours complets : l'arrière de la photo, plus flou, reste à l'arrière.
- **Limites :**
  - L'image Instagram est petite : la pizza n'y fait qu'environ 700 px de large, et l'arrière est flou. Sur un grand écran Retina, la garniture paraît un peu douce.
  - Les olives sont un peu allongées dans la texture, à cause de la prise de vue de biais. L'inclinaison de la 3D compense l'essentiel.
  - **Pour une 3D plus nette :** le fichier original de la photo en pleine résolution ou, mieux, une photo prise exactement du dessus, pizza entière, sur fond uni. Pour un volume parfait, une capture 3D (photogrammétrie : 40 à 60 photos autour d'une pizza). La chaîne `_build/pizza3d/textures/` recalcule tout avec `sh run.sh` (voir son README).
- **Performance :**
  - Textures AVIF : 217 Ko sur ordinateur et 101 Ko sur mobile, avec un repli WebP.
  - S'y ajoutent le relief (31 Ko), le relief fin (244 Ko sur ordinateur, 89 Ko sur mobile) et la brillance (54 Ko).
  - Ces fichiers ne sont téléchargés que si la 3D s'active, après le chargement complet de la page. Leurs noms contiennent une empreinte, donc le cache longue durée est sûr.
  - Lighthouse mobile (version photo, sans GPU) : 93 / 100 / 100 / 100 (LCP 3,2 s, CLS 0, TBT 10 ms). Ordinateur : 100 / 100 / 100 / 100.
- **Tests :**
  - 5 formats d'écran, 3D forcée : 0 erreur JS, 0 violation axe, aucun débordement, carte 21/15 intacte.
  - Le repli fonctionne avec « réduire les animations » et sans WebGL : la 3D et ses textures ne sont alors pas téléchargées.
