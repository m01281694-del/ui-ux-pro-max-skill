# AZZO PIZZERIA — Rapport d'audit et de finalisation

Version 2 de la maquette. Ce rapport reprend chaque point du cahier des charges « Audit, corrections et finalisation ».
Le site a été repris et amélioré, pas refait : l'identité, les animations et la structure sont conservées.

---

## 1. Résultats des tests (mesurés, pas estimés)

Site lancé localement et testé avec Chromium (Playwright), axe-core 4 (accessibilité) et Google Lighthouse 12.

| Test | Résultat |
|---|---|
| Lighthouse mobile | Performance **96 à 97** · Accessibilité **100** · Bonnes pratiques **100** · SEO **100** |
| Lighthouse ordinateur | Performance **100** · Accessibilité **100** · Bonnes pratiques **100** · SEO **100** |
| Mobile : LCP / CLS / TBT | 2,6 s / 0 / 0 à 100 ms (connexion 4G simulée, serveur local sans compression ; 70 ms à la révision 7) |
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
| Film de l'accueil : boucle, pilotage au défilement, pause, pause hors écran, rotation | ✅ (révisions 6 et 7) |
| Film : choix du format (AV1, HEVC, H.264) et passage au suivant si un format ne se lit pas | ✅ 8 profils d'appareils simulés (révision 7) |
| Préférence « réduire les animations » | ✅ tout le contenu s'affiche immédiatement, sans animation ; le film est remplacé par une image fixe |
| Mode « économie de données », et 2G/3G | ✅ aucune vidéo téléchargée |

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
- Elles n'animent que `transform`, `opacity` et, pour l'entrée du film, la luminosité (`filter`). Elles sont désactivées avec « réduire les animations », et la carte n'est jamais masquée par une animation.

---

## 3. Fichiers livrés

```
index.html                page principale (HTML, CSS et JS intégrés)
mentions-legales.html     nouveau
confidentialite.html      nouveau
404.html                  nouveau
sitemap.xml, robots.txt, site.webmanifest, .htaccess
assets/img/               photos AVIF + WebP + JPEG (générées)
assets/film/              film de l'accueil : large et carré, chacun en AV1, HEVC et H.264 (générés)
assets/fonts/             polices WOFF2
assets/og-image.jpg, apple-touch-icon.png, icon-512.png
_build/build.py           SOURCE UNIQUE : carte, prix, infos légales, domaine
_build/images.py          traitement des photos
_build/sources/           photos d'origine (à remplacer par les HD)
_build/template.html, page.html
_build/film/              film : vidéo source (générée par IA), master HD, photo de référence,
                          enhance.py (agrandissement et 60 images/s par IA), ai/, make_film.py
```

Pour mettre à jour le site : modifier `_build/build.py` (ou déposer des photos dans `_build/sources/`), puis lancer `python3 _build/build.py`. Il faut Python 3 et Pillow.
Pour refaire le film de l'accueil : `python3 _build/film/make_film.py` (il faut ffmpeg avec libx264, libx265 et libsvtav1), puis `python3 _build/build.py`.
Pour refaire le master HD (agrandissement et 60 images/s par IA) : `python3 _build/film/enhance.py` (il faut PyTorch ; environ 45 min à 1 h sur processeur).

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
21. **Les photos actuelles sont des recadrages de captures d'écran** (Instagram, Google Maps) : 300 à 355 px de large pour les pizzas. Elles ne sont plus agrandies, mais elles restent trop petites pour un affichage haut de gamme sur grand écran ou écran Retina. **Il faut les originaux HD.** Dès qu'ils sont déposés dans `_build/sources/` sous le même nom, `build.py` produit automatiquement toutes les tailles. L'accueil n'utilise plus de photo : c'est le film (révision 6). La photo de « La Végétarienne » en est la référence.
22. Pour associer une photo à une pizza de la carte, il faut savoir **quelle recette** montre chaque photo.

---

## 5. Limites connues (honnêtes)
- Performance mobile à 96-97 et non 100 : le plus grand élément compté par Lighthouse est la première image du film, qui ne se charge qu'après la page (l'affiche, elle, s'affiche tout de suite). Sur un vrai hébergement avec compression et cache (`.htaccess` fourni), le résultat sera meilleur que le test local.
- Le film de l'accueil est généré par IA. Sa définition d'origine est 1344 × 768 ; il est agrandi par IA en 2016 × 1152 (voir révision 7).
- Le film pèse 3,3 à 9,5 Mo selon l'appareil. Il ne se télécharge qu'après l'affichage de la page, et jamais en économie de données ni en 2G/3G.
- La qualité visuelle des photos dépend des originaux (point 21).
- Aucun système de commande, de paiement ni de réservation en ligne n'a été créé : les commandes se font par téléphone, comme aujourd'hui.

---

## Mise à jour — Film en haute définition et 60 images/s (révision 7)

### Ce qui change
- **C'est le même film**, celui validé à la révision 6 : mêmes plans, même pizza, même cadrage, même mouvement au défilement. Rien n'est ajouté ni retiré à l'image.
- **Définition × 1,5 :**
  - sur ordinateur, **2016 × 1152 px** au lieu de 1344 × 768 ;
  - sur mobile, **1152 × 1152 px** au lieu de 768 × 768.
- **Comment l'image est agrandie :**
  - Une IA spécialisée (Real-ESRGAN, modèle « général ») agrandit chaque image : elle reconstruit les contours et les textures au lieu d'étirer les pixels.
  - Le réglage a été choisi à l'œil sur des gros plans. À pleine force, la pâte devenait lisse comme du plastique ; trop faible, les défauts de compression restaient. Retenu : 35 % du modèle qui nettoie, 65 % de sa variante qui garde le grain.
  - Résultat : les bulles et les parties grillées de la croûte restent, mais les petits carrés de compression et les contours baveux disparaissent.
  - Mesuré : aucun scintillement ajouté d'une image à l'autre. Les détails fins varient même 11 % de moins qu'avant, puisque le bruit de compression de la source a disparu.
- **60 images/s au lieu de 24 :**
  - Une deuxième IA (RIFE 4.22) calcule les images intermédiaires en suivant le mouvement de chaque élément : ce n'est pas un fondu.
  - Le calcul se fait plan par plan : aucune image n'est fabriquée à travers une coupe. Une image sur cinq est une vraie image du film d'origine, et la vitesse réelle de chaque plan est respectée.
  - Contrôle : en recalculant de vraies images du film à partir de leurs voisines, l'IA les retrouve à 37,5 dB près (PSNR), contre 30,9 dB pour un simple fondu. Plus le chiffre est haut, plus l'image est fidèle.
  - Vérifié image par image sur la main et sur les fils de fromage : pas d'image fantôme ni de déformation.
- **Dégradés sombres sans bandes :** les formats AV1 et HEVC sont en 10 bits.
- Les images fixes passent aussi en haute définition : l'affiche avant la vidéo, et l'image de la version sans animation.
- `maquette/8-film-hd-avant-apres.jpg` montre trois images du film avant et après, à la même taille d'affichage.

### Pourquoi c'est plus fluide
- **En haut de page, la boucle tourne à 60 images/s.**
  - À 24 images/s, un écran à 60 Hz affichait chaque image du film tantôt 2 fois, tantôt 3 fois, ce qui donnait une petite saccade régulière.
  - À 60 images/s, chaque image du film correspond à une image de l'écran (60 Hz) ou à deux (120 Hz).
- **Au défilement**, le film compte 802 images au lieu de 323 sur la même course : il avance par pas 2,5 fois plus petits.
- Une image clé toutes les 0,25 s : chaque position demandée par le défilement se décode vite.
- Le script vise le milieu de chaque image : le navigateur affiche toujours la bonne, sans hésiter entre deux.
- **Mesuré**, ancien film contre nouveau, avec le même défilement de 3 s :
  - Navigateur de test : Chromium sans carte graphique. Tout y est décodé par le processeur, donc plus lentement que sur un vrai appareil.
  - Les chiffres servent à comparer les deux films, pas à prédire le rendu sur un téléphone.

| Mesure | Avant (24 images/s) | Après (60 images/s) |
|---|---|---|
| Boucle en haut de page : images affichées par seconde | 24 | 42 à 50 |
| Ordinateur, défilement : images différentes affichées par seconde | 24 | 46 à 49 |
| Ordinateur, défilement : écart entre deux images affichées (médiane) | 1/24 s | 1/60 s |
| Mobile (écran 3×), défilement : images différentes affichées pendant la mesure | 46 | 63 |

- Sur mobile, ce navigateur de test plafonne à environ 23 affichages par seconde pendant le défilement, avant comme après : il dessine un écran 3× sans carte graphique.
- Le nouveau film y montre moins d'images répétées, avec des sauts plus petits (1/30 s au lieu de 1/24 s).

### Quel fichier pour quel appareil
Le site choisit seul, au chargement de la page :
- **La forme :** large (2016 × 1152) sur ordinateur et sur les écrans couchés, carrée (1152 × 1152) sur mobile, comme avant.
- **Le format :** AV1, sinon HEVC, sinon H.264.
  - Le site prend le premier que l'appareil décode avec son circuit vidéo, d'après ce qu'annonce le navigateur.
  - Résultat : une image plus fine pour le même poids, une lecture fluide, et un téléphone qui ne chauffe pas.
  - iPhone, iPad et Mac reçoivent le HEVC, ou l'AV1 sur les modèles les plus récents.
  - Les ordinateurs et Android récents reçoivent l'AV1 ou le HEVC, selon leur matériel.
  - Tous les autres reçoivent le H.264, lisible partout.
- **Si un appareil annonce un format mais n'arrive pas à le lire**, le site l'écarte et passe tout seul au suivant. L'affiche reste visible en attendant.

| Version | AV1 | HEVC | H.264 | Avant (H.264, 24 images/s) |
|---|---|---|---|---|
| Ordinateur : large, 2016 × 1152 | 5,5 Mo | 6,3 Mo | 9,5 Mo | 3,3 Mo (1344 × 768) |
| Mobile : carrée, 1152 × 1152 | 3,4 Mo | 3,3 Mo | 5,6 Mo | 1,9 Mo (768 × 768) |
| Affiche (AVIF, affichée avant le film) | 70 Ko (large) | 50 Ko (carrée) | | 55 Ko / 38 Ko |

### Toujours vrai
- La mention « Vidéo générée par IA d'après notre Végétarienne · visuel non contractuel » reste affichée sous le film.
- Le film ne se charge qu'une fois la page affichée ; l'affiche s'affiche d'abord.
- « Réduire les animations » : image fixe, et le film seulement si l'on appuie sur « Lire la vidéo ».
- Mode « économie de données » : aucune vidéo téléchargée.
- **Nouveau :** en 2G ou en 3G, le film ne démarre pas non plus tout seul. Cela vaut pour les navigateurs qui indiquent le type de connexion (Chrome, Android). L'affiche reste et le bouton propose « Lire la vidéo ».

### Fabrication (reproductible)
- `_build/film/enhance.py` refait le master HD à partir de la vidéo Canva, en deux étapes : l'agrandissement, puis le passage à 60 images/s.
  - Il faut PyTorch. Compter environ 45 min à 1 h sur processeur, sans carte graphique.
  - Les poids des deux IA sont téléchargés au premier lancement, et leur empreinte est vérifiée.
  - Leurs licences (BSD et MIT) sont dans `_build/film/ai/LICENCES.md`.
- `_build/film/source/azzo-hero-hd60.mp4` est ce master : 2016 × 1152, 60 images/s, HEVC 10 bits quasi sans perte, 20,7 Mo. Comme tout `_build/`, il n'est pas mis en ligne.
- `_build/film/make_film.py` fabrique, à partir du master, les 6 fichiers du site et les images fixes. Il faut ffmpeg avec libx264, libx265 et libsvtav1.
- `build.py` relie ensuite ces fichiers à la page.

### Limites — à lire
- **Une IA ne peut pas inventer ce que la source ne contient pas.** C'est un agrandissement soigné d'une vidéo 768p, pas un vrai tournage en 4K.
  - Sur un très grand écran haute densité (iMac, MacBook Pro), l'image reste un peu agrandie par le navigateur, mais nettement moins qu'avant.
  - Comme le film d'origine, la vidéo est générée par IA : elle peut différer de la vraie pizza sur des détails.
- **Images calculées :** quatre images sur cinq sont calculées. Elles sont très proches de la réalité (voir le contrôle plus haut), mais un œil attentif peut trouver, image par image, de petites différences sur les fils de fromage les plus fins.
- **Poids :** le film pèse 3,3 à 9,5 Mo selon l'appareil, au lieu de 1,9 à 3,3 Mo. C'est le prix de la définition et des 60 images/s.
  - Il ne se télécharge qu'après l'affichage de la page, et jamais en économie de données ni en 2G/3G.
  - Les appareils récents reçoivent les formats les plus légers (AV1, HEVC).
- La 1080p native de Canva (modèles vidéo avancés) n'est toujours pas incluse dans l'offre actuelle. Un vrai tournage reste la meilleure option pour une publicité 100 % réelle.

### Tests
- **Choix du fichier**, sur 8 profils d'appareils simulés : ordinateur sans circuit vidéo, avec AV1, Mac avec HEVC, ordinateur avec H.264 seul, 3G, iPhone, Android avec AV1, Android sans circuit vidéo.
  - Le bon fichier est choisi à chaque fois, et rien n'est téléchargé en 3G.
  - Quand le format annoncé ne peut pas être lu (le HEVC dans le navigateur de test), le site passe tout seul au H.264, sans erreur.
- **Défaut de la révision 6 corrigé :**
  - Si la vidéo ne pouvait pas être lue, le script relançait la lecture sans fin et figeait la page.
  - C'était impossible avec un seul fichier H.264, mais devenait possible avec plusieurs formats.
  - Désormais, la lecture n'est relancée qu'après une interruption normale, et un fichier illisible est écarté.
- **Film** ✅ :
  - boucle, et pilotage au défilement à l'aller et au retour ;
  - pause, lecture, et pause hors écran ;
  - rotation ;
  - « réduire les animations » et économie de données ;
  - lecture refusée par le navigateur, et défilement avant le démarrage.
- **5 formats d'écran** (360, 390, 768, 1024, 1440 px) : 0 erreur JavaScript, 0 violation axe, aucun débordement, carte 21 / 15 / 5 intacte, liens d'appel corrects.
- **Lighthouse mobile :** 96 / 100 / 100 / 100 (LCP 2,6 s, CLS 0, TBT 70 ms), contre 97 avant avec le même LCP. **Ordinateur :** 100 / 100 / 100 / 100 (LCP 0,6 s).
- **Qualité d'encodage :** contrôlée à l'œil sur la croûte et les fils de fromage, pour les trois formats, contre les images de l'IA.

---

## Mise à jour — Film de l'accueil (révision 6)

> Définition, cadence et poids du film : la révision 7, ci-dessus, les remplace.

### Pourquoi l'animation avait disparu
- C'est moi qui l'avais retirée, à la révision 5 (commit `6629eb1`).
- La demande précédente disait que la pizza 3D avait « l'air artificielle, comme une image de synthèse ». J'ai supprimé la 3D et je l'ai remplacée par la vraie photo, simplement déplacée en CSS.
- J'avais compris « pas de 3D artificielle » comme « pas d'animation » : c'était une erreur.
- La 3D en temps réel ne sait pas faire des fils de fromage crédibles : d'où le choix d'une vraie vidéo.

### Ce qui change
- L'accueil est maintenant un **film de 13,5 s en trois plans**, comme une publicité :
  1. la pizza entière, fumante, tourne lentement sur un plateau d'ardoise, et la caméra s'approche ;
  2. une main soulève une part : le fromage fondu s'étire en longs fils ;
  3. gros plan sur la croûte dorée : bulles, parties grillées.
- **C'est une vidéo générée par IA** (Canva), d'après la vraie photo de « La Végétarienne » publiée par la pizzeria sur Instagram. Les garnitures reprennent celles de la carte : poivrons, oignons, champignons, olives, fromage fondu.
- **C'est écrit sur le site**, en permanence sous le film : « Vidéo générée par IA d'après notre Végétarienne · visuel non contractuel ». Le texte alternatif de l'image le dit aussi.
- **Le fromage :**
  - La demande parlait de cheddar, mais **aucune pizza de la carte AZZO ne contient de cheddar**. Fromages de la carte : emmental, mozzarella, chèvre, roquefort, brousse, reblochon ; La Végétarienne est à l'emmental.
  - Le film montre donc un fromage fondu blanc et doré, cohérent avec la recette.
  - Un cheddar orange est possible, à condition d'ajouter le cheddar à la carte.
- **Ce qui est conservé :** logo, couleurs, typographies, menu, textes, boutons, indicateur « Ouvert / Fermé », les trois légendes, et tout le reste du site.

### Le mouvement
- À l'ouverture, la lumière s'allume sur la pizza (2,4 s) et le film démarre.
- **En haut de page**, le film tourne en boucle, avec un bouton pause (obligatoire pour une vidéo qui démarre seule : critère WCAG 2.2.2).
- **Dès qu'on fait défiler, c'est le défilement qui pilote le film**, image par image, dans les deux sens : la caméra approche, la part se soulève et le fromage file, puis le gros plan sur la croûte.
  - En même temps, le cadre grandit : réduit à droite du texte en haut de page, il remplit l'écran.
  - Les trois légendes défilent ; les coupes du film tombent entre deux légendes.
  - Remonter en haut de page relance la boucle.
- Sur ordinateur, un léger reflet chaud suit la souris.

### Selon l'écran
- **Ordinateur et tablette en paysage :** le film en format large ; la pizza à droite du texte, puis en plein écran.
- **Tablette en portrait et téléphones hauts** (au moins 760 px visibles) : un cadrage carré, recentré sur la pizza à chaque plan, qui descend au centre de l'écran et grandit.
- **Téléphones moins hauts** (iPhone dans Safari, petits Android) **et téléphones couchés :** le film tourne en boucle au-dessus du texte, sans séquence ; il est carré en portrait et large en paysage.
- Quand on tourne l'écran, la version change en direct, sans recharger la page, et le film reprend là où il en était.

### Sobriété et accessibilité
- **« Réduire les animations » activé :** une image fixe (la part qui file). Le film ne démarre que si l'on appuie sur « Lire la vidéo ».
- **Mode « économie de données » :** aucune vidéo téléchargée, seulement l'affiche.
- Le film se met en pause dès qu'il sort de l'écran.
- Il ne se charge qu'une fois la page affichée. L'affiche (première image du film, en AVIF, 13 à 55 Ko) s'affiche d'abord, en priorité haute.
- **Poids :**
  - 3,3 Mo pour la version large (ordinateur), 1,9 Mo pour la version carrée (mobile) ; H.264, sans son.
  - Une image clé toutes les 6 à 8 images, pour que le film réponde tout de suite au défilement.
  - Le nom des fichiers contient leur empreinte : ils sont mis en cache un an sans risque de version périmée.
- **Fond de l'accueil :**
  - Il est maintenant noir uni ; la photo d'ingrédients reste dans la section suivante.
  - Le fondu des bords du film est peint par-dessus, sans masque CSS.
  - Mesuré : le masque coûtait 50 % de temps de calcul en plus pour chaque image pendant le défilement.
- `.htaccess` complété pour les hébergements Apache : types MIME et mise en cache des fichiers `.mp4` et `.avif`.

### Limites — à lire
- **La vidéo est générée par IA :** ce n'est pas une pizza AZZO filmée en cuisine.
  - Comme toute image générée, elle peut différer de la vraie pizza sur des détails (taille des garnitures, cuisson). D'où la mention « visuel non contractuel ».
  - Pour une publicité 100 % réelle : filmer une pizza au smartphone en 4K, environ 15 s (pizza entière, une part qu'on soulève, gros plan sur la croûte).
  - Il suffit alors de remplacer `_build/film/source/` et d'ajuster les temps des coupes dans `make_film.py`.
- **Définition :** la vidéo fait 1344 × 768 px (768p), la limite de l'outil utilisé avec l'offre Canva actuelle.
  - Elle est nette sur téléphone.
  - Sur un grand écran d'ordinateur, elle est agrandie 1,2 à 1,6 fois, donc un peu moins piquée.
  - Une version 1080p demanderait les modèles vidéo avancés de Canva, non inclus dans l'offre actuelle.
- La vidéo source (21 Mo) est conservée dans `_build/film/source/`. Elle n'est pas mise en ligne : `_build/` est exclu du déploiement.

### Tests
- **5 formats d'écran** (360, 390, 768, 1024, 1440 px) : 0 erreur JS, 0 violation axe, aucun débordement horizontal, carte 21/15/5 intacte ; onglets, menu mobile et plan fonctionnent.
- **Film**, vérifié dans un vrai navigateur, sur ordinateur, tablette et téléphone :
  - boucle, et pilotage au défilement à l'aller et au retour ;
  - pause et lecture, et pause hors écran ;
  - rotation portrait ↔ paysage ;
  - « réduire les animations » et « économie de données ».
- **Fluidité :** entre 30 et 60 images/s pendant le défilement, dans le navigateur de test, qui n'a pas de carte graphique. Un vrai téléphone ou ordinateur fait mieux.
- **Lighthouse mobile :** 96 à 97 / 100 / 100 / 100 (LCP 2,6 s, CLS 0, TBT 0 à 100 ms). **Ordinateur :** 100 / 100 / 100 / 100 (LCP 0,5 s).

### Historique : l'accueil photographique (révision 5, remplacé par le film)

- L'accueil montrait la vraie photo de « La Végétarienne » (Instagram @azzopizzeria, 1080 × 1081 px), sans retouche, fondue dans le fond noir. Au défilement, elle bougeait comme une caméra, en CSS.
- Elle est remplacée parce que la demande est une animation de publicité, avec du fromage qui file, que l'on ne peut pas obtenir en déplaçant une photo fixe.
- La photo sert désormais de référence au film : `_build/film/reference/vegetarienne-instagram.png`.

### Historique : la pizza 3D (révisions 1 à 4, retirée)

- **Révisions 1 à 3 :** pizza 3D en temps réel (three.js). La révision 3 utilisait une image générée par IA, remplacée ensuite par la vraie photo.
- **Révision 4 :** la 3D utilisait cette même photo de « La Végétarienne », redressée en vue de dessus. Les zones que la photo ne montre pas (la partie gauche, hors cadre, et la croûte avant) étaient complétées avec des morceaux de la même photo.
- **Pourquoi elle est retirée :** la demande est une pizza qui ait l'air d'une vraie photo, pas d'un rendu 3D. Même construite à partir d'une vraie photo, une pizza 3D garde un aspect « image de synthèse ».
- Le script, les textures et la chaîne de calcul (`_build/pizza3d/`) sont supprimés du projet. Ils restent dans l'historique Git (commit `7993078`).
- **Correction :** la révision 4 indiquait que la pizza ne faisait « qu'environ 700 px de large » dans l'image Instagram. C'était son rayon. En réalité, elle occupe presque toute la largeur de l'image (environ 1 040 px visibles, elle sort du cadre à gauche) et environ 525 px de haut, puisqu'elle est vue de biais.
