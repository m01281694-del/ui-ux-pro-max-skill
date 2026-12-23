# AZZO PIZZERIA — Rapport d'audit et de finalisation

Version 2 de la maquette. Ce rapport reprend chaque point du cahier des charges « Audit, corrections et finalisation ».
Le site a été repris et amélioré, pas refait : l'identité, les animations et la structure sont conservées.

---

## 1. Résultats des tests (mesurés, pas estimés)

Site lancé localement et testé avec Chromium (Playwright), axe-core 4 (accessibilité) et Google Lighthouse 12.

| Test | Résultat |
|---|---|
| Lighthouse mobile | Performance **91** · Accessibilité **100** · Bonnes pratiques **100** · SEO **100** |
| Lighthouse ordinateur | Performance **100** · Accessibilité **100** · Bonnes pratiques **100** · SEO **100** |
| Mobile : LCP / CLS / TBT | 3,5 s / 0 / 0 à 40 ms (connexion 4G simulée, serveur local sans compression) |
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
- Hero : la photo de la pizza en haut, sur toute la largeur, puis le titre et les boutons juste en dessous (voir « Accueil photographique » plus bas).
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
- Photo de l'accueil préchargée en AVIF (repli WebP et JPEG), en priorité haute ; les autres images sont chargées à l'approche (`loading="lazy"`).
- Fonds d'écran en `image-set` WebP ; le fond de la carte de contact utilise la version 480 px.
- Poids total de la page : **~510 Ko**.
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
21. **Les photos actuelles sont des recadrages de captures d'écran** (Instagram, Google Maps) : 300 à 355 px de large pour les pizzas. Elles ne sont plus agrandies, mais elles restent trop petites pour un affichage haut de gamme sur grand écran ou écran Retina. **Il faut les originaux HD.** Dès qu'ils sont déposés dans `_build/sources/` sous le même nom, `build.py` produit automatiquement toutes les tailles. La photo de l'accueil (« La Végétarienne », 1080 px) est plus grande, mais c'est aussi une copie compressée par Instagram : son original ferait la différence sur les écrans Retina.
22. Pour associer une photo à une pizza de la carte, il faut savoir **quelle recette** montre chaque photo.

---

## 5. Limites connues (honnêtes)
- Performance mobile à 91 et non 100 : le plus grand élément compté par Lighthouse est le logo texte (la photo et le titre apparaissent en fondu, ils ne sont donc pas comptés), et il attend le chargement de la police. Sur un vrai hébergement avec compression et cache (`.htaccess` fourni), le résultat sera meilleur que le test local.
- La qualité visuelle des photos dépend des originaux (point 21).
- Aucun système de commande, de paiement ni de réservation en ligne n'a été créé : les commandes se font par téléphone, comme aujourd'hui.

---

## Mise à jour — Accueil photographique (révision 5)

- **Ce qui change :** la pizza 3D est retirée. L'accueil montre maintenant **la vraie photo** de « La Végétarienne », publiée par la pizzeria sur Instagram (@azzopizzeria, publication du 1er décembre). C'est une vraie pizza sortie du four : vapeur, fromage gratiné, fond sombre, et à l'arrière-plan, flous, des tomates cerises, du basilic, de l'huile d'olive et un champignon.
- **La photo n'est pas retouchée :**
  - Aucune image générée par IA, aucun agrandissement par IA, aucune retouche des pixels.
  - Seul le cadrage change : la photo est fondue dans le fond noir du site par des dégradés (masques CSS), et la boîte en carton reste sous le cadre.
  - La carte n'a pas changé : même prix (12 €), même composition. Les olives noires de la photo correspondent à la mention de la carte : « Toutes nos pizzas sont composées d'olives dénoyautées et d'origan. »
- **Ce qui est conservé :** logo, couleurs, typographies, menu, textes, boutons, indicateur « Ouvert / Fermé », et la séquence au défilement avec ses trois légendes (« Olives dénoyautées & origan », « Une part… puis une autre. », « 36 pizzas, tomate ou crème »).
- **Le mouvement :**
  - À l'ouverture, la photo apparaît en fondu (2,4 s).
  - Au défilement, elle bouge comme une caméra : un léger zoom, puis un travelling vers la gauche qui libère la place de la deuxième légende, puis le retour.
  - Seuls `transform` et `opacity` sont animés.
- **Selon l'écran :**
  - **Ordinateur et tablette en paysage :** la pizza à droite, le texte à gauche ; la photo déborde du bord de l'écran.
  - **Tablette en portrait et téléphones hauts** (au moins 760 px de hauteur visible) : la photo en haut, sur toute la largeur, le texte dessous, et la même séquence au défilement.
  - **Téléphones moins hauts** (iPhone dans Safari, petits Android) : la séquence réduirait la pizza à une bande de 20 à 140 px. La page affiche donc la version fixe : grande photo en haut, puis le texte et les boutons, avec un défilement normal.
  - Le passage d'un mode à l'autre se fait en direct (rotation de l'écran, fenêtre redimensionnée).
  - Avec « réduire les animations » : la version fixe, sans aucune animation.
- **Poids :**
  - La photo est servie en AVIF (540, 720, 960 et 1080 px : de 41 à 94 Ko), avec un repli WebP et JPEG. Elle est préchargée en priorité haute.
  - La page pèse ~510 Ko au total, comme avant, et ne charge plus de script 3D (~150 Ko) ni de textures.
- **Limite — à lire :**
  - Le fichier Instagram fait 1080 × 1081 px.
  - Sur un écran standard, la photo est affichée à sa définition ou en dessous.
  - Sur un écran Retina (iPhone, MacBook…), le navigateur l'agrandit de 1,4 à 1,9 fois. Elle n'est jamais déformée, mais un peu moins piquée qu'un original.
- **Pour un rendu parfait :**
  - Envoyer le fichier original de cette photo (pleine résolution, sans la compression d'Instagram), ou d'autres photos dans le même style : pizza entière, fond sombre, vue à 45° ou de dessus.
  - Il suffit de remplacer `_build/sources/pizza-vegetarienne.png` (même nom) puis de lancer `python3 _build/build.py` : toutes les tailles sont recalculées.
- **Tests :**
  - 5 formats d'écran : 0 erreur JS, 0 violation axe, aucun débordement horizontal, carte 21/15 intacte.
  - Proportions de la photo vérifiées dans tous les modes : fixe, séquence, animations réduites, rotation.
  - Lighthouse mobile : 91 / 100 / 100 / 100 (LCP 3,5 s, CLS 0, TBT 0 à 40 ms selon les passages). Ordinateur : 100 / 100 / 100 / 100 (LCP 0,6 s).

### Historique : la pizza 3D (révisions 1 à 4, retirée)

- **Révisions 1 à 3 :** pizza 3D en temps réel (three.js). La révision 3 utilisait une image générée par IA, remplacée ensuite par la vraie photo.
- **Révision 4 :** la 3D utilisait cette même photo de « La Végétarienne », redressée en vue de dessus. Les zones que la photo ne montre pas (la partie gauche, hors cadre, et la croûte avant) étaient complétées avec des morceaux de la même photo.
- **Pourquoi elle est retirée :** la demande est une pizza qui ait l'air d'une vraie photo, pas d'un rendu 3D. Même construite à partir d'une vraie photo, une pizza 3D garde un aspect « image de synthèse ».
- Le script, les textures et la chaîne de calcul (`_build/pizza3d/`) sont supprimés du projet. Ils restent dans l'historique Git (commit `7993078`).
- **Correction :** la révision 4 indiquait que la pizza ne faisait « qu'environ 700 px de large » dans l'image Instagram. C'était son rayon. En réalité, elle occupe presque toute la largeur de l'image (environ 1 040 px visibles, elle sort du cadre à gauche) et environ 525 px de haut, puisqu'elle est vue de biais.
