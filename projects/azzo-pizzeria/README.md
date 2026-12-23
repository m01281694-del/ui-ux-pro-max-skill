# AZZO PIZZERIA — site vitrine

Site statique : déposer tout le dossier (sauf `_build/` et `maquette/`, facultatifs) sur l'hébergement.

- Rapport complet, tests et liste des points à confirmer : **RAPPORT-AUDIT.md**
- Modifier la carte, les infos légales ou le domaine : `_build/build.py`, puis `python3 _build/build.py`
- Remplacer une photo par sa version HD : déposer l'original dans `_build/sources/` (même nom), puis relancer le build.
- Film de l'accueil (vidéo générée par IA, voir les révisions 6 et 7 du rapport) :
  - `python3 _build/film/make_film.py` (il faut ffmpeg avec libx264, libx265 et libsvtav1), puis `python3 _build/build.py` : refait les fichiers du site à partir du master HD `_build/film/source/azzo-hero-hd60.mp4` ;
  - `python3 _build/film/enhance.py` (il faut PyTorch ; environ 50 min sur processeur) : refait ce master à partir de la vidéo Canva (agrandissement x1,5 et passage à 60 images/s par IA).
