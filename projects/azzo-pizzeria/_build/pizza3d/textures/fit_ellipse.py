"""Ellipse fitting (Fitzgibbon direct least squares) and helpers."""
import numpy as np
def fit_ellipse(x, y):
    # Fitzgibbon direct least squares ellipse fit -> conic coefficients a..f (ax2+bxy+cy2+dx+ey+f=0)
    x = np.asarray(x, float); y = np.asarray(y, float)
    mx, my, s = x.mean(), y.mean(), max(x.std(), y.std())
    xn, yn = (x - mx) / s, (y - my) / s
    D1 = np.vstack([xn * xn, xn * yn, yn * yn]).T; D2 = np.vstack([xn, yn, np.ones_like(xn)]).T
    S1, S2, S3 = D1.T @ D1, D1.T @ D2, D2.T @ D2
    T = -np.linalg.solve(S3, S2.T); M = S1 + S2 @ T
    C1 = np.array([[0, 0, 2], [0, -1, 0], [2, 0, 0]], float)
    M = np.linalg.solve(C1, M)
    w, v = np.linalg.eig(M); v = np.real(v)
    cond = 4 * v[0] * v[2] - v[1] ** 2
    a1 = v[:, np.nonzero(cond > 0)[0][0]]
    a = np.concatenate([a1, T @ a1])
    # back to pixel coordinates
    A, B, Cc, D, E, F = a
    # substitute xn=(x-mx)/s
    A2, B2, C2 = A / s**2, B / s**2, Cc / s**2
    D2_ = -2 * A * mx / s**2 - B * my / s**2 + D / s
    E2_ = -2 * Cc * my / s**2 - B * mx / s**2 + E / s
    F2_ = A * mx**2 / s**2 + B * mx * my / s**2 + Cc * my**2 / s**2 - D * mx / s - E * my / s + F
    return np.array([A2, B2, C2, D2_, E2_, F2_])
def conic_matrix(c):
    A, B, C, D, E, F = c
    return np.array([[A, B / 2, D / 2], [B / 2, C, E / 2], [D / 2, E / 2, F]])
def ellipse_params(c):
    M = conic_matrix(c)
    A33 = M[:2, :2]; ctr = np.linalg.solve(A33, -M[:2, 2])
    Fc = M[2, 2] + M[2, :2] @ ctr
    w, v = np.linalg.eigh(A33)
    axes = np.sqrt(-Fc / w)
    return ctr, axes, v
def sample(c, n=720):
    ctr, axes, v = ellipse_params(c)
    t = np.linspace(0, 2 * np.pi, n)
    pts = ctr[None] + (np.cos(t)[:, None] * axes[0]) * v[:, 0][None] + (np.sin(t)[:, None] * axes[1]) * v[:, 1][None]
    return pts
