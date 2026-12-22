# Texture de la pizza 3D (accueil)

Chaîne qui transforme une photo de pizza **vue de dessus** en données pour la 3D de l'accueil
(`_build/pizza3d/pizza3d.src.js`) : relief, brillance, texture web et tracé exact de la part qu'on soulève.

## Image utilisée aujourd'hui

`source/photo-full.jpg` est une **image générée par IA** (Moda, modèle nano-banana-pro, à partir de la photo
« pizza-hero » du site comme référence de style). C'est une illustration : elle ne représente pas une recette
précise de la carte. À remplacer de préférence par une vraie photo d'une pizza AZZO.

Photo idéale pour la remplacer : vue exactement du dessus, pizza entière déjà coupée en parts, fond uni sombre,
lumière douce, au moins 3000 × 3000 px.

## Étapes (Python 3 avec numpy, scipy et Pillow)

Lancer chaque script depuis ce dossier :

```bash
python3 a1_mask.py source/photo-full.jpg work   # détourage : work/mask.png, work/outline.json
python3 a4_hess.py                              # carte des traits de coupe (work/valley.npy)
python3 a5_fit2.py && python3 a6_trace.py && python3 a7_lines.py   # traits de coupe -> work/seams4.json
python3 b1_maps.py                              # out/ : relief, brillance, textures AVIF/WebP, frame.json
python3 b2_data.py                              # ../pizza-data.js + fichiers avec empreinte dans assets/img/pizza3d/
```

Vérifier ensuite à l'œil, sur les aperçus de `work/`, que les deux traits de la part soulevée
(index 4 et 5 dans `seams4.json`) tombent bien sur les coupes de la photo. Puis :

```bash
cd .. && sh bundle.sh && cd .. && python3 build.py
```

`work/outline.json`, `work/seams4.json` et `work/mask.png` sont conservés : ce sont les tracés vérifiés de
l'image actuelle, ce qui permet de relancer directement `b1_maps.py` puis `b2_data.py`.
