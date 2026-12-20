# AZZO PIZZERIA — site vitrine

Site d'une seule page (`index.html` : HTML, CSS et JS intégrés) + images dans `assets/`.
Aucun framework, aucune étape de build nécessaire pour l'héberger : déposer `index.html` et `assets/` sur n'importe quel hébergement.

## Modifier la carte
Les prix et compositions sont générés depuis une seule source : `_build/build.py`.
Modifier la liste, puis :

    python3 _build/build.py .

(`_build/template.html` contient la mise en page.) Pour la **pizza du mois**, modifier la ligne `Pizza du mois` dans `build.py`.

## Photos
Les images de `assets/` sont **recadrées depuis des captures d'écran** Instagram/Google Maps (environ 350 px de large, puis agrandies ×2).
Pour un rendu net, remplacer chaque fichier par l'original en haute définition, avec le **même nom** :

| Fichier | Contenu | Utilisé dans |
|---|---|---|
| `pizza-hero.jpg` | Pizza découpée (pesto, olives, roulette) | Hero, offre « 10 pizzas » |
| `devanture.jpg` | Devanture de nuit | Section « Une envie d'Italie ? », carte |
| `pizza-gratinee.jpg`, `pizza-blanche.jpg`, `pizza-champignons.jpg`, `pizza-boite.jpg` | Pizzas | Galerie « La pizza » |
| `four-cuisson.jpg`, `four-sortie.jpg` | Four | Galerie, offre « 3 pizzas » |
| `ingredients.jpg` | Tomates, basilic, champignons sur bois | Fonds |
| `logo.jpg` | Logo rond | apple-touch-icon |
| `og-image.jpg` | Devanture (recadrée) | Partage réseaux sociaux |

Les photos ne sont **pas** associées à une pizza précise de la carte : on ne peut pas identifier quelle recette chacune représente.

## À compléter avant la mise en ligne
- Mentions légales (raison sociale, SIRET, TVA, responsable de publication, hébergeur) : voir le bloc marqué dans le pied de page.
- Vérifier la composition de **LA CARNIVORE** sur la carte originale : la photo fournie est coupée (« …fraîche, poulet, emmental » est lisible).
- Une fois le domaine connu, passer `og:image` en URL absolue et ajouter `og:url` / `<link rel="canonical">`.
