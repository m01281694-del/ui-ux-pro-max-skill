import numpy as np
from PIL import Image
from scipy import ndimage as ndi
import json, sys
src = sys.argv[1]; out = sys.argv[2]
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32) / 255.0
H, W, _ = im.shape
L = im.max(axis=2)
mask = L > 0.10
mask = ndi.binary_opening(mask, iterations=2)
lab, n = ndi.label(mask)
sizes = ndi.sum(mask, lab, range(1, n + 1))
big = 1 + int(np.argmax(sizes))
mask = lab == big
mask = ndi.binary_fill_holes(mask)
ys, xs = np.nonzero(mask)
cx, cy = xs.mean(), ys.mean()
print('size', W, H, 'center', cx, cy, 'area px', mask.sum(), 'equiv R', np.sqrt(mask.sum() / np.pi))
# outline radius per angle
NA = 720
ang = np.arange(NA) * 2 * np.pi / NA
Rmax = min(W, H) / 2
rs = np.arange(0, Rmax, 0.5)
Rout = np.zeros(NA)
for i, a in enumerate(ang):
    x = cx + np.cos(a) * rs; y = cy + np.sin(a) * rs
    ok = (x >= 0) & (x < W - 1) & (y >= 0) & (y < H - 1)
    v = mask[np.clip(y.astype(int), 0, H - 1), np.clip(x.astype(int), 0, W - 1)] & ok
    idx = np.nonzero(v)[0]
    Rout[i] = rs[idx.max()] if len(idx) else 0
print('Rout min/mean/max', Rout.min(), Rout.mean(), Rout.max())
Image.fromarray((mask * 255).astype(np.uint8)).save(out + '/mask.png')
json.dump({'cx': float(cx), 'cy': float(cy), 'W': W, 'H': H, 'Rout': Rout.tolist()}, open(out + '/outline.json', 'w'))
