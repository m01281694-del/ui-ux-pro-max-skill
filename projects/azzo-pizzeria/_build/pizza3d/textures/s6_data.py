"""Step 6: pizza-data.js for the 3D scene, and the textures copied with a content hash in their name
(assets/img/pizza3d/, served as immutable).
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
W = os.path.join(HERE, 'work'); OUT = os.path.join(HERE, 'out')
os.makedirs(W, exist_ok=True); os.makedirs(OUT, exist_ok=True)
import numpy as np, json, hashlib, os
from scipy import ndimage as ndi
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))   # projects/azzo-pizzeria
KT = 2.0833
fr = json.load(open(f'{OUT}/frame.json'))
q = np.load(os.path.join(W, 'q.npy'))
rim = (q / KT).round(6)                            # centre -> rim distance in uv, every 0.5 deg
# the slice we lift: straight cuts from the centre, between 40 and 85 deg (front right: its toppings come
# straight from the photo, its crust is the right crust turned 96 deg, see s3_complete.py)
PHI_B, PHI_A = np.radians(40.), np.radians(85.)
out = {
    'J': [.5, .5], 'k': KT, 'rim': [float(r) for r in rim],
    'A': [round(float(PHI_A), 5)] * 49, 'B': [round(float(PHI_B), 5)] * 49,
    'HMAX': fr['HMAX'], 'HB': fr['HB'],
}
dst = os.path.join(ROOT, 'assets', 'img', 'pizza3d')
os.makedirs(dst, exist_ok=True)
for f in os.listdir(dst): os.remove(os.path.join(dst, f))
files = {}
for name in ('top-2048.avif', 'top-2048.webp', 'top-1024.avif', 'top-1024.webp', 'hgt.png', 'rough.png', 'bump-1024.webp', 'bump-512.webp'):
    b = open(f'{OUT}/{name}', 'rb').read(); h = hashlib.sha1(b).hexdigest()[:8]
    stem, ext = name.rsplit('.', 1); fn = f'{stem}.{h}.{ext}'
    open(os.path.join(dst, fn), 'wb').write(b); files[name] = fn
out['files'] = files
js = ('/* Données générées par _build/pizza3d/textures (vraie photo AZZO redressée vue de dessus -> relief, part). */\n'
      'export default ' + json.dumps(out, separators=(',', ':')) + ';\n')
open(os.path.join(ROOT, '_build', 'pizza3d', 'pizza-data.js'), 'w').write(js)
print(files, len(js))
