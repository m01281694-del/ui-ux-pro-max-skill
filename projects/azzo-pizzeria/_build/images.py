#!/usr/bin/env python3
"""Optimise les photos de _build/sources/ vers assets/img/.

Pour chaque photo : variantes WebP aux largeurs 480 / 960 / 1600 px (seulement
celles qui ne dépassent PAS la largeur d'origine : aucune image n'est agrandie)
+ un JPEG de secours. Écrit assets/img/manifest.json, lu par build.py.

Les images fixes du film de l'accueil (HERO : affiche et image sans animation,
tirées de la vidéo par _build/film/make_film.py) ont leurs propres largeurs et une
version AVIF en plus, plus légère : ce sont les premières images affichées.

Pour intégrer une photo HD : déposer l'original dans _build/sources/ avec le
même nom (ex. pizza-hero.jpg), puis lancer  python3 _build/build.py
(build.py relance ce script).
"""
import json, pathlib
from PIL import Image, ImageOps

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "_build" / "sources"
OUT = ROOT / "assets" / "img"
WIDTHS = (480, 960, 1600)
MAX_JPEG = 1280
WIDE, SQUARE = (672, 1008, 1344, 2016), (384, 576, 768, 1152)
HERO = {"film-poster": WIDE, "film-still": WIDE, "film-poster-sq": SQUARE, "film-still-sq": SQUARE}  # largeurs > originale ignorées


def run():
    OUT.mkdir(parents=True, exist_ok=True)
    for f in OUT.glob("*"):
        if f.suffix in (".webp", ".avif", ".jpg", ".json"):
            f.unlink()
    manifest = {}
    for src in sorted(SRC.glob("*.jp*g")) + sorted(SRC.glob("*.png")) + sorted(SRC.glob("*.webp")):
        name = src.stem
        im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
        w0, h0 = im.size
        widths = [w for w in WIDTHS if w <= w0] or [w0]
        if w0 not in widths and w0 < WIDTHS[-1] and w0 - widths[-1] > 120:
            widths.append(w0)  # garde la pleine résolution d'origine
        if name in HERO:
            widths = [w for w in HERO[name] if w <= w0] or [w0]
        variants, avif = [], []
        for w in widths:
            h = round(h0 * w / w0)
            v = im if w == w0 else im.resize((w, h), Image.LANCZOS)
            p = OUT / f"{name}-{w}.webp"
            v.save(p, "WEBP", quality=80, method=6)
            variants.append({"w": w, "h": h, "src": f"assets/img/{p.name}"})
            if name in HERO:
                pa = OUT / f"{name}-{w}.avif"
                v.save(pa, "AVIF", quality=64, speed=4)
                avif.append({"w": w, "h": h, "src": f"assets/img/{pa.name}"})
        jw = min(w0, MAX_JPEG)
        jh = round(h0 * jw / w0)
        jpg = OUT / f"{name}.jpg"
        (im if jw == w0 else im.resize((jw, jh), Image.LANCZOS)).save(jpg, "JPEG", quality=80, optimize=True, progressive=True)
        manifest[name] = {"w": w0, "h": h0, "webp": variants, "jpg": f"assets/img/{jpg.name}", "jpg_w": jw, "jpg_h": jh}
        if avif:
            manifest[name]["avif"] = avif
        print(f"{name:20s} {w0}x{h0}  ->  webp {[v['w'] for v in variants]}  jpg {jw}")
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=1), encoding="utf-8")
    return manifest


if __name__ == "__main__":
    run()
