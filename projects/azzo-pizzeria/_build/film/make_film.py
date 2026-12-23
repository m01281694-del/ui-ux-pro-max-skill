#!/usr/bin/env python3
"""Fabrique le film de l'accueil à partir de la vidéo source.

Source : _build/film/source/azzo-hero-canva.mp4
  Vidéo GÉNÉRÉE PAR IA (Canva, décembre 2026) d'après la vraie photo de la
  Végétarienne d'AZZO (_build/film/reference/vegetarienne-instagram.png).
  Ce n'est pas un tournage : le site le signale sous le film.
  1344 x 768, 24 images/s, 15,08 s, trois plans :
    0     -> 6,04 s   la pizza sort de l'ombre, la caméra s'approche
    6,04  -> 11,08 s  une part est soulevée, le fromage file
    11,08 -> 15,08 s  gros plan sur la croûte
  (son retiré : le site joue toujours le film en muet)
  Le film du site commence à 1,625 s (image 39) : avant, une lampe de bureau occupe
  le coin gauche de l'image. Il dure donc 13,46 s ; ses coupes tombent à 4,417 et
  9,458 s (images 106 et 227).

Sorties :
  assets/film/film-wide-<empreinte>.mp4     ordinateur, 1344 x 768
  assets/film/film-square-<empreinte>.mp4   mobile, 768 x 768, recadré plan par plan
  assets/film/film.json                     noms, durée, coupes : lu par build.py
  _build/sources/film-*.jpg                 images fixes, déclinées par images.py :
      film-poster / film-poster-sq   1re image du film (affichée avant la vidéo)
      film-still  / film-still-sq    la part qui file (version sans animation)

Encodage : H.264, une image clé toutes les 8 images (6 sur mobile), pour que le
défilement puisse piloter le film image par image sans à-coups.
Les noms de fichiers changent avec le contenu : assets/ est mis en cache un an.

Usage : python3 _build/film/make_film.py      (puis python3 _build/build.py)
"""
import hashlib, json, pathlib, subprocess, tempfile
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
SRC = HERE / "source" / "azzo-hero-canva.mp4"
OUT = ROOT / "assets" / "film"
STILLS = ROOT / "_build" / "sources"

FPS = 24
TRIM_F, CUT_F = 39, (145, 266)  # en images de la source : début du film, coupes (mesurées)
TRIM = TRIM_F / FPS             # 1,625 s
CUTS = tuple((c - TRIM_F) / FPS for c in CUT_F)  # coupes en temps du film : 4,417 et 9,458 s
SW = tuple(c - .5 / FPS for c in CUTS)           # bascule du recadrage : entre les 2 images de la coupe
# recadrage carré (mobile) : bord gauche du carré de 768 px, plan par plan, sur le sujet
SQ_X = (288, 150, 96)
CROP = (f"crop=768:768:x='if(lt(t\\,{SW[0]:.4f})\\,{SQ_X[0]}\\,"
        f"if(lt(t\\,{SW[1]:.4f})\\,{SQ_X[1]}\\,{SQ_X[2]}))':y=0")
SHARP = "unsharp=5:5:0.35:5:5:0"
COLOR = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"]
POSTER_T, STILL_T = TRIM, 9.6   # temps dans la vidéo source


def ff(*args):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *args], check=True)


def encode(name, vf, crf, gop):
    tmp = OUT / f"{name}.tmp.mp4"
    ff("-ss", f"{TRIM:.4f}", "-i", str(SRC), "-an", "-vf", f"{vf},format=yuv420p",
       "-c:v", "libx264", "-preset", "slower", "-tune", "film", "-crf", str(crf),
       "-g", str(gop), "-keyint_min", str(gop), "-sc_threshold", "0",
       "-profile:v", "high", "-level", "4.0", *COLOR, "-movflags", "+faststart", str(tmp))
    digest = hashlib.sha1(tmp.read_bytes()).hexdigest()[:8]
    final = OUT / f"{name}-{digest}.mp4"
    tmp.replace(final)
    return final


def still(t, vf, name):
    with tempfile.TemporaryDirectory() as d:
        png = pathlib.Path(d) / "f.png"
        # même filtre que la vidéo, conversion BT.709 : l'affiche et la 1re image du film se superposent sans saut.
        # -ss TRIM avant l'entrée puis -ss (t - TRIM) après : le temps vu par le recadrage est celui du film
        ff("-ss", f"{TRIM:.4f}", "-i", str(SRC), "-ss", f"{t - TRIM:.3f}", "-frames:v", "1",
           "-vf", f"{vf},scale=in_color_matrix=bt709:in_range=tv:out_range=pc,format=rgb24", str(png))
        Image.open(png).convert("RGB").save(STILLS / f"{name}.jpg", "JPEG", quality=95, subsampling=0)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for f in OUT.glob("film-*.mp4"):
        f.unlink()
    wide = encode("film-wide", SHARP, 28, 8)
    square = encode("film-square", f"{CROP},{SHARP}", 29, 6)
    still(POSTER_T, SHARP, "film-poster")
    still(POSTER_T, f"{CROP},{SHARP}", "film-poster-sq")
    still(STILL_T, SHARP, "film-still")
    still(STILL_T, f"{CROP},{SHARP}", "film-still-sq")
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
                                str(wide)], capture_output=True, text=True, check=True).stdout)
    meta = {"wide": {"src": f"assets/film/{wide.name}", "w": 1344, "h": 768, "bytes": wide.stat().st_size},
            "square": {"src": f"assets/film/{square.name}", "w": 768, "h": 768, "bytes": square.stat().st_size},
            "duration": round(dur, 3), "fps": FPS, "cuts": [round(c, 4) for c in CUTS]}
    (OUT / "film.json").write_text(json.dumps(meta, indent=1), encoding="utf-8")
    print(json.dumps(meta, indent=1))


if __name__ == "__main__":
    main()
