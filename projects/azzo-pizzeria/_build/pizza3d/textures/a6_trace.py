import numpy as np, json
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
V = np.load('work/valley.npy')
V = ndi.gaussian_filter(V, 1.0)
S2 = json.load(open('work/seams2.json'))
o = json.load(open('work/outline.json'))
cx, cy = o['cx'], o['cy']; Rout = np.array(o['Rout']); Rm = Rout.mean()
def Rat(th):
    i = (np.degrees(th) % 360) * 2
    return np.interp(i, np.arange(721), np.r_[Rout, Rout[0]])
# least squares intersection of the fitted lines -> junction
A = []; b = []
lines = []
for s in S2['seams']:
    th = np.radians(s['thOut']); ro = Rat(th) * .985
    xo, yo = cx + np.cos(th) * ro, cy + np.sin(th) * ro
    xi, yi = cx + s['dx'] * Rm, cy + s['dy'] * Rm
    d = np.array([xo - xi, yo - yi]); d /= np.linalg.norm(d); n = np.array([-d[1], d[0]])
    A.append(n); b.append(n @ np.array([xi, yi])); lines.append((xi, yi, xo, yo, th))
A = np.array(A); b = np.array(b)
J = np.linalg.lstsq(A, b, rcond=None)[0]
print('junction LS', J, 'offset from centre (px)', J - [cx, cy])
seams = []
for (xi, yi, xo, yo, th) in lines:
    P = np.array([cx + np.cos(th) * (Rat(th) + 12), cy + np.sin(th) * (Rat(th) + 12)])
    D = J - P; Lg = np.linalg.norm(D); d = D / Lg; n = np.array([-d[1], d[0]])
    ns = int(Lg / 2); smp = np.linspace(0, 1, ns)
    PO = np.arange(-50, 51)
    band = np.minimum(np.minimum(1, (1 - smp) / .12), 0.3 + smp / .1) * 50   # narrow at rim, wide inside, 0 at junction
    xs = P[0] + d[0] * Lg * smp[:, None] + n[0] * PO[None, :]
    ys = P[1] + d[1] * Lg * smp[:, None] + n[1] * PO[None, :]
    val = ndi.map_coordinates(V, [ys.ravel(), xs.ravel()], order=1).reshape(xs.shape)
    val[np.abs(PO)[None, :] > band[:, None]] = -1
    lam = .0015
    cost = val.copy(); back = np.zeros(val.shape, int)
    for i in range(1, ns):
        prev = cost[i - 1]
        best = np.full(len(PO), -1e9); arg = np.zeros(len(PO), int)
        for dp in range(-3, 4):
            sh = np.roll(prev, dp) - lam * dp * dp
            if dp > 0: sh[:dp] = -1e9
            if dp < 0: sh[dp:] = -1e9
            m = sh > best; best[m] = sh[m]; arg[m] = (np.arange(len(PO)) - dp)[m]
        cost[i] = best + val[i]; back[i] = arg
    j = int(np.argmax(cost[-1] - 1e3 * np.abs(PO)))   # end exactly at the junction
    path = np.zeros(ns, int); path[-1] = j
    for i in range(ns - 1, 0, -1):
        j = back[i, j]; path[i - 1] = j
    off = ndi.uniform_filter1d(PO[path].astype(float), 9)
    pts = np.stack([P[0] + d[0] * Lg * smp + n[0] * off, P[1] + d[1] * Lg * smp + n[1] * off], 1)
    seams.append(pts[::4].tolist() + [J.tolist()])
    print('seam th %.1f max |offset| %.1f px  mean V on path %.4f' % (np.degrees(th), np.abs(off).max(), val[np.arange(ns), path].mean()))
json.dump({'cx': cx, 'cy': cy, 'J': J.tolist(), 'seams': seams}, open('work/seams3.json', 'w'))
im = Image.open('source/photo-full.jpg').convert('RGB')
def draw_crop(x0, y0, size, name):
    c = im.crop((x0, y0, x0 + size, y0 + size)); dr = ImageDraw.Draw(c)
    for sm in seams:
        dr.line([(x - x0, y - y0) for x, y in sm], fill=(0, 255, 255), width=1)
    c.save(name, quality=92)
draw_crop(1290, 1290, 1000, 'work/tr-center.jpg')
pv = im.resize((1024, 1024), Image.LANCZOS); dr = ImageDraw.Draw(pv); k = 1024 / im.width
for sm in seams: dr.line([(x * k, y * k) for x, y in sm], fill=(0, 255, 255), width=1)
pv.save('work/tr-full.jpg', quality=92)
