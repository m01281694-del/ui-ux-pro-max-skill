"""Orthorectify the oblique photo onto a top-down map, using a simple height model of the pizza
(cheese plateau + puffy crust) so that toppings and crust land where they really are."""
import numpy as np, json
from PIL import Image
from scipy import ndimage as ndi
from scipy.interpolate import PchipInterpolator
from circlepose import conic_mat, circle_normals
from fit_ellipse import sample

KT = 2.0833                      # uv -> world (pizza radius ~ 1), same as pizza-data k
def crust_profile(wc=.13, peak=.13, plateau=.055, edge=.03):
    # height (pizza radii) against x = distance from the outer edge / crust width
    kx = np.array([0, .05, .12, .25, .42, .6, .8, 1, 1.25, 1.6])
    kz = np.array([.012, .045, .075, .096, peak, peak - .006, plateau + .032, plateau + .014, plateau + .004, plateau])
    f = PchipInterpolator(kx, kz)
    def z(rho):
        x = (1 - rho) / wc
        return np.where(x >= 1.6, plateau, np.where(x <= 0, .01, f(np.clip(x, 0, 1.6))))
    return z

def setup(conic, F=2700.):
    c = np.array(json.load(open(conic))['conic']); C = conic_mat(c)
    K = np.array([[F, 0, 540.], [0, F, 540.], [0, 0, 1.]]); Ki = np.linalg.inv(K)
    ns = [v if v[1] < 0 else -v for v in circle_normals(C, K)]
    n = max(ns, key=lambda v: -v[2])
    l = Ki.T @ n; ci = np.linalg.solve(C, l); ci = ci[:2] / ci[2]
    C3 = Ki @ np.array([ci[0], ci[1], 1.]); C3 /= C3[2]
    b1 = np.array([1., 0, 0]) - n[0] * n; b1 /= np.linalg.norm(b1)
    b2 = np.cross(n, b1); b2 *= np.sign(b2[1]); b2 /= np.linalg.norm(b2)
    s = sample(c, 720); rays = (Ki @ np.c_[s, np.ones(len(s))].T).T
    t = (n @ C3) / (rays @ n); Pp = rays * t[:, None]
    r = np.median(np.linalg.norm(Pp - C3, axis=1))
    return dict(K=K, n=n, C3=C3, b1=b1, b2=b2, r=r, ci=ci)

def world(cam, X, Y, Z, hc, rc=1.):
    """texture coords (X, Y in pizza radii; Z height in radii) -> camera-space 3D points.
    The fitted ellipse is the image of a horizontal circle of radius rc (pizza radii) at height hc."""
    s = cam['r'] / rc
    return (cam['C3'][None] + s * (X.ravel()[:, None] * cam['b1'][None] + Y.ravel()[:, None] * cam['b2'][None]
            + (Z.ravel() - hc)[:, None] * cam['n'][None]))

def project(cam, P):
    p = (cam['K'] @ P.T); return p[0] / p[2], p[1] / p[2]

def ortho(N, cam, zf, hc, img, valid_img, occl_steps=28, rc=1.):
    u = (np.arange(N) + .5) / N
    X, Y = np.meshgrid((u - .5) * KT, (u - .5) * KT)
    rho = np.hypot(X, Y); Z = zf(rho)
    P = world(cam, X, Y, Z, hc, rc)
    x, y = project(cam, P)
    out = np.zeros((N * N, 3), np.float32)
    for ch in range(3): out[:, ch] = ndi.map_coordinates(img[..., ch], [y, x], order=3, mode='nearest')
    v = ndi.map_coordinates(valid_img.astype(np.float32), [y, x], order=1, mode='constant', cval=0)
    # self-occlusion: march from the surface point toward the camera, through the height model
    occ = np.zeros(N * N, bool)
    Xf, Yf, Zf = X.ravel(), Y.ravel(), Z.ravel()
    # camera position in texture coords
    O = -cam['C3']; s = cam['r'] / rc; cx = O @ cam['b1'] / s; cy = O @ cam['b2'] / s; cz = O @ cam['n'] / s + hc
    for k in range(1, occl_steps + 1):
        t = (k / occl_steps) ** 1.6 * .12          # fraction of the way to the camera (covers ~0.4 radius)
        qx = Xf + t * (cx - Xf); qy = Yf + t * (cy - Yf); qz = Zf + t * (cz - Zf)
        occ |= qz < zf(np.hypot(qx, qy)) - .004
    res = dict(rgb=out.reshape(N, N, 3), valid=(v.reshape(N, N)), occ=occ.reshape(N, N), x=x.reshape(N, N), y=y.reshape(N, N),
               rho=rho, X=X, Y=Y, camz=cz)
    return res
