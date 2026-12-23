# AZZO PIZZERIA — site vitrine

Site statique : déposer tout le dossier (sauf `_build/` et `maquette/`, facultatifs) sur l'hébergement.

- Rapport complet, tests et liste des points à confirmer : **RAPPORT-AUDIT.md**
- Modifier la carte, les infos légales ou le domaine : `_build/build.py`, puis `python3 _build/build.py`
- Remplacer une photo par sa version HD : déposer l'original dans `_build/sources/` (même nom), puis relancer le build.
- Film de l'accueil (vidéo générée par IA, voir la révision 6 du rapport) : `python3 _build/film/make_film.py` (il faut ffmpeg), puis `python3 _build/build.py`.
