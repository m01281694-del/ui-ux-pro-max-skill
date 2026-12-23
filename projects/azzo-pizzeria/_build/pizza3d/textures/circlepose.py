"""Pose of a circle from its image (an ellipse): the two possible plane normals."""
import numpy as np
def conic_mat(c):
    A, B, C, D, E, F = c
    return np.array([[A, B / 2, D / 2], [B / 2, C, E / 2], [D / 2, E / 2, F]], float)
def circle_normals(Cimg, K):
    Q = K.T @ Cimg @ K
    w, U = np.linalg.eigh(Q)
    if (w > 0).sum() == 1: Q = -Q; w, U = np.linalg.eigh(Q)
    order = np.argsort(-w)                 # l1 >= l2 > 0 > l3
    w, U = w[order], U[:, order]
    l1, l2, l3 = w
    a = np.sqrt((l1 - l2) / (l1 - l3)); b = np.sqrt((l2 - l3) / (l1 - l3))
    out = []
    for s in (1, -1):
        n = a * U[:, 0] * s + b * U[:, 2]
        n /= np.linalg.norm(n)
        out.append(n)
    return out
