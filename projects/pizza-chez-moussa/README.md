# Pizza chez Moussa

Site une page. Vite, React, TypeScript, Tailwind CSS 4, GSAP (ScrollTrigger, SplitText), Lenis, WebGL sans librairie.

```bash
npm install
npm run dev       # développement
npm run build     # vérification des types, build, pré-rendu HTML dans dist/
npm run preview   # tester le build
```

## Modifier le contenu

| Quoi | Où |
| --- | --- |
| Prix, noms, compositions, formules, promotions | `src/data/menu.ts` |
| Téléphone, adresse, horaires, note Google, réseaux, mentions légales | `src/data/business.ts` |
| Photos de la galerie | `src/data/gallery.ts` et `public/img/photo/` |
| Couleurs et polices | bloc `@theme` de `src/styles.css` |

`SHOW_COMPOSITIONS = false` dans `menu.ts` masque les compositions reprises de l'ancien site (celle de la Moussa reste affichée).

## À confirmer par le restaurant

- **Horaires** : repris de la fiche Google (tous les jours, 12h à minuit). L'ancien site indique 10h30 à 2h.
- **Compositions** : reprises de pizzachezmoussa.com. Celle de la Crémière est masquée : l'affiche Google mentionne du jambon, l'ancien site non.
- **Photos** : l'enseigne, le comptoir et la pizza au chèvre de la galerie sont de vraies photos du restaurant. Les autres sont des photos d'illustration.

## Animations

- Hero : 71 images (36 sur mobile) dans `public/hero/`, affichées par `lib/frames.ts` et un shader (`lib/quad.ts`).
- Sans WebGL : images fixes et fondus. Avec « réduire les animations » : page statique complète.
- Le domaine utilisé pour le SEO vient de la variable `SITE_URL` au moment du build.

## Performance

- **Hero** : l'affiche et le titre s'affichent sans attendre le JavaScript. Le rendu WebGL baisse sa définition si l'appareil ralentit, puis passe à un rendu allégé (même séquence, sans shader). Ce rendu est aussi utilisé quand le WebGL est émulé par le processeur.
- **Défilement** : Lenis n'est chargé que pour une souris. Sur écran tactile, le défilement est natif.
- **Photos** : AVIF en plusieurs tailles, WebP en secours. Après un changement de photo : `npm i --no-save sharp && node scripts/images.mjs`.
- **Vidéos** : les fichiers `-m` sont les versions pour téléphone. Rien n'est téléchargé en mode économie de données.
- **Style** : `short:` cible les écrans très bas (téléphone en paysage).
