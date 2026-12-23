"""Step 2: straighten the oblique photo into a top view (2048 x 2048), with a height model of the pizza
(cheese plateau + raised crust) so that toppings and crust land where they really are, and mark which
texture pixels the photo really shows (not hidden by the crust itself, not outside the usable area).
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
W = os.path.join(HERE, 'work'); OUT = os.path.join(HERE, 'out')
os.makedirs(W, exist_ok=True); os.makedirs(OUT, exist_ok=True)
import numpy as np, json
from PIL import Image
from scipy import ndimage as ndi
from ortho import *
img = np.asarray(Image.open(os.path.join(HERE, 'source', 'vegetarienne-instagram.png')).convert('RGB')).astype(np.float32)
valid_img = np.load(os.path.join(W, 'valid_img.npy'))
cam = setup(os.path.join(W, 'conic-ridge.json'), 2700.)
zf = crust_profile(wc=.107, peak=.105, plateau=.05)
N = 2048
R = ortho(N, cam, zf, .105, img, valid_img, occl_steps=32, rc=.955)
ok = (R['valid'] > .5) & ~R['occ'] & (R['rho'] <= 1.03)
# local resolution: photo pixels per texture pixel (radial and angular), to know where the photo is weak
x, y = R['x'], R['y']
gxu, gyu = np.gradient(x, axis=1), np.gradient(y, axis=1)
gxv, gyv = np.gradient(x, axis=0), np.gradient(y, axis=0)
X, Y, rho = R['X'], R['Y'], R['rho']
cr, sr = X / np.maximum(rho, 1e-6), Y / np.maximum(rho, 1e-6)
rad = np.hypot(gxu * cr + gxv * sr, gyu * cr + gyv * sr)      # photo px per tex px along the radius
ang = np.hypot(-gxu * sr + gxv * cr, -gyu * sr + gyv * cr)    # ... along the circle
np.savez_compressed(os.path.join(W, 'stage1.npz'), rgb=R['rgb'].astype(np.float32), ok=ok, rad=rad.astype(np.float32), ang=ang.astype(np.float32), x=x.astype(np.float32), y=y.astype(np.float32))
print('photo pixels per texture pixel along the radius: centre %.2f, back %.2f, front %.2f, right %.2f' % (rad[1024, 1024], rad[300, 1024], rad[1750, 1024], rad[1024, 1750]))
