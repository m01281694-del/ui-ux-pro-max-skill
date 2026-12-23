"""Step 5: relief, roughness and web textures from the completed top view.
 - out/top-2048 / top-1024 (.avif, .webp): the photo, lightly sharpened;
 - out/hgt.png: slow height of the pizza (crust profile, gentle swell of the toppings) for the 3D mesh;
 - out/bump-1024 / bump-512 (.webp, lossless): fine relief for the lighting (olives, peppers, cheese);
 - out/rough.png: how glossy each part is (olives, peppers and cheese glossy, crust matte).
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
W = os.path.join(HERE, 'work'); OUT = os.path.join(HERE, 'out')
os.makedirs(W, exist_ok=True); os.makedirs(OUT, exist_ok=True)
import numpy as np, json, os
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
from ortho import crust_profile
N = 2048; KT = 2.0833; HMAX = .16
rgb = np.load(os.path.join(W, 'final2_rgb.npy'))
u = (np.arange(N) + .5) / N
X, Y = np.meshgrid((u - .5) * KT, (u - .5) * KT)
rho_true = np.hypot(X, Y)
phi = np.degrees(np.arctan2(Y, X)) % 360
q = np.load(os.path.join(W, 'q.npy'))                                  # outline radius / 1, every 0.5 deg
qphi = np.interp(phi, np.arange(720) / 2., q, period=360)
rho = rho_true / qphi                                    # radius relative to the local outline
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
im = rgb / 255.
R_, G_, B_ = im[..., 0], im[..., 1], im[..., 2]
mx, mn = im.max(-1), im.min(-1); V = mx; Sat = (mx - mn) / np.maximum(mx, 1e-4)
Hue = (np.degrees(np.arctan2(np.sqrt(3) * (G_ - B_), 2 * R_ - G_ - B_)) % 360)
Lum = im @ np.array([.299, .587, .114])
inner = 1 - smooth(.83, .87, rho)          # topping plateau
crustw = smooth(.84, .88, rho) * (rho < 1.0)
# ---------------- olives: dark, unsaturated blobs -> domes ----------------
yy_, xx_ = np.mgrid[-7:8, -7:8]; disk7 = (xx_ ** 2 + yy_ ** 2) <= 49
dark = (V < .33) & (rho < .9)
dark = ndi.binary_closing(dark, structure=disk7, iterations=1)   # bridge the glossy highlights
dark = ndi.binary_fill_holes(dark)
dark = ndi.binary_opening(dark, structure=disk7, iterations=1)   # drop thin dark bits (grilled mushroom edges, herbs)
lab, n = ndi.label(dark)
areas = ndi.sum(dark, lab, range(1, n + 1))
keep = 1 + np.nonzero(areas > 2500)[0]
olive = np.isin(lab, keep)
dist = ndi.distance_transform_edt(olive)
dome = np.zeros_like(dist)
lab2, n2 = ndi.label(olive)
dmax = ndi.maximum(dist, lab2, range(1, n2 + 1))
for i in range(1, n2 + 1):
    m = lab2 == i
    dome[m] = np.sqrt(np.clip(1 - (1 - dist[m] / max(dmax[i - 1], 1)) ** 2, 0, 1))
print('olives', n2, 'areas', sorted(int(a) for a in areas[keep - 1]))
# ---------------- other toppings ----------------
red = ((Hue < 18) | (Hue > 340)) & (Sat > .55) & (V > .35)
green = (Hue > 60) & (Hue < 150) & (Sat > .35) & (V > .25)
pepper = ndi.gaussian_filter((red | green).astype(float), 2.5)
cheese = (Sat < .5) & (V > .72) & (Hue > 25) & (Hue < 70)
mush = (Sat < .42) & (V > .25) & (V < .62) & ~olive
sauce = ((Hue < 22) | (Hue > 340)) & (Sat > .6) & (V < .6) & ~red
hpL = Lum - ndi.gaussian_filter(Lum, 6)
z0 = crust_profile(wc=.107, peak=.105, plateau=.05)(rho)
# the crust is never even all around: slow rise and fall of its height (about +-9 %)
rng = np.random.default_rng(7)
nz = ndi.gaussian_filter1d(rng.normal(size=720), 16, mode='wrap'); nz /= np.abs(nz).max()
# (none at the two cuts of the slice, 40 and 85 degrees, where the cut faces draw the standard profile)
ang = np.arange(720) / 2.
near_cut = np.maximum(np.exp(-((ang - 40) / 6.) ** 2), np.exp(-((ang - 85) / 6.) ** 2))
nz = nz * (1 - near_cut)
puff = 1 + .09 * np.interp(phi, ang, nz, period=360)
z0 = np.where(rho < 1.0, .05 + (z0 - .05) * np.where(rho > .8, puff, 1), z0)
# fine relief of the toppings and the crust, from the photo (olives domed, peppers and mushrooms raised,
# cheese texture, sauce slightly lower). The 3D mesh is far too coarse for it (vertices 10 to 30 photo pixels
# apart: olive-sized bumps turn into facets), so only its slow part goes into the mesh height; the rest is a
# per-pixel relief map (bump map) used for the lighting.
detail = inner * (.003 * np.tanh(hpL / .06) + .005 * pepper + .004 * ndi.gaussian_filter(mush.astype(float), 2) + .022 * dome
                  - .0015 * ndi.gaussian_filter(sauce.astype(float), 3))
detail += crustw * .0025 * np.tanh(ndi.gaussian_filter(hpL, 1.5) / .08)
detail = ndi.gaussian_filter(detail, .8)
slow = ndi.gaussian_filter(detail, 24)
fine = detail - slow
z = z0 + slow
z[rho > 1.0] = .01
print('height range', float(z[rho < 1].min()), float(z[rho < 1].max()), ' fine relief +-%.4f' % float(np.abs(fine).max()))
HB = .024                                                  # world units for a full-range step of the relief map
bq = np.clip(128 + fine / HB * 127, 0, 255)
b1024 = ndi.gaussian_filter(np.asarray(Image.fromarray(bq.astype(np.float32)).resize((1024, 1024), Image.BOX)), .6)
for size, arr in ((1024, b1024), (512, np.asarray(Image.fromarray(b1024.astype(np.float32)).resize((512, 512), Image.BOX)))):
    Image.fromarray(np.clip(np.round(arr), 0, 255).astype(np.uint8)).save(f'{OUT}/bump-{size}.webp', lossless=True, method=6)
hq = np.clip(z / HMAX * 255, 0, 255).astype(np.uint8)
Image.fromarray(hq).resize((512, 512), Image.BOX).save(f'{OUT}/hgt.png', optimize=True)
# ---------------- roughness ----------------
r = np.full(z.shape, .46)
r = np.where(cheese, .32, r)
r = np.where(red | green, .3, r)
r = np.where(mush, .55, r)
r = np.where(sauce, .38, r)
crustzone = rho > .865
flour = crustzone & (Sat < .32) & (V > .75)
r = np.where(crustzone, .7, r); r = np.where(flour, .84, r)
r = np.where(olive, .18, r)
r = np.where(rho > .955, .86, r)                  # outer face of the crust: matte
r = ndi.gaussian_filter(r, 1.5)
Image.fromarray(np.clip(r * 255, 0, 255).astype(np.uint8)).resize((512, 512), Image.BOX).save(f'{OUT}/rough.png', optimize=True)
# ---------------- albedo ----------------
A = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
A2 = A.filter(ImageFilter.UnsharpMask(radius=1.6, percent=45, threshold=2))
for size, img in ((2048, A2), (1024, A)):
    t = img if size == 2048 else img.resize((1024, 1024), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.0, percent=30, threshold=2))
    t.save(f'{OUT}/top-{size}.webp', quality=80, method=6)
    t.save(f'{OUT}/top-{size}.avif', quality=64, speed=2)
json.dump({'HMAX': HMAX, 'HB': HB}, open(f'{OUT}/frame.json', 'w'))
for f in sorted(os.listdir(OUT)): print(f, os.path.getsize(f'{OUT}/{f}'))
