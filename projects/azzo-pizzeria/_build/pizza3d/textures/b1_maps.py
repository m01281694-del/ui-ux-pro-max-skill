import numpy as np, json, hashlib, io
from PIL import Image
from scipy import ndimage as ndi
OUT = 'out'; import os; os.makedirs(OUT, exist_ok=True)
full = Image.open('source/photo-full.jpg').convert('RGB')
o = json.load(open('work/outline.json'))
cx, cy = o['cx'], o['cy']; Rout = np.array(o['Rout']); Rm = Rout.mean()
mask_full = np.asarray(Image.open('work/mask.png')) > 127
# ---------------- crop square around the pizza ----------------
half = float(np.ceil(Rout.max() * 1.025)); S = 2 * half
x0, y0 = cx - half, cy - half
print('crop', x0, y0, S)
# ---------------- half-res analysis ----------------
Hs = 2
im = np.asarray(full.resize((full.width // Hs, full.height // Hs), Image.LANCZOS)).astype(np.float32) / 255
mask = np.asarray(Image.fromarray(mask_full.astype(np.uint8) * 255).resize((full.width // Hs, full.height // Hs), Image.BILINEAR)) > 127
hh, ww = mask.shape
ccx, ccy, RR = cx / Hs, cy / Hs, Rm / Hs
R_, G_, B_ = im[..., 0], im[..., 1], im[..., 2]
mx = im.max(2); mn = im.min(2); V = mx; Sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
Hue = np.zeros_like(mx)
d = np.maximum(mx - mn, 1e-6)
Hue = np.where(mx == R_, ((G_ - B_) / d) % 6, np.where(mx == G_, (B_ - R_) / d + 2, (R_ - G_) / d + 4)) / 6
Lum = im @ np.array([.299, .587, .114], np.float32)
yy, xx = np.mgrid[0:hh, 0:ww].astype(np.float32)
rr = np.hypot(xx - ccx, yy - ccy); th = np.arctan2(yy - ccy, xx - ccx)
def interp_ang(arr, ang):  # arr sampled at 0.5 deg
    i = (np.degrees(ang) % 360) * (len(arr) / 360)
    return np.interp(i, np.arange(len(arr) + 1), np.r_[arr, arr[0]])
Ro = interp_ang(Rout / Hs, th)
# olives: dark purple-black blobs
dark = (V < .30) & mask & (rr < .93 * RR)
dark = ndi.binary_closing(dark, iterations=2)
dark = ndi.binary_fill_holes(dark)
lab, n = ndi.label(dark)
areas = ndi.sum(dark, lab, range(1, n + 1))
olive = np.isin(lab, 1 + np.nonzero(areas > 900)[0])
olive = ndi.binary_opening(olive, iterations=2)
lab, n = ndi.label(olive)
keep = [i + 1 for i, a in enumerate(ndi.sum(olive, lab, range(1, n + 1))) if a > 2000]
olive = np.isin(lab, keep); lab, n = ndi.label(olive)
ell = np.zeros(olive.shape, np.float32)   # 0..1 dome profile inside fitted ellipses
OLIVES = []
for i in range(1, n + 1):
    ys_, xs_ = np.nonzero(lab == i)
    mx_, my_ = xs_.mean(), ys_.mean()
    cov = np.cov(np.stack([xs_ - mx_, ys_ - my_]))
    evals, evecs = np.linalg.eigh(cov)
    ax = 2.0 * np.sqrt(evals) * 1.04            # semi-axes of the ellipse with the same area
    x0b, x1b = int(mx_ - ax.max() * 1.3), int(mx_ + ax.max() * 1.3)
    y0b, y1b = int(my_ - ax.max() * 1.3), int(my_ + ax.max() * 1.3)
    gy, gx = np.mgrid[y0b:y1b, x0b:x1b].astype(np.float32)
    p = np.stack([gx - mx_, gy - my_], -1) @ evecs
    dd = np.sqrt((p[..., 0] / ax[0]) ** 2 + (p[..., 1] / ax[1]) ** 2)
    prof_ = np.sqrt(np.clip(1 - dd ** 2, 0, 1))
    sub = ell[y0b:y1b, x0b:x1b]; np.maximum(sub, prof_, out=sub)
    OLIVES.append([float(mx_), float(my_), float(ax[0]), float(ax[1])])
olive = ell > 0
print('olives kept', n)
print('olives found', n, 'areas', sorted([int(a) for a in ndi.sum(olive, lab, range(1, n + 1))]))
# toppings (sauce red or pale cheese) vs crust, to find the crust inner edge per angle
sauce = ((Hue < .045) | (Hue > .96)) & (Sat > .55) & (V > .3)
cheese = (Sat < .34) & (V > .82)
top_score = ndi.uniform_filter((sauce | cheese).astype(np.float32), 7)
NA = 720; angs = np.arange(NA) * 2 * np.pi / NA
Rin = np.zeros(NA)
for i, a in enumerate(angs):
    ro = interp_ang(Rout / Hs, np.array([a]))[0]
    rs = np.arange(ro * .995, ro * .74, -.5)
    v = ndi.map_coordinates(top_score, [ccy + np.sin(a) * rs, ccx + np.cos(a) * rs], order=1)
    minw = .045 * RR
    k = np.nonzero((v > .55) & (ro - rs > minw))[0]
    Rin[i] = rs[k[0]] if len(k) else ro - .1 * RR
w = Rout / Hs - Rin
w_med = ndi.median_filter(w, size=31, mode='wrap')
w_s = ndi.uniform_filter1d(np.clip(w_med, .085 * RR, .13 * RR), 15, mode='wrap')
print('crust width (in R): min %.3f mean %.3f max %.3f' % (w_s.min() / RR, w_s.mean() / RR, w_s.max() / RR))
W_ = interp_ang(w_s, th)
xc = np.clip((Ro - rr) / np.maximum(W_, 1), 0, 1.6)   # 0 outer edge -> 1 inner crust edge
# ---------------- heights (world units, R = 1) ----------------
H_CH, H_EDGE, H_PEAK = .05, .034, .112
kx = np.array([0, .06, .14, .28, .42, .6, .8, 1.0, 1.25])
ky = np.array([H_EDGE, .07, .093, .108, H_PEAK, .104, .082, .058, H_CH])
from scipy.interpolate import PchipInterpolator
prof = PchipInterpolator(kx, ky)(np.clip(xc, 0, 1.25))
# puff variation around the rim + lumps from the crust shading
rng = np.random.default_rng(7)
nz = ndi.gaussian_filter1d(rng.normal(size=NA), 9, mode='wrap'); nz /= np.abs(nz).max()
puff = 1 + .14 * interp_ang(nz, th)
crustL = ndi.gaussian_filter(Lum, 2) - ndi.gaussian_filter(Lum, 14)
crust_w = np.clip(1.15 - xc, 0, 1)            # 1 inside crust band
h = H_CH + (prof - H_CH) * puff
h += crust_w * crustL * .05
# cheese relief: browned bubbles slightly raised, sauce slightly lower
brown = np.clip((Sat - .35) * 2.2, 0, 1) * (V > .45) * (Hue > .03) * (Hue < .12)
inner = np.clip(xc - 1.0, 0, .25) / .25        # 0 at crust edge -> 1 inside
cheese_rel = .006 * ndi.gaussian_filter(brown.astype(np.float32), 3) + .003 * ndi.gaussian_filter(cheese.astype(np.float32), 4) - .004 * ndi.gaussian_filter(sauce.astype(np.float32), 4)
h += cheese_rel * np.clip(xc - .85, 0, .15) / .15
# olives: domes
olive_h = .044 * ell ** .85
h = np.maximum(h, H_CH + olive_h)
h = ndi.gaussian_filter(h, 1.2)
h[~mask] = H_EDGE * .9
print('height range', float(h[mask].min()), float(h[mask].max()))
HMAX = .16
def crop_half(a, size, mode=Image.BILINEAR):
    img = Image.fromarray(a)
    return img.resize((size, size), mode, box=(x0 / Hs, y0 / Hs, (x0 + S) / Hs, (y0 + S) / Hs))
hq = np.clip(h / HMAX * 255, 0, 255).astype(np.uint8)
hgt = crop_half(hq, 512); hgt.save(f'{OUT}/hgt.png', optimize=True)
# ---------------- roughness ----------------
rough = np.full(h.shape, .5, np.float32)
rough = np.where(cheese, .34, rough)
rough = np.where(brown > .3, .48, rough)
rough = np.where(sauce, .36, rough)
crust_zone = (xc < 1.0) & mask
flour = crust_zone & (Sat < .3) & (V > .7)
rough = np.where(crust_zone, .7, rough); rough = np.where(flour, .86, rough)
rough = np.where(olive, .2, rough)
rough = ndi.gaussian_filter(rough, 1.5)
rq = np.clip(rough * 255, 0, 255).astype(np.uint8)
crop_half(rq, 512).save(f'{OUT}/rough.png', optimize=True)
# ---------------- albedo: edge-padded, cropped, resized ----------------
A = np.asarray(full).copy()
idx = ndi.distance_transform_edt(~mask_full, return_distances=False, return_indices=True)
A = A[idx[0], idx[1]]
Aimg = Image.fromarray(A)
for size in (2048, 1024):
    t = Aimg.resize((size, size), Image.LANCZOS, box=(x0, y0, x0 + S, y0 + S))
    t.save(f'{OUT}/top-{size}.webp', quality=78, method=6)
    t.save(f'{OUT}/top-{size}.avif', quality=62, speed=2)
# preview of the height map and debug overlays
Image.fromarray(hq).resize((896, 896)).save('work/height-prev.png')
Image.fromarray((np.clip(xc, 0, 1) * 255).astype(np.uint8)).resize((896, 896)).save('work/xc-prev.png')
json.dump({'cx': cx, 'cy': cy, 'Rm': Rm, 'x0': x0, 'y0': y0, 'S': S, 'HMAX': HMAX, 'H_EDGE': H_EDGE, 'H_CH': H_CH}, open(f'{OUT}/frame.json', 'w'))
for f in sorted(os.listdir(OUT)): print(f, os.path.getsize(f'{OUT}/{f}'))
