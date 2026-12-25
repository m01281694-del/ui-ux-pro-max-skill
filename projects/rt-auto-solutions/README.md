# RT AUTO SOLUTIONS

Site de l'entreprise : showroom 3D, catalogue de véhicules, demandes de pièces, estimation.
Next.js (App Router), TypeScript, Tailwind, React Three Fiber, GSAP, Motion, Lenis.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # vérifie aussi les types
npm run lint
```

## Où modifier quoi

| Fichier | Contenu |
| --- | --- |
| `src/data/site.ts` | Téléphone, adresse, horaires, réseaux, services actifs, garanties, bandeau « Maquette », indexation |
| `src/data/vehicules.ts` | Véhicules : photos, prix, caractéristiques, équipements, disponibilité |
| `src/data/pieces.ts`, `src/data/faq.ts` | Catégories de pièces, questions |
| `src/components/3d/reglages.ts` | Teintes, jantes, lumières, plans de caméra, éclaté |
| `src/lib/demandes.ts` | Champs et règles des formulaires |

Un champ laissé à `null` s'affiche « À compléter » et masque les boutons qui en dépendent.
Pour un vrai véhicule, mettre `exemple: false` : les mentions d'exemple disparaissent.

## Envoi des formulaires

L'API `src/app/api/demandes` transmet les demandes par e-mail avec Resend, photos comprises. Variables à créer dans Vercel :

- `RESEND_API_KEY`
- `EMAIL_EXPEDITEUR` : adresse d'un domaine vérifié chez Resend
- `EMAIL_DESTINATAIRE` : facultatif, sinon l'adresse de `site.ts`

Tant qu'elles manquent, le visiteur envoie sa demande depuis sa propre messagerie, déjà rédigée.
Il n'y a pas de limite de fréquence sur cette API : activer le pare-feu Vercel avant une vraie mise en ligne.

## Voiture 3D

`public/models/voiture.glb` vient de [Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept) (Eric Chadwick, d'après Unity Fan), CC BY 4.0, crédité dans les mentions légales. Logos retirés.
Sans WebGL, en économie de données ou en mouvements réduits, les images de `public/showroom/`, rendues avec la même scène, prennent le relais. `?3d=oui` force la 3D.
Après un changement de `reglages.ts` (caméra, teintes), ces images sont à refaire.
