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

- **Horaires** : `business.hours` vaut `null`, le site invite à appeler. L'ancien site indique tous les jours de 10h30 à 2h.
- **Compositions** : reprises de pizzachezmoussa.com.
- **Photos** : seules l'enseigne et le comptoir sont de vraies photos du restaurant. Les autres sont des photos d'illustration.

## Animations

- Hero : 71 images (36 sur mobile) dans `public/hero/`, affichées par `lib/frames.ts` et un shader (`lib/quad.ts`).
- Sans WebGL : images fixes et fondus. Avec « réduire les animations » : page statique complète.
- Le domaine utilisé pour le SEO vient de la variable `SITE_URL` au moment du build.
