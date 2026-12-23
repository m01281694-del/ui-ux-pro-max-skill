"""Step 1: outline of the pizza in the source photo and the part of the photo that can be used.

 - work/mask0.png      the pizza (colour of crust and toppings, one connected blob)
 - work/edges.json     its outline: far arc, right side, bottom
 - work/conic-m10.json ellipse through the far arc, the right side and the box rim (10 px lower):
                       only used to keep the middle of the pizza in the usable area
 - work/conic-ridge.json ellipse of the top of the crust ring (far arc, right side 33 px inside, near
                       crust ridge read by eye): the circle the camera pose is computed from
 - work/valid_img.npy  usable photo pixels: the pizza, above the box rim, inside the frame
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
W = os.path.join(HERE, 'work'); os.makedirs(W, exist_ok=True)
import numpy as np, json
from PIL import Image
from scipy import ndimage as ndi
from fit_ellipse import fit_ellipse, ellipse_params, sample

im = np.asarray(Image.open(os.path.join(HERE, 'source', 'vegetarienne-instagram.png')).convert('RGB')).astype(np.float32)
R, G, B = im[..., 0], im[..., 1], im[..., 2]
L = .3 * R + .59 * G + .11 * B
crust = (L > 138) & (R - B > 105) & (G > 95)
crust = ndi.binary_opening(crust, iterations=2)
# the pizza = big connected blob after closing the gaps between toppings
m = ndi.binary_closing(crust, iterations=6)
m = ndi.binary_fill_holes(m | ndi.binary_fill_holes(ndi.binary_closing(crust, iterations=14)))
lab, n = ndi.label(m); sizes = ndi.sum(m, lab, range(1, n + 1)); k = 1 + int(np.argmax(sizes))
m = ndi.binary_fill_holes(lab == k)
Image.fromarray((m * 255).astype(np.uint8)).save(os.path.join(W, 'mask0.png'))
far, right, bot = [], [], []
for x in range(0, 1080, 6):                       # far arc (top) = first mask row per column
    ys = np.nonzero(m[200:700, x])[0]
    if len(ys): far.append((x, 200 + int(ys[0])))
for y in range(380, 760, 6):                      # right side = last mask column per row
    xs = np.nonzero(m[y, 600:1080])[0]
    if len(xs): right.append((600 + int(xs[-1]), y))
for x in range(0, 1080, 6):                       # bottom = last mask row per column
    ys = np.nonzero(m[600:1081, x])[0]
    if len(ys): bot.append((x, 600 + int(ys[-1])))
json.dump({'far': far, 'right': right, 'bot': bot}, open(os.path.join(W, 'edges.json'), 'w'))

near = [tuple(p) for p in json.load(open(os.path.join(HERE, 'tracings', 'near-rim.json')))['points']]
ridge = [tuple(p) for p in json.load(open(os.path.join(HERE, 'tracings', 'near-ridge.json')))['points']]
far_f = [p for p in far if 0 < p[0] < 1030]
# ellipse through the outline and the box rim (lowered 10 px)
pts = np.array(far_f + [p for p in right if 500 <= p[1] <= 715] + [(x, y + 10) for x, y in near if 150 <= x <= 980], float)
c10 = fit_ellipse(pts[:, 0], pts[:, 1])
json.dump({'conic': c10.tolist()}, open(os.path.join(W, 'conic-m10.json'), 'w'))
# ellipse of the top of the crust ring
pts = np.array(far_f + [(x - 33, y) for x, y in right if 500 <= y <= 715] + ridge, float)
c = fit_ellipse(pts[:, 0], pts[:, 1])
ctr, axes, v = ellipse_params(c); s = sample(c)
res = [np.min(np.hypot(s[:, 0] - p[0], s[:, 1] - p[1])) for p in pts]
print('crust-top ellipse: centre', ctr.round(1), 'axes', axes.round(1), 'mean residual %.1f px' % np.mean(res))
json.dump({'conic': c.tolist()}, open(os.path.join(W, 'conic-ridge.json'), 'w'))

# usable photo pixels
Hh, Ww = m.shape
nr = np.array(near, float)
rim_y = np.interp(np.arange(Ww), nr[:, 0], nr[:, 1])
yy, xx = np.mgrid[0:Hh, 0:Ww]
A_, B_, C_, D_, E_, F_ = c10
val = A_ * xx ** 2 + B_ * xx * yy + C_ * yy ** 2 + D_ * xx + E_ * yy + F_
inside = np.sign(val) != np.sign(val[0, 0])
core = ndi.binary_erosion(inside, iterations=22, border_value=1)
valid_img = (ndi.binary_dilation(m, iterations=3) | core) & (yy < rim_y[None, :] - 10) & (xx > 1) & (xx < Ww - 2) & (yy > 1)
np.save(os.path.join(W, 'valid_img.npy'), valid_img)
print('usable photo pixels:', int(valid_img.sum()))
