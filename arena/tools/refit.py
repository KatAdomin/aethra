#!/usr/bin/env python3
"""Personagens refeitos com encaixe fino na folha (fit.py + pieces.py).

Cada ficha diz o que é próprio do personagem: cor do cabelo na folha, pontas tiradas do contorno, linhas dos olhos e peças extras.
Uso: python3 tools/refit.py [--out pasta] 1 2 … character05.casual … """
import importlib, math, sys, time
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
import build_characters as B, build_skins, build_cast as K, fit, pieces as Q

def around(M, v, w=125):
    M = M.copy(); o = int(fit.origin(v)); M[:, :max(o - w, 0)] = False; M[:, o + w:] = False; return M
BROWN = lambda a: (a[..., 0] > a[..., 2] + 14) & (a[..., 1] < .82 * a[..., 0])
PALE = lambda a: isskin(a, .864) & (a[..., 0] - a[..., 2] < 72)                                                 # pele clara ao lado de cabelo loiro
BRONZE = lambda a: (a[..., 0] > 60) & (a[..., 0] - a[..., 2] > 24) & (a[..., 1] < .84 * a[..., 0]) & (a[..., 1] > .52 * a[..., 0])
STRAP = lambda a, y, v, m: ndimage.binary_dilation(ndimage.binary_opening(np.broadcast_to(m, a.shape[:2]), np.ones((3, 3))), iterations=6) if v % 2 else np.zeros(a.shape[:2], bool)      # suspensório: só a frente e as costas pintam
RED = lambda a: (a[..., 0] > a[..., 1] + 45) & (a[..., 0] > a[..., 2] + 30)
PURPLE = lambda a: (a[..., 0] > a[..., 1] + 12) & (a[..., 2] > a[..., 1] + 6)
def X(a, v): return ((np.arange(a.shape[1]) + .5 - fit.origin(v)) if v == 0 else np.full(a.shape[1], 99.))[None]      # lado a lado na vista de frente
def Z(a, v): return ((np.arange(a.shape[1]) + .5 - fit.origin(v)) * fit.sign(v))[None]       # frente-trás de cada coluna nas vistas de lado
def NECK(w, y0=138, y1=172): return lambda x, y, z: 6 if abs(x) > w and y0 < y < y1 else 1.45                      # gola aberta: o ombro é pintado pela frente ou pelas costas
def isskin(a, top=.93): return (a[..., 0] > 128) & (a[..., 0] - a[..., 2] > 14) & (a[..., 1] > .70 * a[..., 0]) & (a[..., 1] < top * a[..., 0])
from cast import parts
Q.OLD |= {k: getattr(parts, k) for k in ('wig', 'mane', 'lock', 'fringe', 'rope')}; Q.NEW |= {k: Q.tagged('hair', Q.OLD[k]) for k in ('wig', 'mane', 'lock', 'fringe', 'rope')}
for k in ('nape', 'crown'): Q.OLD[k] = Q.NEW[k] = getattr(parts, k)
OLD_SHOE = Q.tagged('shoe', Q.OLD['shoe'])
def hair(m, sh, S):
    """Mechas do contorno: a máscara do cabelo sai do mapa de peças; as mechas antigas encolhem para dentro dele e cada ponta do desenho ganha a sua."""
    pre = fit.Fit(m, sh); pre.skin = S.get('skin', isskin); pre.label(reach=34, pull=1.6); H = {v: ndimage.binary_fill_holes(ndimage.binary_closing(around(pre.part(v, 'hair'), v), iterations=2)) for v in range(4)}
    if not all(h.any() for h in H.values()): return None
    f = pre.group == 'hair'; V = pre.V[np.unique(pre.F[f])]; C = S.get('C') or (0, (V[:, 1].min() * .45 + V[:, 1].max() * .55) if np.ptp(V[:, 1]) < 150 else V[:, 1].min() + 75, float(np.median(V[:, 2]))); p = m.K and S.get('paint')
    for v in H:                                                # figura só na cabeça: o que não é cabelo abaixo do centro não limita as mechas
        H[v] = H[v].copy()
    if 'shell' in S: Q.scalp(m, *S['shell'], p)
    if 'veil' in S:
        L = [tidy(np.isin(pre.L[v], [k for k, g in enumerate(pre.names) if g.startswith(('face', 'ear', 'neck'))])) for v in range(4)]; ys = [q[0][1] for q in m.rings]; Q.veil(m, p, S['veil']); print('mechas do rosto', Q.locks(m, H, L, ys[0] + (ys[-1] - ys[0]) * .25, S.get('locks', S['veil']), p, cap=S.get('cap', 26)))
    if S.get('clamp', True): Q.clamp(m, {v: around(sh.mask, v) for v in (0, 1)}, C, margin=2, drop=S.get('drop', 0))
    y1 = S.get('tips')
    if y1:
        for v in (0, 1): n = Q.blades(m, sh, v, H[v], C, p, box=(0, 0, 1536, y1), skip=S.get('skip'), cover={o: ndimage.binary_dilation(H[o], iterations=3) for o in ((0, 2) if v else (1,))})
    if 'bunches' in S:                                         # coques de pontas: frente dá as pontas de cada lado, a vista de lado dá as de trás e de cima
        (bx, by, bz), y1 = S['bunches']; o = fit.origin(0); big = {v: ndimage.binary_dilation(H[v], iterations=4) for v in H}
        for k in (1, -1): Q.blades(m, sh, 0, H[0], (k * bx, by, bz), p, box=(min(o + k * 34, o + k * 200), 0, max(o + k * 34, o + k * 200), y1), sink=.75, cover={1: big[1]}, spread=24); Q.blades(m, sh, 1, H[1], (k * bx, by, bz), p, box=(fit.origin(1) + 6, 0, 1536, y1), sink=.75, seed=3 + k, cover={0: big[0], 2: big[2]}, spread=24)
    return H

COLD = (1, 3, 5, 6, 10, 13, 15, 19, 22, 24, 28, 29, 31, 33, 34)                                 # cabelo frio (azul, preto, cinza): nada avermelhado entra na pintura dele
HAIR = lambda i: B.solid(*B.HAIR[i])
# tips: até que linha as pontas do contorno viram mechas; shell: calota que tampa os vãos (centro, raios, linha final, ângulo de abertura);
# eyes: linhas dos olhos; nose: linha em que a frente do rosto deixa de mandar na bochecha
SPEC = {
    1: dict(tips=122, C=(-3, 98, 2), targets=('gear',), nose=150),
    2: dict(tips=108, C=(0, 85, -4), targets=('collar',), eyes=(98, 130, 44, 24), nose=134),
    3: dict(tips=132, C=(0, 96, -4), drop=.55, shell=((0, 92, -4), (50, 46, 52), 166, 60), eyes=(112, 146, 42, 22), nose=148, skip=lambda x, y, z: z > 0 and y > 120),
    4: dict(tips=0, veil=172, flat=('collar',), still=('collar',), brow=16, eyes=(112, 142, 43, 22)), 5: dict(tips=120, eyes=(108, 132, 44, 20)), 6: dict(tips=0, eyes=(99, 138, 45, 18)), 7: dict(blob=lambda a: a.max(2) < 100, tips=110, eyes=(108, 150, 43, 10)), 8: dict(chin=False, clamp=False, swap=dict(shoe=OLD_SHOE), skin=None, hold=('neck',), ears=lambda s, a, v: a.max(2) > 110, eyes=(100, 150, 53, 46)), 9: dict(tips=130, eyes=(94, 126, 36, 28), skin=lambda a: isskin(a, .845)), 10: dict(tips=0, hair_bias=lambda x, y, z: 3 if z > 12 and y < 125 else 1, eyes=(108, 136, 43, 22)), 11: dict(blob=lambda a: a.max(2) < 125, tips=0, eyes=(110, 150, 32, 28), drop=.8, bunches=((53, 60, -45), 100)), 12: dict(tips=0, notch=0, eyes=(74, 136, 40, 32)),
    13: dict(blob=lambda a: (a[..., 0] < 125) & (a[..., 2] > a[..., 0] + 8), legs=lambda a: ndimage.binary_dilation((a[..., 0] > 110) & (a[..., 1] < .42 * a[..., 0]), iterations=2), tips=0, swap=dict(lock=Q.skip_lock(Q.NEW['lock'], 195)), veil=160, locks=200, cap=9, splay=12, clean=lambda a, y: (y > 322) & (a[..., 0] - a[..., 2] < 45) | (y < 215) & (a[..., 0] < 88) & (a[..., 2] > a[..., 0] + 14), nohand=True, eyes=(84, 118, 36, 16), notch=0),
    14: dict(chin=False, ears=lambda s, a, v: (a[..., 0] < 120) | (a[..., 0] - a[..., 2] < 12) | (a[..., 2] < .55 * a[..., 0]), plug=False, tips=0, splay=35, reach=30, steps=4, targets=('body',), clean=lambda a, y: (y > 392) & (y < 800) & (a[..., 1] > 78), nohand=True, clamp=False, eyes=(60, 105, 38, 76), notch=0, skin=lambda a: (a[..., 0] > 110) & (a[..., 0] - a[..., 2] > 20) & (a[..., 1] > .6 * a[..., 0])),
    15: dict(blob=lambda a: (a[..., 0] < 165) & (a[..., 2] > a[..., 0] + 4) & (a[..., 1] > 85), tips=0, cap=10, hair_bias=lambda x, y, z: 3 if z > -20 else 1, clip=['scalp'], swap=dict(mane=lambda m, T, *a, **k: Q.NEW['mane'](m, [(50, 226, 302, 634, 680), *T], *a, **k), lock=Q.skip_lock(Q.NEW['lock'])), veil=150, splay=34, clamp=False, notch=0, eyes=(70, 105, 36, 20), skin=lambda a: (a[..., 0] > 150) & (a[..., 0] - a[..., 2] > 5)),
    16: dict(chin=False, clamp=False, skin=None, hold=('neck', 'face'), notch=3, splay=28, noeye=False, eyes=(104, 132, 30, 38), targets=('fur',), rej=dict(cork=lambda a, y, v: ~BROWN(a), beam=lambda a, y, v: ~BROWN(a), fur=lambda a, y, v: a.min(2) < 120, hand=lambda a, y, v: a.min(2) < 90, arm=lambda a, y, v: a.min(2) < 90)),
    17: dict(chin=False, clamp=False, skin=None, tips=0, splay=28, notch=0, bare=True, noeye=False, eyes=(70, 130, 22, 30), targets=('rose',), rej=dict(rose=lambda a, y, v: ~RED(a), leafy=lambda a, y, v: a.max(2) > 90, horn=lambda a, y, v: RED(a), hand=lambda a, y, v: RED(a), arm=lambda a, y, v: RED(a), body=lambda a, y, v: RED(a) | (y < 380) & (a.max(2) < 62) & (v == 2))),
    18: dict(grow=3, chin=False, clamp=False, skin=None, tips=0, splay=28, notch=0, bare=True, noeye=False, eyes=(70, 100, 30, 40), targets=('fin', 'web', 'tent'), rej=dict(fin=lambda a, y, v: ~RED(a), web=lambda a, y, v: a.max(2) > 85, claw=lambda a, y, v: a.max(2) > 85, tent=lambda a, y, v: ~RED(a), hand=lambda a, y, v: ~RED(a), leg=lambda a, y, v: RED(a) & (y < 592) & (v != 2) | (a.max(2) < 85), arm=lambda a, y, v: a.max(2) < 85, body=lambda a, y, v: (y > 380) & RED(a))),
    19: dict(locks=106, clamp=False, tips=0, veil=146, clip=['scalp'], splay=28, notch=0, eyes=(66, 90, 30, 24)),
    20: dict(marks=True, skin=lambda a: isskin(a) & (a[..., 1] > a[..., 2] + 5), bare=True, ink=True, tips=120, eyes=(84, 112, 34, 40), splay=28, notch=0, rej=dict(arm=lambda a, y, v: (a[..., 2] > a[..., 0] + 2) & (a[..., 0] > 105))),
    21: dict(body=NECK(30), rej=dict(shirt=lambda a, y, v: a.max(2) < 140), tips=126, dim=100, eyes=(84, 108, 36, 35), splay=28, notch=0),
    22: dict(mix=True, tips=0, veil=122, locks=140, eyes=(84, 108, 39, 30), splay=0, notch=0, rej=dict(body=lambda a, y, v: (v == 1) & (a.max(2) > 105), pin=lambda a, y, v: ~RED(a), hair=lambda a, y, v: RED(a), armR=lambda a, y, v: a.max(2) < 120, armL=lambda a, y, v: a.max(2) > 110)),
    23: dict(mouth=(20, 15), marks=False, skin=lambda a: isskin(a, .885) & (a[..., 0] - a[..., 2] < 60), bare=True, dim=130, tips=0, eyes=(78, 124, 33, 38), splay=28, notch=0, rej=dict(face=lambda a, y, v: ndimage.binary_dilation((y > 60) & (a[..., 0] > 195) & (a[..., 0] - a[..., 2] > 57) & (a[..., 1] > .84 * a[..., 0]) & (abs(X(a, v)) > 20), iterations=4), arm=lambda a, y, v: a[..., 0] < 110, body=lambda a, y, v: (y < 300) & (a[..., 0] - a[..., 2] > 60) | (v == 1) & (y < 235) & isskin(a, 1))),
    24: dict(tips=90, eyes=(72, 98, 34, 31), splay=28, targets=('fur',), rej=dict(hair=lambda a, y, v: a.max(2) > 85, fur=lambda a, y, v: (a.min(2) < 120) | (a[..., 0] - a[..., 2] > 26), arm=lambda a, y, v: a.max(2) > 100)),
    25: dict(body=NECK(30), rej=dict(shirt=lambda a, y, v: a.max(2) < 140), tips=122, eyes=(76, 102, 32, 33), splay=28),
    26: dict(locks=122, skin=lambda a: isskin(a, .9), bare=True, dim=130, tips=0, veil=160, eyes=(74, 98, 31, 25), splay=28, grow=1, rej=dict(arm=lambda a, y, v: ~isskin(a, .9) | (a.max(2) < 120), hair=lambda a, y, v: a[..., 2] > a[..., 1] - 12, body=lambda a, y, v: (v != 0) & (y > 165) & isskin(a, .95) | (v != 0) & (y > 232) & (a[..., 0] - a[..., 2] > 30) & (a[..., 1] > .9 * a[..., 0]))),
    27: dict(grow=2, bare=True, dim=130, tips=0, veil=160, eyes=(74, 104, 35, 30), splay=28, rej=dict(arm=lambda a, y, v: (y < 466) & (~isskin(a) | (a[..., 2] > a[..., 1])))),
    28: dict(bare=True, tips=122, eyes=(70, 94, 33, 42), splay=28, notch=0, targets=('worm',), rej=dict(worm=lambda a, y, v: ~PURPLE(a), body=lambda a, y, v: PURPLE(a) | (y > 205) & isskin(a), arm=lambda a, y, v: (y > 300) & ~isskin(a) | PURPLE(a))),
    29: dict(locks=104, blob=lambda a: a.max(2) < 80, tips=140, veil=150, eyes=(74, 94, 31, 25), splay=28),
    30: dict(body=lambda x, y, z: .7 if 352 < y < 428 and abs(x) > 44 else 1.45, chin=False, clamp=False, skin=None, splay=28, notch=0, fist=True, noeye=False, eyes=(60, 135, 28, 30), flat=('glow', 'bolt'), targets=('cord',), rej=dict(cord=lambda a, y, v: (a.min(2) < 55) | (a[..., 2] - a[..., 0] > 25) | (a[..., 0] - a[..., 2] > 25), hand=lambda a, y, v: a[..., 0] < a[..., 2] + 12, face=lambda a, y, v: (y > 100) & (a.min(2) > 150) & (v != 0), body=lambda a, y, v: (y < 180) & (a.min(2) > 110), arm=lambda a, y, v: a.min(2) > 110)),
    31: dict(tips=160, veil=184, fist=True, seat=True, eyes=(100, 126, 34, 38), splay=28, notch=0, rej=dict(body=lambda a, y, v: (y < 235) & (a.max(2) < 165), hair=lambda a, y, v: a.max(2) < 112, arm=lambda a, y, v: isskin(a) & (y < 505))),
    32: dict(grow=2, chin=False, mouth=(26, -20), tips=100, fist=True, eyes=(78, 108, 41, 28), splay=28, notch=0, targets=('glass',), rej=dict(glass=lambda a, y, v: isskin(a), face=lambda a, y, v: (y > 84) & (y < 109) & ~isskin(a))),
    33: dict(tips=134, eyes=(80, 104, 37, 26), splay=28, notch=0),
    34: dict(pure=('shirt', 'body'), flat=('clip',), still=('clip', 'bang'), body=NECK(30), tips=0, eyes=(80, 110, 45, 22), splay=28, notch=0, rej=dict(body=lambda a, y, v: ndimage.binary_dilation((a[..., 2] > a[..., 0] + 34) & (a[..., 2] > 110), iterations=4) | (y < 205) & (a.min(2) > 140) & (abs(X(a, v)) > 38), hair=lambda a, y, v: ndimage.binary_dilation(ndimage.binary_opening(a[..., 2] < 95, np.ones((7, 7))), iterations=4), bang=lambda a, y, v: ~((a[..., 2] > a[..., 0] + 34) & (a[..., 2] > 110)), shirt=lambda a, y, v: a.max(2) < 140)),
    35: dict(grow=2, pure=('shirt', 'body'), tips=110, eyes=(68, 100, 41, 28), splay=28, notch=0, swap=dict(lock=lambda *a, **k: None), targets=('glass',), rej=dict(face=lambda a, y, v: (y > 74) & (y < 101) & ~isskin(a), glass=lambda a, y, v: isskin(a), shirt=lambda a, y, v: a[..., 2] < a[..., 0] + 20, body=lambda a, y, v: STRAP(a, y, v, BROWN(a) & (y < 385)), arm=lambda a, y, v: np.where(y > 392, ~isskin(a, 1), BROWN(a) & (a.max(2) < 170)))),
    36: dict(tips=0, still=('ring', 'cuff'), clamp=False, bare=True, noeye=False, eyes=(62, 92, 41, 28), splay=28, notch=0, skin=BRONZE, targets=('glass', 'beret'), rej=dict(face=lambda a, y, v: (a.min(2) > 140) | (y > 68) & (y < 90) & ~BRONZE(a), glass=lambda a, y, v: BRONZE(a), beret=lambda a, y, v: BRONZE(a), body=lambda a, y, v: BRONZE(a), sleeve=lambda a, y, v: ndimage.binary_dilation(BRONZE(a) | PURPLE(a), iterations=2), arm=lambda a, y, v: ~BRONZE(a) | (v % 2 == 1)), flat=('ring', 'cuff')),
    37: dict(tips=0, flat=('band', 'choker', 'arm'), targets=('sleeve',), clamp=False, bare=True, eyes=(136, 174, 46, 26), splay=0, notch=0, skin=PALE, rej=dict(body=lambda a, y, v: (y > 285) & PALE(a), sleeve=lambda a, y, v: PALE(a), leg=lambda a, y, v: (y > 740) & (y < 942) & ~PALE(a))),
    38: dict(flat=('strip',), chin=False, mouth=(13, -20), tips=0, bare=True, eyes=(64, 88, 38, 28), splay=28, notch=0, skin=PALE, hold=('hair', 'face', 'neck', 'ear', 'strip', 'body'), rej=dict(body=lambda a, y, v: PALE(a), arm=lambda a, y, v: ~PALE(a) | (v % 2 == 1))),
    39: dict(pure=('body',), chin=False, flat=('clip',), still=('clip',), tips=165, bare=True, eyes=(86, 114, 42, 28), splay=28, notch=0, rej=dict(arm=lambda a, y, v: ~isskin(a), body=lambda a, y, v: STRAP(a, y, v, ((a.max(2) < 100) | (a[..., 0] - a[..., 2] > 92)) & (y < 409)) | (v != 2) & (y > 393) & (y < 424) & ((a[..., 0] - a[..., 2] > 82) | (y < 408) & ~isskin(a, 1)))),
    41: dict(ears=lambda s, a, v: (a[..., 0] < 150) | (a[..., 0] - a[..., 2] < 12) | (a[..., 2] < .66 * a[..., 0]), swap=dict(fringe=lambda *a, **k: None), dim=120, tips=0, veil=150, clamp=False, notch=0, eyes=(86, 122, 38, 21), skin=lambda a: isskin(a) & (a[..., 2] > .735 * a[..., 0])),
}
def sheet(i):
    """Folha de trabalho; se houver a versão fina (sheets.py), usa a dela, com o que está tapado marcado em .hole."""
    sh = B.Sheet(i); p = B.REF / f'fine/character{i:02d}.png'
    if p.exists(): a = np.asarray(Image.open(p)); sh.a, sh.mask, sh.hole = a[..., :3] * (a[..., 3:] > 0), a[..., 3] > 0, a[..., 3] == 128; sh.img = Image.fromarray(sh.a)
    return sh
def ink(sh, y1):
    """Traço preto da cabeça (cílio, contorno) não é fundo."""
    l, n = ndimage.label(~sh.mask); z = ndimage.sum(~sh.mask, l, range(1, n + 1)); q = np.isin(l, 1 + np.where(z < 110)[0]); q[y1:] = False; sh.mask = sh.mask | q
def plug(sh):
    """O que as mãos tapam na frente recebe a pintura da mesma altura nas costas, espelhada."""
    if not hasattr(sh, 'hole'): return
    y, x = np.where(sh.hole & fit.column(sh, 0)); q = np.clip(B.CB - (x + .5 - B.CX), 0, sh.a.shape[1] - 1).astype(int); ok = sh.mask[y, q]; a = sh.a.copy(); a[y[ok], x[ok]] = sh.a[y[ok], q[ok]]; h = sh.hole.copy(); h[y[ok], x[ok]] = False; sh.a, sh.hole = a, h
def tidy(M):
    M = ndimage.binary_closing(M, iterations=2); l, n = ndimage.label(M); z = ndimage.sum(M, l, range(1, n + 1)); M = np.isin(l, 1 + np.where(z > 60)[0]); l, n = ndimage.label(~M); z = ndimage.sum(~M, l, range(1, n + 1)); return ~np.isin(l, 1 + np.where(z > 30)[0])
def skin_sheet(name, S):
    """Folha de uma skin: vãos pequenos do traço preto fechados e, nas vistas de lado, a perna de trás apagada (S['far']: {vista: linha da frente da perna de cá}); S['erase']: contornos a apagar."""
    sh = B.Sheet(f'skins/{name}.png'); m = np.pad(sh.mask, 9); m = ndimage.binary_closing(m, iterations=S.get('seal', 2))[9:-9, 9:-9]; l, n = ndimage.label(~m); z = ndimage.sum(~m, l, range(1, n + 1)); m = m | np.isin(l, 1 + np.where(z < S.get('gaps', 260))[0]); l, n = ndimage.label(m); z = ndimage.sum(m, l, range(1, n + 1)); m = np.isin(l, 1 + np.where(z > 150)[0]); y, x = np.mgrid[0:m.shape[0], 0:m.shape[1]]
    for v, line in S.get('far', {}).items(): q = np.array(line, float); e = np.interp(y[:, 0], q[:, 0], q[:, 1])[:, None]; o = fit.origin(v); m &= ~((y >= q[0, 0]) & (y <= q[-1, 0]) & ((x < e) if v == 1 else (x > e)) & (abs(x - o) < 170))
    er = Image.new('1', m.shape[::-1]); [ImageDraw.Draw(er).polygon(q, fill=1) for q in S.get('erase', ())]; m &= ~np.asarray(er); sh.mask = m; sh.a = np.where(m[..., None], np.maximum(sh.a, 1), 0).astype(np.uint8)
    if 'edit' in S: S['edit'](sh)
    return sh
def make(i, out=B.OUT, look=None):
    """i: número do personagem, ou o nome de uma skin de tools/outfits com ficha FIT."""
    t0 = time.time(); skin_ = isinstance(i, str); mod = importlib.import_module('outfits.' + i.replace('.', '_')) if skin_ else None; S = dict(mod.FIT if skin_ else SPEC.get(i, {})); hero = int(i[9:11]) if skin_ else i
    if skin_:
        src = importlib.import_module(f'cast.character{hero}') if 12 < hero else None; mod.BONES = getattr(mod, 'BONES', getattr(src, 'BONES', [])); ax, fn = mod.AXES, mod.build
    elif i in B.AXES or i < 11: ax, fn, mod = B.AXES.get(i, {}), getattr(B, f'character{i:02d}'), None
    elif i in K.AXES: ax, fn, mod = K.AXES[i], getattr(K, f'character{i}'), None
    else: mod = importlib.import_module(f'cast.character{i}'); ax, fn = mod.AXES, mod.build
    B.JOINTS = K.BASE + getattr(mod, 'BONES', []); B.JI = {n: k for k, (n, _, _) in enumerate(B.JOINTS)}
    B.__dict__.update(B.DEFAULT_AXES | {k: v for k, v in ax.items() if k != 'FACE'}); sh = skin_sheet(i, S) if skin_ else sheet(i); print(i, 'eixos', fit.align(sh)); plug(sh); m = fit.Raw(); m.sheet = sh; m.eyes = S.get('eyes')
    new = skin_ or 15 < i < 41; last = skin_ or 31 < i < 41; cold = S.get('cold', i in COLD)
    if new: S['swap'] = {k: Q.OLD[k] for k in ('rope', 'spike', 'strand')} | dict(nape=Q.tagged('nape', Q.OLD['nape']), crown=Q.tagged('hair', Q.OLD['crown'])) | S.get('swap', {})
    Q.NOTCH.update(both=new, fist=S.get('fist', False), notch=S.get('notch', 6.5), splay=S.get('splay', 0), plug=S.get('plug', True))
    with Q.using(**S.get('swap', {})): fn(m, sh)
    m.more = len(getattr(mod, 'BONES', [])); ink(sh, int(m.rings[-1][0][1]) + 12 if hasattr(m, 'rings') else 200)
    if 'paint' not in S: S['paint'] = B.solid(*(B.HAIR[i] if i in B.HAIR else S.get('tone', (90, 80, 90))))
    H = hair(m, sh, S); f = fit.Fit(m, sh); f.skin = S.get('skin', isskin) if S.get('hairskin', True) else None; before = f.score()
    out_ = f.group == 'extra'
    if S.get('nohand'):                                        # mãos juntas na folha: no jogo os braços ficam soltos, com a pele lisa
        for g in set(f.group):
            if g.startswith(('hand', 'arm')) and (f.kind[f.group == g] == 'solid').all(): out_ |= f.group == g
    if out_.any(): f.aside(out_)
    if new: print(i, 'braços', f.seat())
    f.split(30, 1)
    if H and S.get('trim', True): cut = ['scalp', *S.get('cut', ())]; f.split(S.get('fine', 8), 3, only=cut); f.trim(cut, {v: ndimage.binary_dilation(h) for v, h in H.items()})
    W = S.get('weight', (1, .8, .5, .8)); U = [(v, f.vis(v), None, W[v]) for v in range(4)]; still = S.get('hold', ('hair', 'face', 'neck', 'ear')) + S.get('still', ()) + (('nape',) if skin_ else ()); hold = [g for g in set(f.group) if g.startswith(still)]
    parts = lambda *P: [(v, f.part(v, p), [g for g in f.names if g.startswith(p)], .7) for v in range(4) for p in P if f.part(v, p).sum() > 30]
    V0 = f.V.copy(); f.conform(U, steps=S.get('steps', 3), reach=S.get('reach', 16), fixed=hold); f.label(); f.conform(U + parts('hand', 'shoe', 'collar', 'gear', *S.get('targets', ()), *(('armL', 'armR') if S.get('bare') or S.get('seat') else ())), steps=3, reach=14, fixed=hold)
    f.calm(V0, lim=S.get('lim', 4.5))
    for lo, hi in S.get('layers', ()): f.under(lo, hi)
    # cabeça: cabelo e orelhas, com o resto parado
    f.label(); top = [g for g in set(f.group) if g.startswith(('hair', 'ear', 'collar')) and not g.startswith(S.get('still', ('?',)))]
    if top: f.conform(parts('hair', 'earL', 'earR', 'collar'), steps=4, reach=16, stiff=1.5, bend=3., fixed=[g for g in set(f.group) if g not in top])
    f.tuck(); f.label()
    if S.get('veil'):
        z = f.V[np.unique(f.F[f.group == 'face'])][:, 2]; cz = (z.min() + z.max()) / 2; skin = {v: tidy(np.isin(f.L[v], [k for k, g in enumerate(f.names) if g.startswith(('face', 'ear', 'neck'))])) for v in range(4)}; tags = S.get('clip', ['scalp', 'hair']); ey = f.V[np.unique(f.F[f.group == 'face'])]; f.split(9, 3, only=tags, where=lambda c: (c[:, 1] < S['veil'] + 8) & (c[:, 1] > ey[:, 1].min() + 8) & (c[:, 2] > cz - 25)); f.clip(tags, skin, cz, y1=S['veil'] + 6); f.label()
    f.outward(); f.back(); e = S.get('eyes'); nose = S.get('nose', 140)
    def face(x, y, z):
        if not e: return 2.2 if y < nose else 1.25
        return .5 if abs(x) > e[2] else 6 if e[0] <= y <= e[1] else 2.2
    def noeye(s, a, v):
        M = np.zeros(a.shape[:2], bool); q = a[np.isin(f.L[0], [k for k, g in enumerate(f.names) if g.startswith('face')])]; tone = np.median(q, 0) if len(q) else np.zeros(3)   # nas vistas de lado o olho não é pintado de novo: quem pinta é a frente
        if S.get('noeye') is False: return M
        if e and v % 2: e0 = e[0] - S.get('brow', 0); r = a[e0:e[1]]; dark = (r[..., 0] < 150) | (r[..., 0] - r[..., 2] < 14) | (r[..., 1] < .62 * r[..., 0]) | (np.abs(r - tone).max(2) > 26); x = np.arange(a.shape[1]) + .5; z = (x - fit.origin(v)) * fit.sign(v); M[e0:e[1]] = ndimage.binary_dilation(dark & (z > e[3] - 4)[None], iterations=4)
        yc = int(m.rings[-1][0][1]) - 10 if S.get('chin', True) else a.shape[0]; r = a[yc:yc + 30]; M[yc:yc + 30] |= ndimage.binary_dilation(np.abs(r - tone).max(2) > 24, iterations=2) if len(r) else False      # contorno do queixo não vira risco
        if new and e and (not S.get('marks') or S['marks'] == 'front' and v % 2):                     # traço da mandíbula e da orelha não vira risco na bochecha
            y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]; F_ = np.isin(f.L[v], [k for k, g in enumerate(f.names) if g.startswith('face')]); hr = np.isin(f.L[v], [k for k, g in enumerate(f.names) if g.startswith('hair')]); rim = F_ & ndimage.binary_dilation(~F_ & ~hr, iterations=8) & ~((abs(x + .5 - fit.origin(0)) < S.get('mouth', (0, 0))[0]) & (y < m.rings[-1][0][1] - S.get('mouth', (0, 0))[1])); d = (a.max(2) < .78 * tone.max()) & (y > e[1])
            M |= ndimage.binary_dilation(d & (((x + .5 - fit.origin(v)) * fit.sign(v) < (99 if last else e[3] + 6)) if v % 2 else rim | (abs(x + .5 - fit.origin(0)) > .68 * e[2])), iterations=3)
        if skin_ and e and v == 0 and S.get('marks') == 'front':                # o contorno da bochecha na vista da frente também não
            y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]; F_ = np.isin(f.L[0], [k for k, g in enumerate(f.names) if g.startswith('face')]); rim = F_ & ndimage.binary_dilation(~F_, iterations=9); M |= ndimage.binary_dilation(rim & (np.abs(a - tone).max(2) > 20) & (y > e[1] - 6) & (abs(x + .5 - fit.origin(0)) > S.get('rim', .5) * e[2]), iterations=4)
        if skin_ and e and v % 2 and S.get('marks') == 'front':                # boca e nariz de perfil: quem pinta é a frente
            z = (np.arange(a.shape[1]) + .5 - fit.origin(v)) * fit.sign(v); r = slice(e[1] - 4, a.shape[0]); M[r] |= ndimage.binary_dilation((np.abs(a[r] - tone).max(2) > 20) & (z > e[3] - 12)[None], iterations=5)
        if (S.get('veil') or 'blob' in S) and e:                              # mecha ao lado do rosto tem malha própria: não fica pintada na bochecha
            x = abs(np.arange(a.shape[1]) - fit.origin(0))[None]; M |= blob(a, e[0] if v else e[1] - 4, 215) | (blob(a, e[0], e[1]) & (x > e[2] * .78) if v == 0 else False)
            if 'veil' not in S: return M
            h = ndimage.binary_dilation(np.isin(f.L[v], [k for k, g in enumerate(f.names) if g.startswith('hair')]), iterations=2); y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]; M |= h & (y > e[0] - 6) & ((abs(x - fit.origin(0)) > e[2] * .74) if v == 0 else True)
        return M
    calmed = {}
    def lines(fn):                                           # skins: o traço escuro entre duas peças claras não respinga em nenhuma delas
        def g(s, a, v):
            M = fn(s, a, v); n = f.now; k = f.names.index(n)
            if n not in calmed: q = [a[f.L[u] == k].max(1) for u in range(4)]; q = np.concatenate(q); calmed[n] = np.median(q) if len(q) else 0
            if calmed[n] < 115: return M
            near = ndimage.maximum_filter(f.L[v], 11) != ndimage.minimum_filter(f.L[v], 11); return M | ndimage.binary_dilation(near & (a.max(2) < .62 * calmed[n]), iterations=2)
        return g
    rej = S.get('rej', {}); extra = lambda k, fn: (lambda s, a, v: (fn(s, a, v) if fn else False) | (ndimage.binary_dilation(q, iterations=S['grow']) if (q := np.broadcast_to(rej[k](a, np.arange(a.shape[0])[:, None], v), a.shape[:2])).any() and 'grow' in S else q)) if k in rej else fn
    noskin = lambda s, a, v: (a[..., 0] < 105) | (a[..., 0] - a[..., 2] < 12)
    sk = S.get('skin', isskin)
    def noskinhair(s, a, v):
        q = ndimage.binary_dilation(sk(a)) if sk and S.get('hairskin', True) else np.zeros(a.shape[:2], bool)   # hairskin=False: cabelo da mesma cor da pele
        return q | ((a[..., 0] > a[..., 2] + 2) & (a.max(2) > 45)) if cold else (ndimage.binary_dilation(np.isin(f.L[v], [k for k, g in enumerate(f.names) if g.startswith(('face', 'ear', 'neck'))])) if S.get('veil') else q) | (a[..., 0] < S.get('dim', 0))
    def blob(a, y0, y1):                                     # manchas largas da cor do cabelo (traço fino da roupa ou do olho não conta)
        q = S.get('blob'); M = np.zeros(a.shape[:2], bool)
        if q: M[y0:y1] = ndimage.binary_dilation(ndimage.binary_opening(q(a[y0:y1]), np.ones((3, 3))), iterations=4)
        return M
    def nearhair(v): return ndimage.binary_dilation(np.isin(f.L[v], [k for k, g in enumerate(f.names) if g.startswith('hair')]), iterations=4)
    def dirt(s, a, v):                                       # cores que não são da roupa naquela altura (S['clean'])
        q = S.get('clean'); return ndimage.binary_dilation(q(a, np.arange(a.shape[0])[:, None]), iterations=2) if q else np.zeros(a.shape[:2], bool)
    def nohand(s, a, v):                                     # pele da mão não respinga na coxa nem no casaco
        i = [k for k, g in enumerate(f.names) if g.startswith('hand')]; H_ = np.isin(f.L[v], i); M = ndimage.binary_dilation(H_, iterations=7) & ((a[..., 0] > 120) & (a[..., 0] - a[..., 2] > 12)) if sk else ndimage.binary_dilation(H_, iterations=3)
        if new and sk and H_.any(): y = np.where(H_.any(1))[0]; r = slice(max(y.min() - 90, 0), y.max() + 25); M[r] |= ndimage.binary_dilation(ndimage.binary_opening(sk(a[r])), iterations=3)
        return M
    tone = np.median(np.concatenate([sh.a[np.isin(f.L[v], [k for k, g in enumerate(f.names) if g.startswith('face')])] for v in (0, 1, 3)]), 0)
    no = lambda n, v: next((np.broadcast_to(rej[g](sh.a.astype(int), np.arange(sh.a.shape[0])[:, None], v), sh.a.shape[:2]) for g in rej if n.startswith(g)), np.zeros(sh.a.shape[:2], bool))
    hq = np.concatenate([sh.a[np.isin(f.L[v], [k for k, g in enumerate(f.names) if g.startswith('hair')])] for v in range(4)]); hq = np.median(hq, 0) if len(hq) else np.zeros(3)
    f.bake(seal=4 if last else 0, bases={'face': lambda c: np.abs(c - tone).max(2) < 30} | ({'hair': lambda c: np.abs(c - hq).max(2) < 34} | {n: (lambda t: lambda c: np.abs(c - t).max(2) < 30)(np.median(q, 0)) for n in sorted((n for n in set(f.names) if n.startswith(S.get('pure', ('?',)))), key=len, reverse=True) if len(q := np.concatenate([sh.a[(f.L[v] == f.names.index(n)) & ~no(n, v)] for v in range(4)])) > 50} if last else {}), reject=(lambda R: {k: lines(q) if skin_ and k.startswith(('body', 'arm', 'leg', 'hand', 'collar', 'nape', 'gear')) else q for k in {**{k: 0 for k in rej}, **R} for q in (extra(k, R.get(k)),)})({'face': noeye, 'hair': noskinhair} | ({'hand': S.get('glove') or noskin, 'leg': lambda s, a, v: nohand(s, a, v) | dirt(s, a, v) | (S['legs'](a) if 'legs' in S else False), 'body': lambda s, a, v: nohand(s, a, v) | dirt(s, a, v) | nearhair(v) | (blob(a, 100, 215) if not new else False), 'arm': lambda s, a, v: nearhair(v)} if sk else {}) | {'ear': S.get('ears', noskin)} | ({'nape': (lambda s, a, v: ndimage.binary_dilation(noskin(s, a, v) | (~sk(a)), iterations=5)) if skin_ else noskin} if new and sk and not S.get('ink') else {})), bias={'face': face, 'shoe': lambda x, y, z: 1.6, 'hair': S.get('hair_bias') or (lambda x, y, z: 2.4 if e and z > e[3] + 6 and abs(x) < e[2] + 4 else 1.0)} | ({'body': S.get('body', 1.45), 'nape': 1.45} if new else {}), flat=('neck',) + S.get('flat', ()), share={'face': ('face', 'hair', 'gear'), 'body': ('body',), 'collar': ('collar', 'body', 'torus', 'gear'), 'torus': ('torus', 'gear', 'button', 'collar')} | ({'hand': ('hand', 'arm')} if new else {}) | ({'arm': ('arm', 'hand')} if S.get('bare') else {}) | ({'body': ('body', 'arm'), 'arm': ('arm', 'body')} if S.get('mix') else {})); out = Path(out); out.mkdir(parents=True, exist_ok=True)
    if 'lift' in S: f.atlas = Image.fromarray((255 * (np.asarray(f.atlas) / 255) ** S['lift']).astype(np.uint8))   # roupa escura demais: clareia sem mudar o tom
    if look:
        f.atlas.save(Path(look) / f'atlas{i}.png'); rng = np.random.RandomState(1).randint(60, 255, (len(f.names) + 1, 3)); L = sum((l >= 0) * (l + 1) for l in f.L); Image.fromarray(np.where((L > 0)[..., None], rng[L], 0).astype('uint8')).save(Path(look) / f'label{i}.png')
    if skin_ and S.get('level', True): f.level(B.GROUND)
    f.write(out / (f'{i}.glb' if skin_ else f'character{i:02d}.glb'), i.capitalize() if skin_ else f'Character{i:02d}'); print(i, 'silhueta', before, '→', f.score(), f'atlas ×{f.fit_scale:.2f}', f'{time.time() - t0:.0f}s'); return f

def cuts(i):
    """Eixos do personagem e onde uma vista acaba e a outra começa (compare.mjs)."""
    ax = B.DEFAULT_AXES | importlib.import_module(f'cast.character{i}').AXES; B.__dict__.update({k: v for k, v in ax.items() if k != 'FACE'}); sh = sheet(i); f = fit.Fit.__new__(fit.Fit); f.sh = sh; c = [B.CX, B.ZL, B.CB, B.ZR]; return ax | {'CUT': [0, *(f.gap(a, b) for a, b in zip(c, c[1:])), 1536]}

if __name__ == '__main__':
    a = sys.argv[1:]; out = B.OUT; look = None
    if '--out' in a: k = a.index('--out'); out = look = a[k + 1]; del a[k:k + 2]
    for i in a or SPEC: make(int(i) if str(i).isdigit() else i, build_skins.OUT if out == B.OUT and not str(i).isdigit() else out, look)
