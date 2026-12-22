import numpy as np, json
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
V = np.load('work/valley.npy')
V = ndi.maximum_filter(V, size=3)          # tolerance +-1 px
o = json.load(open('work/outline.json'))
cx, cy = o['cx'], o['cy']; Rout = np.array(o['Rout']); Rm = Rout.mean()
def Rat(th):  # outline radius at angle (rad)
    i = (np.degrees(th) % 360) * 2
    return np.interp(i, np.arange(721), np.r_[Rout, Rout[0]])
def seg_score(x0, y0, x1, y1, n=1400, t0=0.0, t1=1.0):
    t = np.linspace(t0, t1, n)
    x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t
    return ndi.map_coordinates(V, [y, x], order=1).mean()
guess = [293, 232.4, 200.6, 6.6, 60.9, 108.9]
res = []
for g in guess:
    best = (-1,)
    # outer point on the rim (slightly inside), inner point free near the centre
    for dth in np.arange(-5, 5.01, .25):
        th = np.radians(g + dth); ro = Rat(th) * .985
        xo, yo = cx + np.cos(th) * ro, cy + np.sin(th) * ro
        for dx in np.arange(-.14, .1401, .02):
            for dy in np.arange(-.14, .1401, .02):
                xi, yi = cx + dx * Rm, cy + dy * Rm
                s = seg_score(xi, yi, xo, yo, n=700)
                if s > best[0]: best = (s, g + dth, dx, dy)
    s, gth, dx, dy = best
    for dth in np.arange(-.3, .301, .03):
        th = np.radians(gth + dth); ro = Rat(th) * .985
        xo, yo = cx + np.cos(th) * ro, cy + np.sin(th) * ro
        for ddx in np.arange(-.02, .0201, .004):
            for ddy in np.arange(-.02, .0201, .004):
                xi, yi = cx + (dx + ddx) * Rm, cy + (dy + ddy) * Rm
                s2 = seg_score(xi, yi, xo, yo)
                if s2 > best[0]: best = (s2, gth + dth, dx + ddx, dy + ddy)
    res.append(best)
    print('guess %.1f -> score %.4f thetaOut %.2f inner (%.3f, %.3f)R' % (g, *best))
json.dump({'cx': cx, 'cy': cy, 'Rm': Rm, 'seams': [{'score': float(s), 'thOut': float(t), 'dx': float(a), 'dy': float(b)} for s, t, a, b in res]}, open('work/seams2.json', 'w'))
im = Image.open('source/photo-full.jpg').convert('RGB')
pv = im.resize((1024, 1024), Image.LANCZOS); dr = ImageDraw.Draw(pv); k = 1024 / im.width
for s, t, a, b in res:
    th = np.radians(t); ro = Rat(th) * .985
    dr.line([((cx + a * Rm) * k, (cy + b * Rm) * k), ((cx + np.cos(th) * ro) * k, (cy + np.sin(th) * ro) * k)], fill=(0, 255, 255), width=1)
pv.save('work/overlay2.jpg', quality=92)
c = im.crop((1290, 1290, 2290, 2290)); dr = ImageDraw.Draw(c)
for s, t, a, b in res:
    th = np.radians(t); ro = Rat(th) * .985
    dr.line([(cx + a * Rm - 1290, cy + b * Rm - 1290), (cx + np.cos(th) * ro - 1290, cy + np.sin(th) * ro - 1290)], fill=(0, 255, 255), width=2)
c.save('work/overlay2-center.jpg', quality=90)
