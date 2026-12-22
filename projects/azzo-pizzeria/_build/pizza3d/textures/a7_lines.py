import numpy as np, json
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
V = ndi.maximum_filter(np.load('work/valley.npy'), size=3)
o = json.load(open('work/outline.json'))
cx, cy = o['cx'], o['cy']; Rout = np.array(o['Rout']); Rm = Rout.mean()
J = np.array(json.load(open('work/seams3.json'))['J'])
def Rat(th):
    i = (np.degrees(th) % 360) * 2
    return np.interp(i, np.arange(721), np.r_[Rout, Rout[0]])
def sc(P, Q, n=900):
    t = np.linspace(0, 1, n)
    return ndi.map_coordinates(V, [P[1] + (Q[1] - P[1]) * t, P[0] + (Q[0] - P[0]) * t], order=1).mean()
S2 = json.load(open('work/seams2.json'))['seams']
out = []
for s in S2:
    best = (-1,)
    for dth in np.arange(-1.2, 1.201, .05):
        tho = np.radians(s['thOut'] + dth); P = np.array([cx + np.cos(tho) * Rat(tho) * .985, cy + np.sin(tho) * Rat(tho) * .985])
        base = np.degrees(np.arctan2(cy + s['dy'] * Rm - J[1], cx + s['dx'] * Rm - J[0]))
        for thi in np.arange(0, 360, .25):
            ti = np.radians(thi); Q = J + np.array([np.cos(ti), np.sin(ti)]) * .28 * Rm
            # inner point must lie roughly in the seam direction
            if np.dot(Q - J, P - J) < .8 * np.linalg.norm(Q - J) * np.linalg.norm(P - J): continue
            v = sc(P, Q)
            if v > best[0]: best = (v, P, Q)
    v, P, Q = best
    d = (P - Q) / np.linalg.norm(P - Q)
    # knee: continue the straight cut inward until 0.1R from J, then go to J
    t = np.dot(J - Q, -d)   # along -d from Q
    K = Q - d * max(0, t - .1 * Rm)
    if np.linalg.norm(K - J) > .16 * Rm: K = J + (K - J) / np.linalg.norm(K - J) * .16 * Rm
    Pout = np.array([cx, cy]) + (P - [cx, cy]) / .985 * 1.012   # extend past the rim
    out.append({'P': Pout.tolist(), 'Q': Q.tolist(), 'K': K.tolist(), 'score': float(v)})
    print('seam thOut %.2f score %.4f  K-J %.0f px' % (np.degrees(np.arctan2(P[1] - cy, P[0] - cx)) % 360, v, np.linalg.norm(K - J)))
json.dump({'cx': cx, 'cy': cy, 'J': J.tolist(), 'seams': out}, open('work/seams4.json', 'w'))
im = Image.open('source/photo-full.jpg').convert('RGB')
def poly(sd): return [tuple(sd['P']), tuple(sd['K']), tuple(J)]
def crop(x0, y0, size, name):
    c = im.crop((x0, y0, x0 + size, y0 + size)); dr = ImageDraw.Draw(c)
    for sd in out: dr.line([(x - x0, y - y0) for x, y in poly(sd)], fill=(0, 255, 255), width=1)
    c.save(name, quality=92)
crop(1290, 1290, 1000, 'work/l-center.jpg')
pv = im.resize((1024, 1024), Image.LANCZOS); dr = ImageDraw.Draw(pv); k = 1024 / im.width
for sd in out: dr.line([(x * k, y * k) for x, y in poly(sd)], fill=(0, 255, 255), width=1)
pv.save('work/l-full.jpg', quality=92)
