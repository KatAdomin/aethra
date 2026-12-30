#!/usr/bin/env python3
"""Folhas finas dos personagens cuja arte original veio em outro formato: reamostra o original nas coordenadas da folha de trabalho.

Grava reference/fine/characterNN.png (RGBA): alfa 255 = figura, 128 = figura tapada por algo que não é dela na pose do jogo (mãos juntas, bengala), 0 = fundo."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage
R = Path(__file__).parent / 'reference'
# flip: vistas espelhadas em relação ao original; old: vistas cuja silhueta vem da folha de trabalho (sem a bengala)
SPEC = {13: dict(flip=(1,), old=(), fix=False, hole=lambda a, y, v: skin(a) & (y > 370) & (y < 560) if v == 0 else None, drop=lambda a, y, v: skin(a) & (y > 400) & (y < 560) if v % 2 else None),
        14: dict(flip=(), old=(0, 1, 3), fix=True, hole=lambda a, y, v: (skin(a) | wood(a)) & (y > 350) & (y < 860) if v != 2 else None),
        15: dict(flip=(), old=(), fix=False, hole=lambda a, y, v: None)}
def skin(a): return (a[..., 0] > 120) & (a[..., 0] - a[..., 2] > 22) & (a[..., 1] > .62 * a[..., 0])
def wood(a): return (a[..., 0] >= a[..., 2] + 8) & (a[..., 1] > a[..., 2] + 2) & (a[..., 0] < 150)
def columns(mask, n=4):
    """Faixas horizontais das vistas: componentes grandes, da esquerda para a direita."""
    l, k = ndimage.label(ndimage.binary_dilation(mask, iterations=2)); z = ndimage.sum(mask, l, range(1, k + 1)); big = np.argsort(-z)[:n] + 1; box = [(np.where((l == i).any(0))[0][[0, -1]], i) for i in big]; return [(l == i) & mask for (b, i) in sorted(box, key=lambda t: t[0][0])]
def make(i):
    S = SPEC[i]; o = np.asarray(Image.open(R / f'original/character{i:02d}.png').convert('RGB')).astype(float); w = np.asarray(Image.open(R / f'character{i:02d}.png').convert('RGB')); wm = ndimage.binary_opening(w.max(2) > 13, iterations=1)
    l, _ = ndimage.label(o.min(2) > 243); edge = np.unique(np.r_[l[0], l[-1], l[:, 0], l[:, -1]]); om = ~np.isin(l, edge[edge > 0]); l, k = ndimage.label(o.min(2) > 250); z = ndimage.sum(o.min(2) > 250, l, range(1, k + 1)); om &= ~np.isin(l, 1 + np.where(z > 25)[0]); om = ndimage.binary_opening(om, iterations=1); inner = ndimage.binary_erosion(om, iterations=2); d, ix = ndimage.distance_transform_edt(~inner, return_indices=True); oc = o[ix[0], ix[1]]
    OC, WC = columns(om), columns(wm); H, W = wm.shape; out = np.zeros((H, W, 4), np.uint8); box = lambda m: (*np.where(m.any(0))[0][[0, -1]], *np.where(m.any(1))[0][[0, -1]]); bo, bw = box(OC[2]), box(WC[2]); s0 = (bo[3] - bo[2]) / (bw[3] - bw[2]); Y, X = np.mgrid[0:H, 0:W]
    for v in range(4):
        f = -1 if v in S['flip'] else 1; a, b = box(OC[v]), box(WC[v]); cx, cy = (b[0] + b[1]) / 2, (b[2] + b[3]) / 2; y, x = np.mgrid[b[2]:b[3] + 1:3, max(b[0] - 8, 0):min(b[1] + 9, W):3]; ref = WC[v][y, x]
        look = lambda p: OC[v][np.clip(p[1] + (y - cy) * p[2], 0, o.shape[0] - 1).astype(int), np.clip(p[0] + f * (x - cx) * p[3], 0, o.shape[1] - 1).astype(int)]; fixed = S['fix'] and v != 2; err = lambda p: ((look(p) ^ ref) if not fixed else (ref & ~look(p))).sum() + (0 if not fixed else .15 * (look(p) & ~ref).sum()); p = ((a[0] + a[1]) / 2, (a[2] + a[3]) / 2, s0, s0); st = [40, 16, .02, .02]
        for _ in range(7):
            for _ in range(8):
                q = min((tuple(p[k] + (e * st[k] if k == j else 0) for k in range(4)) for j in range(2 if fixed else 4) for e in (-1, 0, 1)), key=err)
                if q == p: break
                p = q
            st = [t / 2 for t in st]
        x0, x1 = max(b[0] - 25, 0), min(b[1] + 26, W); yy, xx = Y[:, x0:x1], X[:, x0:x1]; co = [p[1] + (yy - cy) * p[2], p[0] + f * (xx - cx) * p[3]]; m = ndimage.map_coordinates(OC[v].astype(float), co, order=1) > .5; c = np.stack([ndimage.map_coordinates(oc[..., k], co, order=1) for k in range(3)], -1)
        if v in S['old']: g = ndimage.gaussian_filter(ndimage.binary_opening(WC[v], iterations=5)[:, x0:x1].astype(float), 1.6) > .5; hid = g & ~m; m = g
        else: hid = np.zeros_like(m)
        dr = S['drop'](c, yy, v) if 'drop' in S else None
        if dr is not None: m &= ~ndimage.binary_dilation(ndimage.binary_opening(dr), iterations=5); m = ndimage.binary_opening(m, iterations=2)
        h = S['hole'](c, yy, v); hid |= ndimage.binary_dilation(ndimage.binary_opening(h), iterations=5) & m if h is not None else False
        t = out[:, x0:x1]; k = m & (t[..., 3] == 0); t[k] = np.c_[np.clip(c[k], 14, 255), np.where(hid[k], 128, 255)]; print(i, v, 'erro', round(err(p) / ref.sum(), 3), tuple(round(float(q), 3) for q in p))
    (R / 'fine').mkdir(exist_ok=True); Image.fromarray(out).save(R / f'fine/character{i:02d}.png', optimize=True)
def clean(i, cut=2):
    """Folha de trabalho com serrilhado claro na borda: recua a borda e repete a cor de dentro."""
    a = np.asarray(Image.open(R / f'character{i:02d}.png').convert('RGB')); m = ndimage.binary_opening(ndimage.binary_fill_holes(a.max(2) > 13), iterations=2); s = ndimage.gaussian_filter(m.astype(float), 1.5) > .5; inn = ndimage.binary_erosion(s, iterations=cut + 1); k = ndimage.binary_erosion(s, iterations=cut - 1); ix = ndimage.distance_transform_edt(~inn, return_indices=True)[1]; out = np.zeros((*m.shape, 4), np.uint8); out[k] = np.c_[a[ix[0], ix[1]][k], np.full(k.sum(), 255)]
    (R / 'fine').mkdir(exist_ok=True); Image.fromarray(out).save(R / f'fine/character{i:02d}.png', optimize=True)
if __name__ == '__main__':
    for i in map(int, sys.argv[1:] or [*SPEC, 41]): clean(i) if i == 41 else make(i)
