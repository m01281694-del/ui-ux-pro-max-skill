import numpy as np, json, hashlib, os, shutil
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))   # projects/azzo-pizzeria
from PIL import Image
from scipy import ndimage as ndi
fr = json.load(open('out/frame.json'))
x0, y0, S, Rm, cx, cy = fr['x0'], fr['y0'], fr['S'], fr['Rm'], fr['cx'], fr['cy']
mask = np.asarray(Image.open('work/mask.png')) > 127
sd = json.load(open('work/seams4.json'))
J = np.array(sd['J'])
uv = lambda p: ((p[0] - x0) / S, (p[1] - y0) / S)
# rim distance from J, every 0.5 deg (image orientation: x right, y down)
NA = 720
rim = np.zeros(NA)
for i in range(NA):
    a = np.radians(i * .5)
    rs = np.arange(1200, 2000, .25)
    x = J[0] + np.cos(a) * rs; y = J[1] + np.sin(a) * rs
    v = ndi.map_coordinates(mask.astype(np.float32), [y, x], order=1) > .5
    k = np.nonzero(v)[0]
    rim[i] = rs[k.max()]
def rimAt(phi):  # phi in rad
    i = (np.degrees(phi) % 360) * 2
    return np.interp(i, np.arange(NA + 1), np.r_[rim, rim[0]])
def seam_phi(seam):
    P, K = np.array(seam['P']), np.array(seam['K'])
    pts = np.concatenate([J + (K - J) * t[:, None] for t in [np.linspace(0, 1, 400)]] + [K + (P - K) * t[:, None] for t in [np.linspace(0, 1, 2000)]])
    d = pts - J; rho = np.hypot(d[:, 0], d[:, 1]); phi = np.unwrap(np.arctan2(d[:, 1], d[:, 0]))
    s = rho / rimAt(phi)
    ok = rho > 1e-6
    s, phi = s[ok], phi[ok]
    order = np.argsort(s); s, phi = s[order], phi[order]
    grid = np.linspace(0, 1, 49)
    ph = np.interp(grid, s, phi)
    return ph
A = seam_phi(sd['seams'][5])   # 'bas'  (~109 deg)
B = seam_phi(sd['seams'][4])   # 'bas-droite' (~61 deg)
print('phiA deg', np.degrees(A[[0, 24, 48]]), 'phiB deg', np.degrees(B[[0, 24, 48]]))
# crust start along each seam (xc = 1): crust width from outline + measured band
out = {
  'J': [round(v, 6) for v in uv(J)],
  'k': S / Rm,                       # uv units -> world units (pizza radius ~ 1)
  'rim': [round(r / S, 6) for r in rim],   # distance J->rim in uv units, every 0.5 deg
  'A': [round(float(p), 5) for p in A],    # seam angles (rad, image orientation) at s = i/48
  'B': [round(float(p), 5) for p in B],
  'HMAX': fr['HMAX'],
}
# textures: copy with content hash in the file name
dst = os.path.join(ROOT, 'assets', 'img', 'pizza3d')
os.makedirs(dst, exist_ok=True)
for f in os.listdir(dst): os.remove(os.path.join(dst, f))
files = {}
for name in ('top-2048.avif', 'top-2048.webp', 'top-1024.avif', 'top-1024.webp', 'hgt.png', 'rough.png'):
    b = open('out/' + name, 'rb').read(); h = hashlib.sha1(b).hexdigest()[:8]
    stem, ext = name.rsplit('.', 1); fn = f'{stem}.{h}.{ext}'
    open(os.path.join(dst, fn), 'wb').write(b); files[name] = fn
out['files'] = files
js = '/* Données générées par _build/pizza3d/textures (photo vue de dessus -> relief, coupes). */\nexport default ' + json.dumps(out, separators=(',', ':')) + ';\n'
open(os.path.join(ROOT, '_build', 'pizza3d', 'pizza-data.js'), 'w').write(js)
print(files, len(js))
