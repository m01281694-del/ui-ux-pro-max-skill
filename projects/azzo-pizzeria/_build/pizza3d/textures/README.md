# Texture de la pizza 3D (accueil)

Cette chaîne transforme la photo d'une vraie pizza AZZO en données pour la 3D de l'accueil
(`_build/pizza3d/pizza3d.src.js`). Elle produit la texture vue de dessus, le relief, la brillance, le contour de la
pizza et la part que l'on soulève.

## Photo utilisée

`source/vegetarienne-instagram.png` (1080 × 1081 px) est la photo de « La Végétarienne » publiée par la pizzeria
sur Instagram (@azzopizzeria, publication du 1er décembre). Elle est découpée dans la capture d'écran de la
publication fournie avec la demande ; seule la photo est gardée, pas l'interface d'Instagram.

La pizza est dans sa boîte, photographiée de biais, environ 22° au-dessus de l'horizontale. Elle ne mesure
qu'environ 700 px de large dans l'image, et l'arrière de la pizza est flou.

Les olives noires de la photo correspondent à la mention de la carte : « Toutes nos pizzas sont composées
d'olives dénoyautées et d'origan. » La carte n'a pas été modifiée.

## Ce qui vient de la photo, ce qui a été complété

Rien n'est inventé : pas d'image générée, pas d'autre recette. Les parties que la photo ne montre pas sont
complétées avec des morceaux de cette même photo, déplacés. Voici la part de la surface de la pizza :

| Part | Origine |
|---|---|
| 67,6 % | La photo elle-même, redressée en vue de dessus. |
| 19,5 % | La partie gauche, hors du cadre de la photo : la moitié droite de la même pizza, tournée de 180° (garniture et croûte). Elle est raccordée à la photo le long d'une couture peu visible, avec un ajustement progressif des couleurs. |
| 6,2 % | La croûte avant, cachée par le bord de la boîte : la croûte droite de la photo, tournée de 96°. |
| 6,8 % | La face extérieure de la croûte, sa pente vers la planche, que l'appareil ne voit jamais : la croûte juste à côté, resserrée le long du rayon et légèrement assombrie vers le bas. |

La part que l'on soulève se trouve à l'avant droit, entre 40° et 85°. Sa garniture vient telle quelle de la
photo. Sa croûte est la croûte droite tournée de 96°, plus la face extérieure.

Le relief (croûte bombée, olives en volume, fromage) et la brillance (olives, poivrons et fromage brillants,
croûte mate) sont calculés à partir des couleurs de l'image. Comme la photo est prise de biais, les olives sont
un peu allongées dans la texture ; l'inclinaison de la 3D, face à la caméra comme sur la photo, compense
l'essentiel.

## Étapes (Python 3 avec numpy, scipy et Pillow)

Tout se relance avec `sh run.sh` depuis ce dossier. Le script exécute, dans l'ordre :

| Script | Rôle |
|---|---|
| `s1_trace.py` | Détoure la pizza dans la photo, ajuste les ellipses du contour et du haut de la croûte, délimite les pixels utilisables. |
| `s2_straighten.py` | Calcule la position de l'appareil à partir de l'ellipse, puis redresse la photo en vue de dessus (2048 × 2048), en tenant compte de la hauteur de la croûte et des parties qu'elle masque. |
| `s3_complete.py` | Complète la partie gauche et la croûte avant (tableau ci-dessus), et calcule le contour de la pizza pour le maillage 3D. |
| `s4_crust_face.py` | Construit la face extérieure de la croûte. |
| `s5_maps.py` | Produit le relief (`hgt.png`, `bump-*.webp`), la brillance (`rough.png`) et les textures web (`top-*.avif`, `top-*.webp`) dans `out/`. |
| `s6_data.py` | Écrit `../pizza-data.js` et copie les textures avec une empreinte dans leur nom vers `assets/img/pizza3d/`. |

`fit_ellipse.py`, `circlepose.py` et `ortho.py` sont les outils de calcul communs. `tracings/` contient les deux
seuls tracés relevés à l'œil sur la photo : le haut de la paroi avant de la boîte et la crête de la croûte
avant. `work/` (fichiers intermédiaires) et `out/` sont recréés à chaque lancement.

Ensuite, reconstruire la page :

```bash
cd .. && sh bundle.sh && cd .. && python3 build.py
```

## Pour une 3D encore plus nette

Le fichier d'origine de la photo, en pleine résolution, donnerait une pizza nettement plus précise. Une photo
prise exactement du dessus, sur fond uni, pizza entière, serait encore mieux : il n'y aurait plus rien à
redresser ni à compléter. Remplacer alors `source/vegetarienne-instagram.png`, revoir les tracés de `tracings/`
et relancer `sh run.sh`.
