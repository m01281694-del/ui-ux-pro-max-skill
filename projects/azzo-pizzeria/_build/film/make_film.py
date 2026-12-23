#!/usr/bin/env python3
"""Fabrique les fichiers du film de l'accueil à partir du master HD.

Chaîne complète :
  _build/film/source/azzo-hero-canva.mp4  vidéo GÉNÉRÉE PAR IA (Canva, décembre 2026) d'après la vraie photo de la
                                          Végétarienne d'AZZO (_build/film/reference/vegetarienne-instagram.png),
                                          1344 x 768, 24 images/s. Ce n'est pas un tournage : le site le signale.
  _build/film/enhance.py                  -> azzo-hero-hd60.mp4 : agrandie x1,5 et passée à 60 images/s par IA
                                          (Real-ESRGAN puis RIFE, plan par plan), 2016 x 1152
  ce script                               -> assets/film/ : plusieurs tailles et formats, et les images fixes

Le film dure 13,37 s, en trois plans (le début de la source, où une lampe de bureau occupe le coin gauche,
est coupé : le film commence à l'image 39 de la source) :
  0     -> 4,383 s  la pizza sort de l'ombre, la caméra s'approche
  4,383 -> 9,4 s    une part est soulevée, le fromage file
  9,4 s -> fin      gros plan sur la croûte

Sorties (les noms changent avec le contenu : assets/ est mis en cache un an) :
  assets/film/film-wide-2016-{av1,hevc,h264}-*.mp4    ordinateur, écrans couchés : 2016 x 1152
  assets/film/film-square-1152-{av1,hevc,h264}-*.mp4  mobile : 1152 x 1152, recadré plan par plan
  assets/film/film.json     cadence, durée, coupes, fichiers (taille, format, débit) : lu par build.py
  _build/sources/film-*.jpg images fixes, déclinées par images.py :
      film-poster / film-poster-sq   1re image du film (affichée avant la vidéo)
      film-still  / film-still-sq    la part qui file (version sans animation)

Formats : AV1 et HEVC en 10 bits (dégradés sombres sans bandes) pour les appareils qui les décodent avec leur
circuit vidéo, H.264 pour tous les autres ; le script de l'accueil choisit (choose() dans template.html).
Une image clé toutes les 15 images (0,25 s) : le défilement pilote le film image par image sans à-coups.

Usage : python3 _build/film/make_film.py      (puis python3 _build/build.py)
"""
import hashlib, json, pathlib, subprocess, tempfile
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
MASTER = HERE / "source" / "azzo-hero-hd60.mp4"
META = json.loads(MASTER.with_suffix(".json").read_text(encoding="utf-8"))
OUT = ROOT / "assets" / "film"
STILLS = ROOT / "_build" / "sources"

FPS, N, CUT_F = META["fps"], META["frames"], META["cut_frames"]   # 60, 802, [263, 564]
GOP = 15
# recadrage carré (mobile) : bord gauche du carré de 1152 px, plan par plan, sur le sujet ; il change d'un plan
# à l'autre exactement à la coupe (n = numéro d'image)
SQ, SQ_X = 1152, (432, 225, 144)
CROP = (f"crop={SQ}:{SQ}:x='if(lt(n\\,{CUT_F[0]})\\,{SQ_X[0]}\\,"
        f"if(lt(n\\,{CUT_F[1]})\\,{SQ_X[1]}\\,{SQ_X[2]}))':y=0")
POSTER_F, STILL_F = 0, 478          # 1re image ; la part soulevée, fils de fromage tendus (7,97 s, image d'origine)
COLOR = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"]
# [disposition, largeur, hauteur, filtre, {format: qualité}] ; qualité = CRF (plus bas = plus fin, plus lourd).
# Calibré sur le 1er plan (SSIM contre les images de l'IA) ; un peu plus léger sur mobile (écran plus petit)
VARIANTS = [
    ("wide", 2016, 1152, None, {"av1": 37, "hevc": 24, "h264": 23}),
    ("square", SQ, SQ, CROP, {"av1": 39, "hevc": 26, "h264": 24}),
]
ORDER = ("av1", "hevc", "h264")     # ordre de préférence du script de l'accueil


def shot_x(n):
    return SQ_X[sum(n >= c for c in CUT_F)]


def ff(*args):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *args], check=True)


def codec_args(codec, crf, w, h):
    if codec == "av1":
        # niveau AV1 : SVT-AV1 annonce 4.1 même au-delà de sa taille maximale d'image (2 228 224 pixels) ;
        # on déclare 5.0 pour 2016 x 1152, sinon un décodeur matériel strict pourrait refuser le fichier
        lvl = ":level=50" if w * h > 2228224 else ""
        return ["-c:v", "libsvtav1", "-preset", "4", "-crf", str(crf), "-g", str(GOP), "-pix_fmt", "yuv420p10le",
                "-svtav1-params", f"tune=0:scd=0{lvl}"]
    if codec == "hevc":
        return ["-c:v", "libx265", "-preset", "slow", "-crf", str(crf), "-pix_fmt", "yuv420p10le", "-tag:v", "hvc1",
                "-x265-params", f"keyint={GOP}:min-keyint={GOP}:scenecut=0:open-gop=0:log-level=error"]
    # niveau H.264 : 4.2 quand la taille d'image le permet (x264 limite alors ses images de référence), car certains
    # décodeurs matériels de téléphones ne vont pas au-delà ; le grand format (2016 x 1152 à 60 images/s) demande 5.0
    mbs = -(-w // 16) * -(-h // 16)
    lvl = ["-level:v", "4.2"] if mbs <= 8704 and mbs * FPS <= 522240 else []
    return ["-c:v", "libx264", "-preset", "slower", "-tune", "film", "-crf", str(crf), "-pix_fmt", "yuv420p",
            "-profile:v", "high", *lvl, "-g", str(GOP), "-keyint_min", str(GOP), "-sc_threshold", "0"]


def probe(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                        "stream=codec_name,profile,level,width,height,pix_fmt:format=duration,size",
                        "-of", "json", str(path)], capture_output=True, text=True, check=True)
    j = json.loads(r.stdout)
    return j["streams"][0], j["format"]


def mime(st):
    """Type MIME exact (codec, profil, niveau) : le navigateur sait d'avance s'il peut le décoder."""
    lvl, ten = int(st["level"]), "10" in st["pix_fmt"]
    if st["codec_name"] == "av1":
        return f'video/mp4; codecs="av01.0.{lvl:02d}M.{10 if ten else 8:02d}"'
    if st["codec_name"] == "hevc":
        return f'video/mp4; codecs="hvc1.{2 if ten else 1}.{4 if ten else 6}.L{lvl}.B0"'
    return f'video/mp4; codecs="avc1.6400{lvl:02X}"'


def encode(kind, w, h, vf, codec, crf):
    tmp = OUT / f"film-{kind}-{w}-{codec}.tmp.mp4"
    ff("-i", str(MASTER), "-an", "-vf", vf or "null", *codec_args(codec, crf, w, h), *COLOR, "-movflags", "+faststart", str(tmp))
    digest = hashlib.sha1(tmp.read_bytes()).hexdigest()[:8]
    final = OUT / f"film-{kind}-{w}-{codec}-{digest}.mp4"
    tmp.replace(final)
    st, fm = probe(final)
    assert (st["width"], st["height"]) == (w, h), (final, st)
    size, dur = int(fm["size"]), float(fm["duration"])
    print(f"{final.name:44s} {size / 1e6:5.2f} Mo  {size * 8 / dur / 1e6:5.2f} Mbit/s  {mime(st)}", flush=True)
    return {"w": w, "h": h, "codec": codec, "type": mime(st), "bitrate": round(size * 8 / dur),
            "src": f"assets/film/{final.name}", "bytes": size}, dur


def still(n, name, x=None):
    with tempfile.TemporaryDirectory() as d:
        png = pathlib.Path(d) / "f.png"
        crop = f"crop={SQ}:{SQ}:{x}:0," if x is not None else ""
        ff("-i", str(MASTER), "-vf", f"select=eq(n\\,{n}),{crop}scale=in_color_matrix=bt709:in_range=tv:out_range=pc,"
           "format=rgb24", "-frames:v", "1", "-fps_mode", "passthrough", str(png))
        Image.open(png).convert("RGB").save(STILLS / f"{name}.jpg", "JPEG", quality=95, subsampling=0)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for f in OUT.glob("film-*.mp4"):
        f.unlink()
    meta = {"fps": FPS, "cuts": [round(c / FPS, 4) for c in CUT_F], "wide": [], "square": []}
    for kind, w, h, vf, crfs in VARIANTS:
        for codec in ORDER:
            if codec in crfs:
                v, dur = encode(kind, w, h, vf, codec, crfs[codec])
                meta[kind].append(v)
                meta["duration"] = round(dur, 3)
    still(POSTER_F, "film-poster"); still(POSTER_F, "film-poster-sq", shot_x(POSTER_F))
    still(STILL_F, "film-still"); still(STILL_F, "film-still-sq", shot_x(STILL_F))
    (OUT / "film.json").write_text(json.dumps(meta, indent=1), encoding="utf-8")
    print(json.dumps({k: meta[k] for k in ("fps", "duration", "cuts")}))


if __name__ == "__main__":
    main()
