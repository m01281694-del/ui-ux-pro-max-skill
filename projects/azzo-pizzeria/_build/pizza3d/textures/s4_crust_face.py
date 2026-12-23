"""Step 4: outer face of the crust.

The camera never sees the outer face of the crust (it faces away, or is hidden by the box). It is made of the
crust just inside it, compressed about 1.5 times along the radius, softened along the rim (the photo's
crust carries streaks along the radius), so it does not look stretched on the steep
3D slope, joined to the photo over a short distance and slightly darkened toward the board.
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
W = os.path.join(HERE, 'work'); OUT = os.path.join(HERE, 'out')
os.makedirs(W, exist_ok=True); os.makedirs(OUT, exist_ok=True)
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
N = 2048; KT = 2.0833
rgb = np.load(os.path.join(W, 'final_rgb.npy')).astype(np.float32)
origin = np.load(os.path.join(W, 'origin.npy'))
q = np.load(os.path.join(W, 'q.npy')); rv = np.load(os.path.join(W, 'rv.npy'))
DPH = .05; NPH = int(round(360 / DPH)); phd = np.arange(NPH) * DPH
DS = .0005; srow = np.arange(.84, 1.0351, DS); NR = len(srow)
qp = np.interp(phd, np.arange(720) / 2., q, period=360)
rv_at = lambda a: np.interp(a % 360, np.arange(1440) / 4., rv, period=360) / np.interp(a % 360, np.arange(720) / 2., q, period=360)
def to_px(xw, yw): return xw / KT * N + N / 2 - .5, yw / KT * N + N / 2 - .5
PH, SS = np.meshgrid(np.radians(phd), srow)
xs, ys = to_px(SS * qp[None] * np.cos(PH), SS * qp[None] * np.sin(PH))
P = np.stack([ndi.map_coordinates(rgb[..., c], [ys, xs], order=3, mode='nearest') for c in range(3)], -1).astype(np.float32)
# where the photo's own crust stops (for copied parts: where it stops at the place they were copied from)
xo, yo = to_px(.93 * qp * np.cos(np.radians(phd)), .93 * qp * np.sin(np.radians(phd)))
og = ndi.map_coordinates(origin.astype(float), [yo, xo], order=0)
sb = np.where(og == 2, rv_at(phd - 96), np.where(og == 3, rv_at(phd - 180), rv_at(phd)))
sb = ndi.uniform_filter1d(ndi.median_filter(sb, 61, mode='wrap'), 41, mode='wrap')
sb = np.clip(sb, .945, .975)
band = 1.0 - sb
c = np.minimum(1.5, .058 / band)
s0 = sb - .004 - c * band                  # source of the inner edge of the band
S2 = srow[:, None]
s_src = np.clip(s0[None] + c[None] * (S2 - sb[None]), .86, sb[None] - .004)
ri = (s_src - srow[0]) / DS
face = np.stack([ndi.map_coordinates(P[..., ch], [ri, np.broadcast_to(np.arange(NPH)[None], ri.shape)], order=1, mode='nearest') for ch in range(3)], -1)
# the photo's crust carries streaks along the radius (it was seen at a grazing angle): soften them along the rim
face = np.stack([ndi.gaussian_filter1d(face[..., ch], 7, axis=1, mode='wrap') for ch in range(3)], -1)
t = np.clip((S2 - sb[None]) / band[None], 0, 1.2)
face *= ((.985 - .13 * t)[..., None] * np.stack([np.ones_like(t), .99 - .05 * t, .97 - .1 * t], -1))
wf = np.clip((S2 - (sb[None] - .004)) / .008, 0, 1); wf = wf * wf * (3 - 2 * wf)
newP = P * (1 - wf[..., None]) + face * wf[..., None]
# back to the square texture, only where something changed
u = (np.arange(N) + .5) / N
X, Y = np.meshgrid((u - .5) * KT, (u - .5) * KT); rho = np.hypot(X, Y); phi = np.degrees(np.arctan2(Y, X)) % 360
qq = np.interp(phi, np.arange(720) / 2., q, period=360); s = rho / qq
ci = phi / DPH; ri2 = np.clip((s - srow[0]) / DS, 0, NR - 1)
wfc = ndi.map_coordinates(np.concatenate([wf, wf[:, :4]], 1), [ri2, ci], order=1) * (s >= srow[0])
m = wfc > 0
newC = rgb.copy()
for ch in range(3):
    pc = np.concatenate([newP[..., ch], newP[:, :4, ch]], 1)
    newC[..., ch][m] = ndi.map_coordinates(pc, [ri2[m], ci[m]], order=3, mode='nearest')
newC = rgb * (1 - wfc[..., None]) + newC * wfc[..., None]
outside = s > 1.035
r_in = np.minimum(rho, 1.03 * qq)
xs, ys = to_px(r_in * np.cos(np.radians(phi)), r_in * np.sin(np.radians(phi)))
pad = np.stack([ndi.map_coordinates(newC[..., ch], [ys, xs], order=1) for ch in range(3)], -1)
newC = np.clip(np.where(outside[..., None], pad, newC), 0, 255).astype(np.float32)
origin2 = origin.copy()
origin2[(wfc > .5) & (s <= 1.0)] = 1
origin2[s > 1.0] = 255
np.save(os.path.join(W, 'final2_rgb.npy'), newC); np.save(os.path.join(W, 'origin2.npy'), origin2)
Image.fromarray(newC.astype(np.uint8)).save(os.path.join(W, 'top-view.png'))
cnt = {k: float((origin2[s <= 1] == k).mean()) for k in (0, 1, 2, 3)}
print('share: photo %.1f%%, crust outer face %.1f%%, front crust (right crust turned 96) %.1f%%, left (right half turned 180) %.1f%%' % tuple(100 * cnt[k] for k in (0, 1, 2, 3)))
