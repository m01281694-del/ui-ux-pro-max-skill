"""Step 3: complete the parts of the pizza the photo does not show, using only this same photo.
 - outer slope of the crust beyond what the photo shows: provisional fill (replaced in step 4);
 - front crust hidden by the box wall: the right crust, turned 96 degrees;
 - left part outside the photo frame: the right half turned 180 degrees, toppings and crust (joined to the
   photo along a least-visible seam, with a slow colour match);
 - outline of the pizza for the 3D mesh (work/q.npy): the photo's own outline where it shows it.
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
W = os.path.join(HERE, 'work'); OUT = os.path.join(HERE, 'out')
os.makedirs(W, exist_ok=True); os.makedirs(OUT, exist_ok=True)
import numpy as np, json
from PIL import Image
from scipy import ndimage as ndi
N = 2048; KT = 2.0833
S = np.load(os.path.join(W, 'stage1.npz')); rgb = S['rgb'].astype(np.float32); ok = S['ok']
u = (np.arange(N) + .5) / N
X, Y = np.meshgrid((u - .5) * KT, (u - .5) * KT)
rho = np.hypot(X, Y); phi = np.degrees(np.arctan2(Y, X)) % 360
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def sample(img, xs, ys, order=3):
    return np.stack([ndi.map_coordinates(img[..., c], [ys, xs], order=order, mode='nearest') for c in range(img.shape[-1])], -1)
def to_px(xw, yw): return xw / KT * N + N / 2 - .5, yw / KT * N + N / 2 - .5
def rotate_src(alpha_deg):
    a = np.radians(alpha_deg)        # destination point p takes the colour of rot(-alpha) p
    xs = X * np.cos(a) + Y * np.sin(a); ys = -X * np.sin(a) + Y * np.cos(a)
    return to_px(xs, ys)

# ---------- 1. outer slope of the crust (never visible in the photo): smooth edge colour + crust grain ----------
NPH = 1440
phs = np.radians(np.arange(NPH) / 4.)
rr = np.arange(.6, 1.04, .001)
PH, RR = np.meshgrid(phs, rr)
okp = ndi.map_coordinates(ok.astype(np.float32), list(to_px(RR * np.cos(PH), RR * np.sin(PH)))[::-1], order=0) > .5
rv = np.full(NPH, np.nan)
for j in range(NPH):
    col = okp[:, j]
    if not col[0]: continue
    bad = np.nonzero(~col)[0]
    rv[j] = rr[bad[0] - 1] if len(bad) else rr[-1]
good_ring = ((np.arange(NPH) / 4. >= 226) | (np.arange(NPH) / 4. <= 32))
rv_s = rv.copy(); rv_s[~good_ring] = np.nan
from scipy.ndimage import median_filter
fillv = np.where(np.isnan(rv_s), np.nanmedian(rv_s), rv_s)
rv_s2 = median_filter(fillv, size=21, mode='wrap')
rv_s2 = np.clip(ndi.uniform_filter1d(rv_s2, 9, mode='wrap'), .9, 1.0)
rv_min = ndi.minimum_filter1d(np.where(np.isnan(rv_s), 1.0, rv_s), 13, mode='wrap')
rv_s2 = np.minimum(rv_s2, rv_min) - .004
rvp = np.interp(phi, np.arange(NPH) / 4., rv_s2, period=360)
ring_ok = np.interp(phi, np.arange(NPH) / 4., good_ring.astype(float), period=360) > .5
mirror_zone = (rho > rvp) & ring_ok
# polar resampling of the crust just inside the outline
PHd = np.arange(NPH) / 4.
def polar_band(r_of_phi):
    xs_, ys_ = to_px(r_of_phi * np.cos(np.radians(PHd)), r_of_phi * np.sin(np.radians(PHd)))
    return sample(rgb, xs_, ys_, order=1)
edge = np.mean([polar_band(rv_s2 - d) for d in np.linspace(.006, .022, 6)], 0)          # mean colour just inside
edge = np.stack([ndi.gaussian_filter1d(edge[:, c], 6, mode='wrap') for c in range(3)], -1)  # ~1.5 deg smoothing
ex = np.interp(phi, PHd, np.arange(NPH), period=360)
base_col = np.stack([np.interp(ex, np.arange(NPH + 1), np.r_[edge[:, c], edge[:1, c]]) for c in range(3)], -1)
# crust grain: high-pass of the crust band just inside, moved outward (translation, no mirror)
lowpass = np.stack([ndi.gaussian_filter(rgb[..., c], 5) for c in range(3)], -1)
hp = rgb - lowpass
shift = np.clip(rho - rvp + .012, 0, None)
shift = .012 + (shift % .045)
r_src = np.clip(rvp - shift, .6, 1.)
xs, ys = to_px(r_src * np.cos(np.radians(phi)), r_src * np.sin(np.radians(phi)))
grain = sample(hp, xs, ys, order=1)
t = smooth(rvp - .004, 1.0, rho)
shade = .97 - .3 * t                                   # the outer face is more baked and turns away from the light
outer = (base_col * shade[..., None] * (np.array([1, .97, .93]) - np.array([0, .07, .15]) * t[..., None])) + grain * (1.0 - .3 * t)[..., None]
# blend in over a short distance so the join with the photo is invisible
wO = smooth(rvp - .006, rvp + .004, rho) * ring_ok
base = rgb * (1 - wO[..., None]) + outer * wO[..., None]
valid1 = ok | mirror_zone
valid1 &= ~((rho > rvp) & ~mirror_zone)
np.save(os.path.join(W, 'rv.npy'), rv_s2)

# ---------- 2. crust ring: front part hidden by the box <- right crust (turned 96 deg) ----------
aN = smooth(24, 30, phi) * (1 - smooth(126, 134, phi))
# crust ring; at the front the photo shows toppings right up to the crust ridge, so start the ring further out,
# but always cover what the ridge itself hides (inner slope of the front crust)
inv = np.clip(ndi.gaussian_filter((~valid1).astype(float), 3) * 2.5, 0, 1) * (rho > .8)
wR = smooth(.80, .84, rho) * (1 - aN) + np.maximum(smooth(.85, .88, rho), inv) * aN
aL = smooth(126, 134, phi) * (1 - smooth(230, 238, phi))
xs, ys = rotate_src(96.)                                           # destination phi takes source phi - 96 (right crust, sharp)
copyN = sample(base, xs, ys)
wN = wR * aN
comp = base * (1 - wN[..., None]) + copyN * wN[..., None]
validC = valid1.copy(); validC[wN > .5] = True

# ---------- 3. left part outside the frame <- right half turned 180 deg ----------
xs, ys = rotate_src(180.)
copyL = sample(comp, xs, ys)
validL = ndi.map_coordinates(validC.astype(np.float32), [ys, xs], order=1, mode='constant') > .99
# interior hole (inside the crust ring): seam chosen row by row where photo and copy agree best
miss = (~validC) & (rho < .86) & (phi > 100) & (phi < 250)
miss = ndi.binary_closing(miss, iterations=3) & (rho < .86)
dist = ndi.distance_transform_edt(~miss)
band = (dist > 0) & (dist < 120) & validC & validL & (rho < .84)
d2 = ((comp - copyL) ** 2).sum(-1)
E = np.sqrt(ndi.uniform_filter(d2, 7))
E = np.where(band, E, 1e6); E[miss] = 0
rows = np.nonzero(miss.any(1))[0]
r0, r1 = rows.min(), rows.max()
INF = 1e18
cut = np.zeros(N, int)
acc = np.full((r1 - r0 + 1, N), INF); back = np.zeros((r1 - r0 + 1, N), int)
for k, v in enumerate(range(r0, r1 + 1)):
    m = miss[v]; b = band[v]
    lo = np.nonzero(m)[0].max() + 1 if m.any() else (np.nonzero(b)[0].min() if b.any() else 0)
    hi = np.nonzero(b)[0].max() if b.any() else lo
    cols = np.arange(lo, max(hi, lo) + 1)
    if k == 0: acc[k, cols] = E[v, cols]; continue
    best = np.full(len(cols), INF); arg = cols.copy()
    for d in (-3, -2, -1, 0, 1, 2, 3):
        pc = np.clip(cols + d, 0, N - 1); val = acc[k - 1, pc]
        better = val < best; best[better] = val[better]; arg[better] = pc[better]
    if best.min() >= INF: best = np.zeros(len(cols)); arg = cols
    acc[k, cols] = best + E[v, cols]; back[k, cols] = arg
c = int(np.argmin(acc[-1]))
for k in range(r1 - r0, -1, -1):
    cut[r0 + k] = c; c = back[k, c]
cut_s = ndi.uniform_filter1d(cut.astype(float), 7)
cols = np.arange(N)[None, :]
wLi = 1 - smooth(cut_s[:, None] - 7, cut_s[:, None] + 7, cols)
rowsel = np.zeros(N, bool); rowsel[r0:r1 + 1] = True
wLi[~rowsel] = 0
wLi = np.where(dist < 130, wLi, 0) * (rho < .86) * ((phi > 95) & (phi < 255))
wLi = np.maximum(wLi, miss.astype(float))
wLring = wR * aL                                                   # left crust ring: same 180 degree copy (sharp right crust)
wLint = (1 - wR) * wLi
wL = wLring + wLint
# low-frequency colour match of the copy to its surroundings (normalised convolution of the seam difference)
seam = (wL > .05) & (wL < .95) & validC & validL
diff = np.where(seam[..., None], comp - copyL, 0)
den = ndi.gaussian_filter(seam.astype(float), 50)
off = np.stack([ndi.gaussian_filter(diff[..., ch], 50) for ch in range(3)], -1) / np.maximum(den, 1e-4)[..., None]
off *= np.clip(den * 40, 0, 1)[..., None]
copyLc = copyL + off * .85
final = comp * (1 - wL[..., None]) + copyLc * wL[..., None]
validF = validC | (wL > .5)
holes = (~validF) & (rho <= 1.0)
if holes.any():   # tiny leftovers: nearest valid colour
    idx = ndi.distance_transform_edt(holes, return_distances=False, return_indices=True)
    final = final[idx[0], idx[1]]
wN_save, wL_save = wN, wL

# beyond the pizza: pad with the outermost colours (no dark fringe in the mipmaps)
outside = rho > 1.035
r_in = np.minimum(rho, 1.03)
xs, ys = to_px(r_in * np.cos(np.radians(phi)), r_in * np.sin(np.radians(phi)))
pad = sample(final, xs, ys, order=1)
final = np.where(outside[..., None], pad, final)
final = np.clip(final, 0, 255)
origin = np.zeros((N, N), np.uint8)          # 0 photo, 1 crust outer face, 2 right crust turned 96, 3 right half turned 180
origin[mirror_zone & ~ok] = 1
origin[(wN_save > .5)] = 2
origin[(wL_save > .5)] = 3
origin[rho > 1.0] = 255
np.save(os.path.join(W, 'origin.npy'), origin)
np.save(os.path.join(W, 'final_rgb.npy'), final.astype(np.float32))
cnt = {k: float((origin[rho <= 1] == k).mean()) for k in (0, 1, 2, 3)}
print('share of the pizza: photo %.1f%%, provisional crust edge %.1f%%, front crust (right crust turned 96) %.1f%%, left (right half turned 180) %.1f%%' % tuple(100 * cnt[k] for k in (0, 1, 2, 3)))
print('leftover holes filled:', int(holes.sum()))

# ---------- outline of the pizza for the 3D mesh (radius / 1, every 0.5 degree) ----------
# where the photo shows the crust edge, follow it (smoothed); elsewhere half of it plus a gentle irregularity
ang = np.arange(1440) / 4.
good = (ang >= 236) | (ang <= 22)
dev = rv_s2 - np.median(rv_s2[good])
idx = np.arange(1440); gi = idx[good]
dev_f = np.interp(idx, np.r_[gi - 1440, gi, gi + 1440], np.r_[dev[good], dev[good], dev[good]])
rng = np.random.default_rng(11)
phase = rng.uniform(0, 2 * np.pi, 6)
extra = sum(.0035 / k * np.sin(np.radians(ang) * k + phase[k - 2]) for k in range(2, 8))
dev_f = np.where(good, dev_f, dev_f * .5 + extra)
dev_s = ndi.gaussian_filter1d(dev_f, 16, mode='wrap')
q = (1 + np.clip(dev_s, -.012, .012))[::2]
np.save(os.path.join(W, 'q.npy'), q)
print('outline radius %.4f .. %.4f' % (q.min(), q.max()))
