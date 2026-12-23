#!/usr/bin/env python3
"""Master HD du film de l'accueil : la vidéo IA de Canva, agrandie puis fluidifiée par IA.

Entrée : _build/film/source/azzo-hero-canva.mp4
  Vidéo GÉNÉRÉE PAR IA (Canva) d'après la vraie photo de la Végétarienne, 1344 x 768, 24 images/s.
  Le film du site commence à l'image 39 (voir make_film.py) : 323 images, 3 plans.

1. Agrandissement par IA : Real-ESRGAN « realesr-general-x4v3 » (x4), mélangé à 35 % avec sa variante
   « wdn » qui garde le grain (réglage choisi sur des gros plans : bulles de la croûte et fils de fromage
   nets, sans effet plastique), puis ramené à 2016 x 1152 (x1,5 par rapport à la source).
2. Passage de 24 à 60 images/s par IA : RIFE 4.22, plan par plan (aucune image n'est calculée à travers
   une coupe). Chaque plan garde sa vitesse réelle : une image toutes les 0,4 image source ; les images
   d'origine sont conservées (1 sur 5), les autres sont calculées à t = 0,2 / 0,4 / 0,6 / 0,8.

Sorties :
  _build/film/source/azzo-hero-hd60.mp4   master 2016 x 1152, 60 images/s (lu par make_film.py)
  _build/film/source/azzo-hero-hd60.json  nombre d'images, cadence, coupes (en images)
  _build/film/work/                        images intermédiaires (PNG, non versionnées ; reprise possible)

Dépendances : PyTorch (le processeur suffit : environ 50 min sur 4 cœurs récents), numpy, Pillow, ffmpeg.
Les poids des deux réseaux sont téléchargés au premier lancement dans _build/film/ai/weights/
(empreintes SHA-256 vérifiées). Licences : _build/film/ai/LICENCES.md.

Usage : python3 _build/film/enhance.py      puis python3 _build/film/make_film.py
"""
import hashlib, json, math, pathlib, subprocess, sys, time, urllib.request
import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
AI = HERE / "ai"
sys.path.insert(0, str(AI))
from rife import Rife  # noqa: E402
from srnet import load as load_sr  # noqa: E402

SRC = HERE / "source" / "azzo-hero-canva.mp4"
MASTER = HERE / "source" / "azzo-hero-hd60.mp4"
WORK = HERE / "work"
WEIGHTS = AI / "weights"
TRIM_F, N_F = 39, 323               # le film : images 39 à 361 de la source
SHOTS = [(0, 106), (106, 227), (227, 323)]   # plans, en images du film : [début, fin)
W, H = 2016, 1152                   # x1,5
SR_STRENGTH = 0.35
FPS_OUT, STEP = 60, 24 / 60
RIFE_VER = "4.22"
MASTER_CRF = 14                     # master quasi sans perte (HEVC 10 bits), assez léger pour le dépôt
FILES = {
    "realesr-general-x4v3.pth": ("https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesr-general-x4v3.pth",
                                 "8dc7edb9ac80ccdc30c3a5dca6616509367f05fbc184ad95b731f05bece96292"),
    "realesr-general-wdn-x4v3.pth": ("https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesr-general-wdn-x4v3.pth",
                                     "1641f8c4464b9f097c9fdda5589273713f67cf59f3d909e0bd688f0cee269dca"),
    f"flownet_v{RIFE_VER}.pkl": (f"https://github.com/HolyWu/vs-rife/releases/download/model/flownet_v{RIFE_VER}.pkl",
                                 "549df85a6e5b55c4488864b21d4c9b35f415070bbb62c22c3cb6bf788c3d4af5"),
}


def fetch_weights():
    WEIGHTS.mkdir(parents=True, exist_ok=True)
    for name, (url, sha) in FILES.items():
        p = WEIGHTS / name
        if not p.exists():
            print("téléchargement", name, flush=True)
            urllib.request.urlretrieve(url, p)
        if hashlib.sha256(p.read_bytes()).hexdigest() != sha:
            p.unlink()
            raise SystemExit(f"{name} : empreinte SHA-256 inattendue, fichier supprimé")


def extract():
    d = WORK / "src"
    if d.exists() and len(list(d.glob("*.png"))) == N_F:
        return d
    d.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(SRC), "-vf",
                    f"select='between(n\\,{TRIM_F}\\,{TRIM_F + N_F - 1})',"
                    "scale=in_color_matrix=bt709:in_range=tv:out_range=pc,format=rgb24",
                    "-fps_mode", "passthrough", "-start_number", "0", str(d / "%04d.png")], check=True)
    return d


@torch.inference_mode()
def upscale(src):
    """x4 par l'IA (bf16 : les unités AMX des Xeon récents le font 3 fois plus vite), puis 2688 x 1536 et 2016 x 1152."""
    d = WORK / "sr"
    d.mkdir(parents=True, exist_ok=True)
    net = load_sr(WEIGHTS / "realesr-general-x4v3.pth", WEIGHTS / "realesr-general-wdn-x4v3.pth",
                  SR_STRENGTH).to(memory_format=torch.channels_last)
    t0, done, P = time.time(), 0, 8
    for f in sorted(src.glob("*.png")):
        out = d / f.name
        if out.exists():
            continue
        x = torch.from_numpy(np.asarray(Image.open(f).convert("RGB"), dtype=np.float32) / 255).permute(2, 0, 1)[None]
        h, w = x.shape[2:]
        x = F.pad(x, (P, P, P, P), mode="reflect").contiguous(memory_format=torch.channels_last)
        with torch.autocast("cpu", dtype=torch.bfloat16):
            y = net(x)
        y = y.float()[:, :, 4 * P:4 * (P + h), 4 * P:4 * (P + w)].clamp(0, 1)
        y = F.interpolate(y, size=(2 * h, 2 * w), mode="bicubic", antialias=True).clamp(0, 1)
        im = Image.fromarray((y[0].permute(1, 2, 0).numpy() * 255 + .5).astype(np.uint8))
        im.resize((W, H), Image.LANCZOS).save(out, compress_level=1)
        done += 1
        if done % 20 == 0:
            print(f"agrandissement : {done} images, {(time.time() - t0) / done:.1f} s/image", flush=True)
    return d


def plan():
    frames, cuts = [], []
    for s, e in SHOTS:
        if frames:
            cuts.append(len(frames))
        for j in range(math.floor((e - 1 - s) / STEP + 1e-9) + 1):
            pos = j * STEP
            i0 = math.floor(pos + 1e-9)
            t = pos - i0
            frames.append((s + i0, round(t, 4) if t > 1e-6 else 0.0))
    return frames, cuts


@torch.inference_mode()
def interpolate(sr):
    d = WORK / "hd60"
    d.mkdir(parents=True, exist_ok=True)
    rife = Rife(RIFE_VER, W, H, 1.0)
    frames, cuts = plan()
    cache = {}

    def get(i):
        if i not in cache:
            if len(cache) > 3:
                cache.clear()
            a = np.asarray(Image.open(sr / f"{i:04d}.png").convert("RGB"))
            cache[i] = (a, rife.prep(a))
        return cache[i]

    t0, done = time.time(), 0
    for k, (i0, t) in enumerate(frames):
        out = d / f"{k:04d}.png"
        if out.exists():
            continue
        a, pa = get(i0)
        if t == 0.0:
            img = a
        else:
            img = rife.interp(pa, get(i0 + 1)[1], t)
            done += 1
        Image.fromarray(img).save(out, compress_level=1)
        if done and done % 50 == 0:
            print(f"60 images/s : {k + 1}/{len(frames)}, {(time.time() - t0) / done:.1f} s par image calculée", flush=True)
    return d, len(frames), cuts


def master(hd, n, cuts):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-framerate", str(FPS_OUT),
                    "-i", str(hd / "%04d.png"), "-frames:v", str(n),
                    "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p10le",
                    "-c:v", "libx265", "-preset", "medium", "-crf", str(MASTER_CRF),
                    "-x265-params", "keyint=60:min-keyint=1:log-level=error",
                    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
                    "-tag:v", "hvc1", "-movflags", "+faststart", str(MASTER)], check=True)
    meta = {"frames": n, "fps": FPS_OUT, "width": W, "height": H, "cut_frames": cuts,
            "source": SRC.name, "trim_frame": TRIM_F, "sr": f"realesr-general-x4v3 (force {SR_STRENGTH})",
            "interpolation": f"RIFE {RIFE_VER}"}
    MASTER.with_suffix(".json").write_text(json.dumps(meta, indent=1), encoding="utf-8")
    print(json.dumps(meta, indent=1))


def main():
    torch.set_num_threads(max(1, torch.get_num_threads()))
    fetch_weights()
    src = extract()
    sr = upscale(src)
    hd, n, cuts = interpolate(sr)
    master(hd, n, cuts)


if __name__ == "__main__":
    main()
