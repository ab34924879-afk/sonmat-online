"""Campfire flame loop: python3 build_campfire_flame.py out.png
24 frames of rising, bending, splitting tongues. A heat field made of a few swaying tongues is bent and torn by noise that
scrolls upward a whole number of periods per loop (so frame 24 flows into frame 1), then cut into crisp painted colour layers."""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
F, GW, GH, S, SS = 24, 44, 68, 4, 2                        # frames, frame size in game px, stored scale, supersampling
FOOT = 6                                                   # game px below the flame's foot
W, H = GW * S * SS, GH * S * SS
x = (np.arange(W) + .5) / (S * SS) - GW / 2; y = GH - FOOT - (np.arange(H) + .5) / (S * SS)
X, Y = np.meshgrid(x, y)
def lattice(seed, nx, ny): return np.random.default_rng(seed).uniform(-1, 1, (ny, nx))
def smooth(L, u, v): return nd.map_coordinates(L, [v % L.shape[0], u % L.shape[1]], order=3, mode='grid-wrap')
A, B, D = lattice(4, 16, 5), lattice(8, 16, 7), lattice(15, 24, 12)
TONG = [(.5, 6.4, 48, 0.0), (-7.0, 4.9, 33, 2.1), (7.4, 5.0, 37, 4.0), (-2.8, 5.0, 40, 5.2), (12.0, 3.2, 23, 1.2), (-12.0, 3.2, 21, 3.3)]
def frame(k):
    t = k / F; T = 2 * np.pi * t; up = np.clip(Y / 46, 0, 1.3)
    a = smooth(A, X / 19 + 3, Y / 17 - t * 5); b = smooth(B, X / 10 + 7, Y / 11 - t * 7 * 1); c = smooth(D, X / 4.6, Y / 6.2 - t * 12)
    xx = X + (8.2 * a * up ** .9 + 4.2 * b * up ** .7)
    h = np.full(X.shape, -9.)
    for bx, w, ht, ph in TONG:
        hh = ht * (1 + .13 * np.sin(T * 2 + ph) + .08 * np.sin(T * 3 + ph * 2.3)); v = np.clip(Y / hh, -.3, 1.6)
        lean = bx * (1 + .10 * np.clip(v, 0, 1)) + 2.2 * np.sin(T + ph - v * 3.4) * np.clip(v, 0, 1)
        prof = w * np.where(v < .16, .86 + .14 * np.sin(np.clip((v + .16) / .32, 0, 1) * np.pi / 2), np.clip(1 - ((np.clip(v, .16, 1.6) - .16) / .84) ** 1.25, -1, 1))
        q = (prof - np.abs(xx - lean)) / 6.4; h = np.logaddexp(h * 13, q * 13) / 13
    h = h + (.34 * b + .16 * c) * np.clip(up * 1.7, 0, 1) - .10 * up
    foot = np.sqrt(np.clip(1 - (X / 15.5) ** 2, 0, 1)) * 4.2                 # rounded foot sitting among the logs
    h = np.minimum(h, (Y + foot) / 5.0)
    st = .10 * np.sin((xx * .95 + 2.0 * b) * 1.25) + .05 * c                   # brushed streaks along the flow
    g = h + st * np.clip(h * 3, 0, 1)
    img = np.zeros((H, W, 4)); cool = .34 * up
    for lo, col in ((.0, (168, 34, 14)), (.09, (226, 74, 18)), (.27, (250, 134, 26)), (.50, (255, 188, 52)), (.76, (255, 232, 134)), (1.02, (255, 250, 214))):
        th = lo + (cool * (lo / 1.02) if lo else 0); m = np.clip((( h if lo < .1 else g) - th) / .035 + .5, 0, 1)[..., None]
        img[..., :3] = img[..., :3] * (1 - m) + np.array(col) * m if lo else np.broadcast_to(np.array(col, float), (H, W, 3)); 
        if not lo: img[..., 3] = m[..., 0]
    lab, n = nd.label(img[..., 3] > .3)
    if n:                                                                    # specks smaller than a spark are dropped
        z = nd.sum(np.ones_like(lab), lab, range(1, n + 1)); img[..., 3][np.isin(lab, np.nonzero(z < 5 * (S * SS) ** 2)[0] + 1)] = 0
    img[..., :3] *= img[..., 3:]; q = img.reshape(H // SS, SS, W // SS, SS, 4).mean((1, 3)); q[..., :3] /= np.maximum(q[..., 3:], 1e-3); q[..., 3] *= 255
    return Image.fromarray(q.clip(0, 255).round().astype(np.uint8), 'RGBA')
o = Image.new('RGBA', (GW * S * 8, GH * S * 3))
for k in range(F): o.paste(frame(k), (k % 8 * GW * S, k // 8 * GH * S))
o.save(sys.argv[1])
