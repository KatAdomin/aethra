#!/usr/bin/env python3
"""Folhas finas dos personagens cuja arte original veio em outro formato: reamostra o original nas coordenadas da folha de trabalho.

Grava reference/fine/characterNN.png (RGBA): alfa 255 = figura, 128 = figura tapada por algo que não é dela na pose do jogo (mãos juntas, bengala), 0 = fundo."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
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
KEEP = {17: (0,), 19: (0,), 23: (0,), 24: (0,), 25: (0,), 31: ()}      # vistas em que a pose do original não serve (perna de lado, braço levantado, bastão): fica a folha de trabalho, limpa
TOP = {19: (1024, 143, 1024, 143), 31: (213, 242, 208, 242)}                               # só até essa linha a vista vem do original; daí para baixo, da folha de trabalho
ERASE = {31: [[(300, 149), (320, 134), (425, 55), (430, 40), (460, 40), (460, 65), (330, 155), (300, 165), (296, 159)], [(0, 195), (188, 195), (198, 224), (0, 320)], [(692, 158), (712, 128), (775, 48), (780, 20), (870, 20), (870, 85), (700, 182), (694, 172)], [(1180, 25), (1301, 42), (1320, 72), (1340, 107), (1372, 159), (1355, 163), (1180, 65)], [(780, 65), (860, 82), (962, 163), (948, 169), (780, 100)]]}      # o bastão é uma arma à parte
def figure(o):
    """Máscara da figura num original de fundo branco ou preto; o traço escuro de dentro conta como figura."""
    if o[0].min() > 240: l, _ = ndimage.label(o.min(2) > 243); e = np.unique(np.r_[l[0], l[-1], l[:, 0], l[:, -1]]); m = ~np.isin(l, e[e > 0])
    if o[0].min() > 240: q = ndimage.gaussian_filter(o.min(2), 1.5) > 250; l, k = ndimage.label(q); z = ndimage.sum(q, l, range(1, k + 1)); m &= ~(ndimage.binary_dilation(np.isin(l, 1 + np.where(z > 90)[0]), iterations=3) & (o.min(2) > 236))
    else: m = o.max(2) > 15; l, k = ndimage.label(~m); z = ndimage.sum(~m, l, range(1, k + 1)); m |= np.isin(l, 1 + np.where(z < 60)[0])
    return ndimage.binary_opening(m)
def main(m, least=900):
    """Sem respingos nem tiras finas soltas ao lado da figura."""
    l, k = ndimage.label(m); z = ndimage.sum(m, l, range(1, k + 1)); return np.isin(l, 1 + np.where(z > least)[0])
def trace(i):
    """Folha de trabalho com cada vista trocada pela do original, na mesma posição e escala; a borda repete a cor de dentro."""
    o = np.asarray(Image.open(R / f'original/character{i:02d}.png').convert('RGB')).astype(float); w = np.asarray(Image.open(R / f'character{i:02d}.png').convert('RGB')).astype(float); om = figure(o); er = Image.new('1', om.shape[::-1]); [ImageDraw.Draw(er).polygon(q, fill=1) for q in ERASE.get(i, ())]; om, wm = main(om & ~np.asarray(er)), main(figure(w)); OC, WC = columns(om), columns(wm); H, W = wm.shape; out = np.zeros((H, W, 4), np.uint8); box = lambda m: (*np.where(m.any(0))[0][[0, -1]], *np.where(m.any(1))[0][[0, -1]])
    def inner(a, m, n): d, ix = ndimage.distance_transform_edt(~ndimage.binary_erosion(m, iterations=n), return_indices=True); return a[ix[0], ix[1]]
    oc, wc = inner(o, om, 2), inner(w, wm, 2)
    for v in range(4):
        b = box(WC[v]); x0, x1 = max(b[0] - 25, 0), min(b[1] + 26, W); m, c = WC[v][:, x0:x1], wc[:, x0:x1]
        if v not in KEEP.get(i, ()):
            a = box(OC[v]); cx, cy = (b[0] + b[1]) / 2, (b[2] + b[3]) / 2; y1 = TOP.get(i, (H,) * 4)[v]; y, x = np.mgrid[0:y1:2, x0:x1:2]; ref = WC[v][y, x]; s0 = (a[3] - a[2]) / (b[3] - b[2]); p = ((a[0] + a[1]) / 2, (a[2] + a[3]) / 2, s0, s0); st = [24, 8, .02, .02]
            look = lambda p: OC[v][np.clip(p[1] + (y - cy) * p[2], 0, o.shape[0] - 1).astype(int), np.clip(p[0] + (x - cx) * p[3], 0, o.shape[1] - 1).astype(int)]; err = lambda p: (look(p) ^ ref).sum()
            for _ in range(7):
                for _ in range(8):
                    q = min((tuple(p[k] + (e * st[k] if k == j else 0) for k in range(4)) for j in range(4) for e in (-1, 0, 1)), key=err)
                    if q == p: break
                    p = q
                st = [t / 2 for t in st]
            yy, xx = np.mgrid[0:H, x0:x1]; co = [p[1] + (yy - cy) * p[2], p[0] + (xx - cx) * p[3]]; up = yy < y1; m = np.where(up, ndimage.map_coordinates(OC[v].astype(float), co, order=1) > .5, m); c = np.where(up[..., None], np.stack([ndimage.map_coordinates(oc[..., k], co, order=1) for k in range(3)], -1), c); print(i, v, 'erro', round(err(p) / ref.sum(), 3))
        t = out[:, x0:x1]; k = m & (t[..., 3] == 0); t[k] = np.c_[np.clip(c[k], 14, 255), np.full(k.sum(), 255)]
    EDIT.get(i, lambda a: None)(out); (R / 'fine').mkdir(exist_ok=True); Image.fromarray(out).save(R / f'fine/character{i:02d}.png', optimize=True)
def recolor(a, m, bad=None, src=None):
    """Aplica uma máscara nova: o que faltava (ou estava em bad) pega a cor do pixel de dentro mais perto."""
    ok = a[..., 3] > 0; bad = np.zeros_like(ok) if bad is None else bad; ix = ndimage.distance_transform_edt(~(ndimage.binary_erosion(ok, iterations=2) & m & ~bad & (True if src is None else src)), return_indices=True)[1]; add = m & (~ok | bad); a[add] = a[ix[0], ix[1]][add]; a[~m] = 0
def mei(a):
    """A mão que segura a trança sai; a frente do vestido fica com a mesma linha nas duas vistas de lado."""
    R_, G_, B_ = (a[..., k].astype(int) for k in range(3)); y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]; ok = a[..., 3] > 0; ZL, ZR = 632, 1348; cloth = ok & (B_ > G_ + 24) & (G_ < 70); cold = ndimage.binary_opening(ok & (B_ > R_ + 8) & (R_ > 95) & ~cloth); edge = np.interp(np.arange(a.shape[0]), [143, 150, 165, 180, 205, 232, 255, 300, 330], [27, 29, 33, 41, 58, 76, 80, 66, 58])
    q = (y >= 143) & (y < 330); q1, q3 = q & (y < 262) & (x > 500) & (x < 632), q & (x > ZR); keep = ndimage.binary_dilation(cold, iterations=1) & ok; m = np.where(q1, (x >= ZL - edge[y]) | keep, ok); m = np.where(q3, x < ZR + edge[y], m); recolor(a, main(m, 300), (q1 & ~keep | q3) & ~ndimage.binary_erosion(cloth), ndimage.binary_erosion(cloth))
def peel(a, n=9):
    """Traço preto grosso que sobrou na borda (recorte do bastão): recua até achar cor."""
    m = a[..., 3] > 0; dark = a[..., :3].max(2) < 92
    for _ in range(n): m &= ~(dark & ~ndimage.binary_erosion(m))
    m = ndimage.binary_opening(m); a[~main(m)] = 0
EDIT = {19: mei, 31: peel}
def clean(i, cut=2):
    """Folha de trabalho com serrilhado claro na borda: recua a borda e repete a cor de dentro."""
    a = np.asarray(Image.open(R / f'character{i:02d}.png').convert('RGB')); m = ndimage.binary_opening(ndimage.binary_fill_holes(a.max(2) > 13), iterations=2); s = ndimage.gaussian_filter(m.astype(float), 1.5) > .5; inn = ndimage.binary_erosion(s, iterations=cut + 1); k = ndimage.binary_erosion(s, iterations=cut - 1); ix = ndimage.distance_transform_edt(~inn, return_indices=True)[1]; out = np.zeros((*m.shape, 4), np.uint8); out[k] = np.c_[a[ix[0], ix[1]][k], np.full(k.sum(), 255)]
    (R / 'fine').mkdir(exist_ok=True); Image.fromarray(out).save(R / f'fine/character{i:02d}.png', optimize=True)
if __name__ == '__main__':
    for i in map(int, sys.argv[1:] or [*SPEC, *range(16, 32), 41]): clean(i) if i == 41 else trace(i) if i > 15 else make(i)
