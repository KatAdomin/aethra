#!/usr/bin/env python3
"""Gera client/assets/characters/character0X.glb a partir das folhas de referência.

Tudo é modelado em "pixels da folha" (X: esquerda do personagem, Y: linha da imagem,
Z: para a frente) e convertido para metros no fim. A textura é a própria folha de
referência, projetada na malha a partir das quatro vistas.

Uso:  pip install numpy pillow scipy && python3 tools/build_characters.py [1 2 … 8]
"""
import io, json, math, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
REF = ROOT / 'tools' / 'reference'
OUT = ROOT / 'client' / 'assets' / 'characters'

SCALE = 0.00192          # metros por pixel da folha
GROUND = 998             # linha do chão
CX, CB = 225.5, 981.0    # centro da vista de frente e de costas
ZL, ZR = 612.0, 1345.0   # eixo do corpo nas vistas de lado (esquerda e direita)
ZRH = None               # eixo da cabeça na última vista, quando não é o do corpo
SIDE1 = -1               # sentido de z na segunda vista (-1: o rosto aponta para a esquerda da folha)
# Folhas em que os eixos ou a escala fogem do padrão acima
AXES = {5: dict(CX=226.5, CB=975.0, ZL=621.0, ZR=1370.0, ZRH=1360.0), 6: dict(CX=224.0, CB=974.0, ZL=622.0, ZR=1368.0, ZRH=1365.0),
        7: dict(CX=224.5, CB=982.0, ZL=622.0, ZR=1365.0, ZRH=1362.0), 8: dict(CX=234.0, CB=1007.0, ZL=628.0, ZR=1378.0, SIDE1=1, GROUND=976, SCALE=.00200)}
ATLAS, ATLAS_H = 2048, 2560
SHEET_K = 4 / 3
HEAD_Y0, HEAD_TOP, HEAD_PX, HEAD_CELL = 1368, 15, 200, 512
HAIR_Y0 = HEAD_Y0 + HEAD_CELL + 8
SW_Y, SW = 2416, 48      # amostras de cor lisa

# ------------------------------------------------------------------ esqueleto
def skeleton():
    J = [
        ('hips', None, (0, 488, 6)), ('spine', 'hips', (0, 430, 4)), ('chest', 'spine', (0, 345, 0)),
        ('neck', 'chest', (0, 205, -6)), ('head', 'neck', (0, 172, -2)),
    ]
    for s, k in (('L', 1), ('R', -1)):
        J += [
            (f'upperArm{s}', 'chest', (90*k, 236, -18)), (f'lowerArm{s}', f'upperArm{s}', (118*k, 372, -19)),
            (f'hand{s}', f'lowerArm{s}', (138*k, 497, 6)),
            (f'upperLeg{s}', 'hips', (46*k, 508, 6)), (f'lowerLeg{s}', f'upperLeg{s}', (69*k, 702, -3)),
            (f'foot{s}', f'lowerLeg{s}', (90*k, 938, -20)),
        ]
    return J
JOINTS = skeleton()
JI = {n: i for i, (n, _, _) in enumerate(JOINTS)}

def smooth(a, b, x):
    t = min(1, max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)

def w_arm(s):
    def f(p):
        y = p[1]
        c = .55 * (1 - smooth(216, 250, y))
        lo = smooth(352, 392, y)
        return {'chest': c, f'upperArm{s}': (1 - c) * (1 - lo), f'lowerArm{s}': (1 - c) * lo}
    return f
def w_leg(s):
    def f(p):
        y = p[1]
        h = .7 * (1 - smooth(490, 545, y)); lo = smooth(672, 732, y)
        return {'hips': h, f'upperLeg{s}': (1 - h) * (1 - lo), f'lowerLeg{s}': (1 - h) * lo}
    return f
def w_torso(p):
    y = p[1]
    a = smooth(300, 380, y); b = smooth(400, 470, y)
    leg = .5 * smooth(440, 500, y); l = smooth(-40, 40, p[0])
    return {'chest': 1 - a, 'spine': a * (1 - b), 'hips': a * b * (1 - leg),
            'upperLegL': a * b * leg * l, 'upperLegR': a * b * leg * (1 - l)}
def w_skirt(p):
    y = p[1]; leg = .82 * smooth(400, 620, y); l = smooth(-60, 60, p[0])
    b = smooth(360, 410, y)
    return {'spine': 1 - b, 'hips': b * (1 - leg), 'upperLegL': b * leg * l, 'upperLegR': b * leg * (1 - l)}
def rigid(b): return lambda p: {b: 1.0}

# ------------------------------------------------------------------ medição das silhuetas
class Sheet:
    def __init__(self, idx):
        self.img = Image.open(REF / f'character0{idx}.png').convert('RGB')
        self.a = np.asarray(self.img)
        self.mask = ndimage.binary_opening(self.a.max(2) > 13, iterations=1)
    def seg(self, y, x):
        """Trecho contínuo da silhueta que contém (ou fica mais perto de) x."""
        r = self.mask[int(round(y))].astype(int); d = np.diff(np.r_[0, r, 0])
        s, e = np.where(d == 1)[0], np.where(d == -1)[0]
        ok = (e - s) > 6; s, e = s[ok], e[ok]
        dist = np.maximum(np.maximum(s - x, x - e), 0)
        i = int(np.argmin(dist)); return float(s[i]), float(e[i])
    def body_z(self, y):
        r = np.where(self.mask[int(round(y)), 495:760])[0] + 495
        return ZL - float(r.max()), ZL - float(r.min())     # (z de trás, z da frente)
    def filled(self, erase=None, wipe=None):
        """Folha com as cores estendidas para fora da silhueta (sem borda preta nas costuras)."""
        m = ndimage.binary_erosion(ndimage.binary_fill_holes(self.a.max(2) > 13), iterations=2)
        idx = ndimage.distance_transform_edt(~m, return_distances=False, return_indices=True)
        a = self.a[idx[0], idx[1]]
        if erase:                                            # peças que viraram volume (óculos): apaga a pintura com a pele em volta
            box, lines, w = erase; im = Image.new('L', self.img.size); d = ImageDraw.Draw(im)
            for q in lines: d.line(q, fill=255, width=w)
            hole = np.asarray(im) > 0; c = a.astype(int); skin = (c[..., 0] > 120) & (c[..., 0] > c[..., 2] + 14) & ~hole; keep = np.zeros_like(skin); keep[box[1]:box[3], box[0]:box[2]] = 1
            idx = ndimage.distance_transform_edt(~(skin & keep), return_distances=False, return_indices=True); a = np.where(hole[..., None], a[idx[0], idx[1]], a)
        if wipe:                                             # idem para manchas escuras dentro de caixas (orelhas, focinho visto de lado)
            hole = np.zeros(a.shape[:2], bool)
            for x0, y0, x1, y1 in wipe: hole[y0:y1, x0:x1] = a[y0:y1, x0:x1].max(2) < 150
            hole = ndimage.binary_dilation(hole, iterations=4); idx = ndimage.distance_transform_edt(hole | (a.max(2) < 150), return_distances=False, return_indices=True); a = np.where(hole[..., None], a[idx[0], idx[1]], a)
        return Image.fromarray(a)

    def hair_filled(self, pick):
        """Só o cabelo (escolhido pela cor) estendido por toda a cabeça: evita rosto pintado nas mechas."""
        a = self.a.astype(float); m = pick(a[..., 0], a[..., 1], a[..., 2]); m[200:] = False
        l, n = ndimage.label(ndimage.binary_erosion(m, iterations=1)); size = ndimage.sum(m, l, range(n + 1))
        m = (size > 260)[l] & (l > 0)
        idx = ndimage.distance_transform_edt(~m, return_distances=False, return_indices=True)
        return Image.fromarray(self.a[idx[0], idx[1]])

# ------------------------------------------------------------------ malha
class Mesh:
    def __init__(self):
        self.P, self.N, self.UV, self.J, self.W = [], [], [], [], []
        self.swatches = []; self.hair_layer = None; self.joints = {}; self.erase = None; self.wipe = None; self.normal_fn = None
    def swatch(self, rgb):
        if rgb not in self.swatches: self.swatches.append(rgb)
        i = self.swatches.index(rgb)
        n = ATLAS // SW
        return ((i % n + .5) * SW / ATLAS, (SW_Y + (i // n + .5) * SW) / ATLAS_H)
    def tri(self, a, b, c, weight, paint, out=None):
        a, b, c = (np.asarray(v, float) for v in (a, b, c))
        # Y da imagem cresce para baixo: normal calculada já no espaço do modelo
        f = np.array([1, -1, 1])
        n = np.cross((b - a) * f, (c - a) * f); L = np.linalg.norm(n)
        if L < 1e-3: return
        n /= L
        if out is not None and np.dot(n, np.asarray(out) * f) < 0:
            b, c, n = c, b, -n
        uv = paint(self, (a, b, c), n)
        for v, t in zip((a, b, c), uv):
            w = sorted(((k, x) for k, x in weight(v).items() if x > .004), key=lambda q: -q[1])[:4]
            tot = sum(x for _, x in w)
            w += [('hips', 0)] * (4 - len(w))
            self.P.append(((v[0]) * SCALE, (GROUND - v[1]) * SCALE, v[2] * SCALE)); self.N.append(self.normal_fn(v) if self.normal_fn else n)
            self.UV.append(t); self.J.append([JI[k] for k, _ in w]); self.W.append([x / tot for _, x in w])
    def quad(self, a, b, c, d, weight, paint, out=None):
        self.tri(a, b, c, weight, paint, out); self.tri(a, c, d, weight, paint, out)
    def loft(self, rings, weight, paint, cap0=True, cap1=True, inward=False, closed=True):
        rings = [np.asarray(r, float) for r in rings]; k = -1 if inward else 1
        for r0, r1 in zip(rings, rings[1:]):
            c = (r0.mean(0) + r1.mean(0)) / 2; n = len(r0)
            for i in range(n if closed else n - 1):
                j = (i + 1) % n; m = (r0[i] + r0[j] + r1[i] + r1[j]) / 4
                o = (m - c) * k; o[1] = 0 if abs(r0[:, 1].mean() - r1[:, 1].mean()) > 3 else (m - c)[1]
                if i % 2: self.quad(r0[i], r0[j], r1[j], r1[i], weight, paint, o)
                else: self.quad(r0[j], r1[j], r1[i], r0[i], weight, paint, o)
        for r, up, on in ((rings[0], 1, cap0), (rings[-1], -1, cap1)):
            if not on: continue
            c = r.mean(0); o = np.array([0, -1. * up, 0])
            if rings[0][:, 1].mean() > rings[-1][:, 1].mean(): o = -o
            for i in range(len(r)): self.tri(c, r[i], r[(i + 1) % len(r)], weight, paint, o)

# ---- pintura: projeção das vistas da folha ou cor lisa
def head_uv(view, px, py, hair=False):
    cx = [CX - 2.5, ZL, CB - 1, ZR][view]
    k = HEAD_CELL / HEAD_PX
    return ((view * HEAD_CELL + np.clip((px - cx + 100) * k, 2, 510)) / ATLAS,
            ((HAIR_Y0 if hair else HEAD_Y0) + np.clip((py - HEAD_TOP) * k, 2, 510)) / ATLAS_H)
def view_px(view, v): return [CX + v[0], ZL + SIDE1 * v[2], CB - v[0], ZR + v[2]][view]
def project(sides='all', head=False, side_from=0, front_bias=1.0, ymin=None, ymax=None, hair=False, zmax=None, zmin=None, xmax=None, squeeze=None):
    """ymin/ymax: {vista: linha} ou {vista: (z0, y0, z1, y1)} — impede que a peça pegue tinta da peça vizinha."""
    def lim(t, view, p):
        v = t.get(view) if t else None
        return None if v is None else v if not isinstance(v, tuple) else np.interp(p[2], [v[0], v[2]], [v[1], v[3]])
    def f(mesh, tri, n):
        fb = 0 if n[2] >= 0 else 2
        side_ok = sides == 'all' and min(p[1] for p in tri) >= side_from
        bias = front_bias if n[2] >= 0 else 1.0
        view = (1 if n[0] > 0 else 3) if side_ok and abs(n[0]) > abs(n[2]) * bias else fb
        o = []
        for p in tri:
            if squeeze: p = (squeeze(p), p[1], p[2]) if view in (0, 2) else (p[0], p[1], getattr(squeeze, 'z', lambda p: p[2])(p))
            if xmax is not None: q = xmax(p[1]) if callable(xmax) else xmax; p = (np.clip(p[0], -q, q), p[1], p[2])
            if zmin is not None and view % 2 and p[2] < zmin: p = (p[0], p[1], zmin)
            px, py = view_px(view, p), p[1]
            a, b = lim(ymin, view, p), lim(ymax, view, p)
            if zmax is not None and view == 0: px = CX + p[0] * (1 - .08 * smooth(143, 165, p[1]))
            if zmax is not None and view % 2: px = view_px(view, (0, 0, min(p[2], zmax)))
            if a is not None: py = max(py, a)
            if b is not None: py = min(py, b)
            o.append(head_uv(view, px, py, hair) if head else (px * SHEET_K / ATLAS, py * SHEET_K / ATLAS_H))
        return o
    return f
def solid(*cols):
    """Cor lisa; com várias cores, escolhe pela inclinação da face (sombreado facetado)."""
    def f(mesh, tri, n):
        c = tri[0] + tri[1] + tri[2]
        h = (math.sin(c[0] * 1.7 + c[1] * 2.3 + c[2] * 3.1) + 1) * .5
        t = (n[1] * .5 + .5) * .75 + h * .25
        return [mesh.swatch(cols[min(len(cols) - 1, int(t * len(cols)))])] * 3
    return f

# ---- seções
def oval(y, x0, x1, z0, z1, n=10, e=2.7, tilt=0, phase=0.5):
    """Anel superelíptico na altura y; tilt inclina a borda (frente mais baixa se > 0)."""
    cx, cz, rx, rz = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
    r = []
    for i in range(n):
        t = 2 * math.pi * (i + phase) / n; s, c = math.sin(t), math.cos(t)
        q = (abs(s) ** e + abs(c) ** e) ** (-1 / e)
        r.append((cx + rx * s * q, y + tilt * c * q, cz + rz * c * q))
    return r
def mirror(ring): return [(-x, y, z) for x, y, z in ring]
def both(fn):
    """Peças feitas no lado direito do personagem (X < 0) e espelhadas para o esquerdo."""
    fn('R', lambda r: r); fn('L', mirror)

# ------------------------------------------------------------------ partes compartilhadas
def arms(m, sh, zs, skin_rows, cuff_paint, shoulder_y=219, sleeve_end=484, inner=152, ymin=None, keep=None):
    """zs: {linha: (px frente, px trás)} da manga na vista lateral esquerda."""
    ys = sorted(zs)
    def z_at(y): 
        f = np.interp(y, ys, [zs[k][0] for k in ys]); b = np.interp(y, ys, [zs[k][1] for k in ys])
        return ZL - b, ZL - f
    def one(s, mir):
        rings = []
        rows = [shoulder_y, shoulder_y + 9, 250, 285, 322, 352, 366, 382, 412, 448, sleeve_end]
        for i, y in enumerate(rows):
            x0, x1 = sh.seg(min(y, 474), 100); k = max(0, y - 474) * .25; x0 -= k; x1 -= k
            if y < 318: x1 = inner
            else: x1 = min(x1, inner)
            z0, z1 = z_at(y)
            if i == 0: x0 += 3; x1 -= 4; z0 += 16; z1 -= 16
            rings.append(mir(oval(y, x0 - CX, x1 - CX, z0, z1, 8, 3.2)))
        p = project(front_bias=.9, ymin=ymin, squeeze=keep and squeeze_to(rings, keep))
        m.loft(rings, w_arm(s), p, cap1=False)
        # interior da manga e punho
        last = np.array(rings[-1]); c = last.mean(0); inn = c + (last - c) * .8
        m.loft([last, inn, c + (last - c) * .72 - np.array([0, 16, 0])], w_arm(s), solid(m.dark), cap0=False, cap1=False, inward=True)
        y0, y1 = sleeve_end - 14, skin_rows['cuff_end']
        y0 = sleeve_end - 3; cx0, cx1 = skin_rows['cuff_x']; cx0 += 3; cx1 -= 3; cz0, cz1 = skin_rows['cuff_z']
        cr = [mir(oval(y, cx0 - CX, cx1 - CX, ZL - cz1, ZL - cz0, 8, 3.2)) for y in (y0, y1)]
        m.loft(cr, w_arm(s), cuff_paint, cap0=False)
        hand(m, s, mir, skin_rows)
    both(one)

def squeeze_to(rings, k, kz=.9):
    """Aproxima a tinta do eixo da manga, para ela não pegar a cor da roupa que está ao lado na folha."""
    ys = [r[0][1] for r in rings]; cx = [np.mean([p[0] for p in r]) for r in rings]
    f = lambda p: np.interp(p[1], ys, cx) * (1 - k) + p[0] * k; cz = [np.mean([p[2] for p in r]) for r in rings]
    f.z = lambda p: np.interp(p[1], ys, cz) * (1 - kz) + p[2] * kz
    return f

def hand(m, s, mir, R):
    """Mão relaxada: palma, quatro dedos dobrados e polegar, como na folha."""
    w = rigid(f'hand{s}'); p = solid(*m.skin)
    zf, zb = ZL - R['hand_z'][0], ZL - R['hand_z'][1]; ox = R.get('hand_dx', 0)
    X = lambda px: px + ox - CX
    y0 = R['cuff_end'] - 4
    palm = [oval(y0, X(71), X(106), zb + 5, zf - 6, 8, 3), oval(y0 + 20, X(69), X(104), zb + 1, zf - 2, 8, 3.2),
            oval(y0 + 40, X(69), X(92), zb, zf - 3, 8, 3.4)]
    m.loft([mir(r) for r in palm], w, p)
    step = (zf - zb - 4) / 4
    for i in range(4):
        a, b = zb + 1 + i * step, zb + 1 + (i + 1) * step - .8; L = [0, 3, 4, 1][i]
        f = [oval(y0 + 38, X(69), X(86), a, b, 6, 3), oval(y0 + 55 + L, X(75), X(90), a, b, 6, 3),
             oval(y0 + 70 + L, X(88), X(100), a + 1, b - 1, 6, 3)]
        m.loft([mir(r) for r in f], w, p)
    t = [oval(y0 + 12, X(92), X(107), zf - 24, zf - 2, 6, 3), oval(y0 + 32, X(95), X(108), zf - 15, zf + 1, 6, 3),
         oval(y0 + 46, X(94), X(105), zf - 12, zf - 1, 6, 3)]
    m.loft([mir(r) for r in t], w, p)

def legs(m, sh, rows, side_from=565, over=None, cap=True, inside=True, keep=None, ymin=None):
    def one(s, mir):
        rings = []
        for y in rows:
            yy = max(y, 530)
            x0, x1 = sh.seg(yy, 160 if yy < 850 else 140)
            if y < 530: x0 += (530 - y) * .16; x1 = CX + 1
            z0, z1 = sh.body_z(max(y, 503))
            if over and y in over: x0, x1, z0, z1 = over[y]
            rings.append(mir(oval(y, x0 - CX, x1 - CX, z0, z1, 10, 2.7)))
        m.loft(rings, w_leg(s), project(side_from=side_from, ymin=ymin or {0: 503, 1: 503, 2: 506, 3: 503}, squeeze=keep and squeeze_to(rings, keep)), cap1=False)
        if inside:
            last = np.array(rings[-1]); c = last.mean(0); inn = c + (last - c) * .85
            m.loft([last, inn, c + (last - c) * .7 - np.array([0, 18, 0])], w_leg(s), solid(m.dark), cap0=False, cap1=False, inward=True)
    both(one)

def hip_block(m, sh):
    z0, z1 = sh.body_z(503); r = [oval(y, -h, h, z0 * k, z1 * k, 14, 2.6) for y, h, k in ((476, 82, .97), (508, 82, .97), (524, 56, .7))]
    m.loft(r, lambda p: {'hips': 1}, project('fb', ymin={0: 503, 2: 506}, ymax={0: 512, 2: 514}))

def torso(m, sh, rows, top, n=14, paint=None, weight=w_torso):
    rings = [oval(*t, n, 2.5) for t in top]
    for y in rows:
        x0, x1 = sh.seg(y, 225); hw = min(CX - x0, x1 - CX)
        z0, z1 = sh.body_z(y); rings.append(oval(y, -hw, hw, z0, z1, n, 2.9))
    m.loft(rings, weight, paint or project('fb'), cap1=False)
    last = np.array(rings[-1]); c = last.mean(0); inn = c + (last - c) * .93
    m.loft([last, inn, c + (last - c) * .8 - np.array([0, 20, 0])], weight, solid(m.dark), cap0=False, cap1=False, inward=True)

def collar(m, rings, paint, inner_col, rim, depth=22, thick=.88, n=14):
    """rings: (y, meia largura, z trás, z frente, inclinação) de baixo para cima."""
    R = [oval(y, -h, h, zb, zf, n, 2.5, tilt) for y, h, zb, zf, tilt in rings]
    w = lambda p: {'chest': .75, 'neck': .25}
    m.loft(R, w, paint, cap0=False, cap1=False)
    top = np.array(R[-1]); c = top.mean(0); inn = c + (top - c) * np.array([thick, 1, thick])
    m.loft([top, inn], w, solid(rim), cap0=False, cap1=False)
    low = inn + np.array([0, depth, 0]); low = c + (low - c) * np.array([.92, 1, .92]); low[:, 1] = inn[:, 1] + depth
    m.loft([inn, low], w, solid(inner_col), cap0=False, cap1=False, inward=True)

def head(m, H, skin, skin_d, ymax=None, bias=2.4, **kw):
    """H: linhas (y, meia largura, z da frente, z de trás, saliência do centro)."""
    rings = []
    for y, w, zf, zb, nose in H:
        half = [(9, zf - nose), (w * .62, zf - 9 - w * .06), (w * .93, zf - 27), (w, (zf + zb) / 2 - 4), (w * .8, zb + 13), (w * .36, zb + 1)]
        r = [(0, y, zf)] + [(x, y, z) for x, z in half] + [(0, y, zb)] + [(-x, y, z) for x, z in reversed(half)]
        rings.append(r)
    # rosto com normais arredondadas: a luz não quebra em facetas sobre os olhos e a boca
    def face_n(v):
        q = np.array([v[0] / 52, (118 - v[1]) / 95, (v[2] + 14) / 50]); return q / np.linalg.norm(q)
    m.normal_fn = face_n
    m.loft(rings, rigid('head'), project(head=True, front_bias=bias, ymax=ymax, **kw), cap0=True, cap1=True)
    m.normal_fn = None
    y = H[-1][0]
    nk = [oval(yy, -r, r, -30, 22, 8, 2.3) for yy, r in ((y - 16, 25), (215, 27))]
    m.loft(nk, lambda p: {'neck': .6, 'head': .4 * (p[1] < 180), 'chest': .4 * (p[1] >= 180)}, solid(skin_d), cap0=False, cap1=False)

def ears(m, x, y0, y1, z0, z1, out=13):
    def one(s, mir):
        ym = (y0 + y1) / 2; h = (y1 - y0) / 2
        base = [(-x + 3, y0 + 3, z1 - 1), (-x + 3, y0 + 4, z0 + 3), (-x + 3, y1 - 8, z0 + 2), (-x + 3, y1, z1 - 4), (-x + 3, ym + 3, z1 + 1)]
        tip = [(-x - out + 3, y0, z1 - 4), (-x - out, y0 + 3, z0), (-x - out + 2, ym + h * .3, z0), (-x - out * .45, y1 - 2, z1 - 6), (-x - out * .5, ym, z1 - 1)]
        b, t = np.array(mir(base)), np.array(mir(tip)); c = (b.mean(0) + t.mean(0)) / 2; p = project(head=True)
        w = rigid('head')
        for i in range(5):
            j = (i + 1) % 5; mid = (b[i] + b[j] + t[i] + t[j]) / 4; m.quad(b[i], b[j], t[j], t[i], w, p, mid - c)
        k = np.array([-1. if s == 'R' else 1., 0, 0]); tc = t.mean(0) - k * 2
        for i in range(5): m.tri(tc, t[i], t[(i + 1) % 5], w, p, k)
    both(one)

def cap(m, c, r, paint, rows=5, n=14, low=.15, front_cut=None):
    """Calota do couro cabeludo (elipsoide), base dos fios."""
    rings = []
    for i in range(rows + 1):
        a = math.pi / 2 - (math.pi / 2 + low) * (i + .35) / (rows + .35)
        rings.append([(c[0] + r[0] * math.cos(a) * math.sin(t), c[1] - r[1] * math.sin(a), c[2] + r[2] * math.cos(a) * math.cos(t))
                      for t in (2 * math.pi * (k + .5) / n for k in range(n))])
    m.loft(rings, rigid('head'), paint, cap1=False)

def spike(m, base, tip, width, thick, up, paint, bend=(0, 0, 0), mid=.55, mid_w=.8):
    """Mecha facetada: base em losango, meio curvado e ponta."""
    base, tip, bend = np.array(base, float), np.array(tip, float), np.array(bend, float)
    d = tip - base; d /= np.linalg.norm(d); u = np.array(up, float); u -= d * np.dot(u, d); u /= np.linalg.norm(u) + 1e-9
    s = np.cross(d, u); md = base + (tip - base) * mid + bend
    A = [base + s * width, base + u * thick, base - s * width, base - u * thick]
    B = [md + s * width * mid_w, md + u * thick * mid_w * 1.15, md - s * width * mid_w, md - u * thick * mid_w]
    w = rigid('head')
    for i in range(4):
        j = (i + 1) % 4
        o = (A[i] + A[j]) / 2 - base; m.quad(A[i], A[j], B[j], B[i], w, paint, o)
        o = (B[i] + B[j]) / 2 - md; m.tri(B[i], B[j], tip, w, paint, o)

def spikes_radial(m, rows, c, skull, paint, seed=1, jit=6):
    """rows: (elevação°, quantidade, raio da ponta, largura, espessura, curva p/ cima, fase, azimute mín.)."""
    rnd = np.random.RandomState(seed)
    for el, n, rad, wd, th, lift, ph, az0 in rows:
        for i in range(n):
            az = 360 * (i + ph) / n; az = (az + 180) % 360 - 180
            if abs(az) < az0: continue
            e = math.radians(el + rnd.uniform(-jit, jit)); a = math.radians(az + rnd.uniform(-jit, jit))
            d = np.array([math.cos(e) * math.sin(a), -math.sin(e), math.cos(e) * math.cos(a)])
            b = np.array(c) + d * np.array(skull) * .88
            L = rad * rnd.uniform(.9, 1.06)
            tip = np.array(c) + d * np.array([L, L, L]) + np.array([0, -lift, 0])
            spike(m, b, tip, wd * rnd.uniform(.9, 1.1), th, d + np.array([0, -.4, 0]), paint, bend=np.array([0, lift * .45, 0]) + d * 2, mid=.5)

def golden(n, el0, el1):
    """n direções bem espalhadas entre duas elevações, sem formar fileiras."""
    a, b = math.sin(math.radians(el0)), math.sin(math.radians(el1)); g = math.pi * (3 - math.sqrt(5)); o = []
    for i in range(n):
        s = a + (b - a) * (i + .5) / n; o.append((math.degrees(math.asin(s)), math.degrees(i * g) % 360 - 180))
    return o
def crown(m, n, el0, el1, c, skull, rad, width, thick, paint, seed, lift=4, skip=None, var=.1):
    rnd = np.random.RandomState(seed); c, skull = np.array(c, float), np.array(skull, float)
    for el, az in golden(n, el0, el1):
        if skip and skip(el, az): continue
        e, a = math.radians(el), math.radians(az); d = np.array([math.cos(e) * math.sin(a), -math.sin(e), math.cos(e) * math.cos(a)])
        L = rad(el, az) if callable(rad) else rad; L *= rnd.uniform(1 - var, 1 + var * .6); lf = lift * math.cos(e) * rnd.uniform(.3, 1.6)
        b = c + d * skull * .86; tip = c + d * L + np.array([rnd.uniform(-5, 5), -lf, rnd.uniform(-5, 5)])
        spike(m, b, tip, width * rnd.uniform(.88, 1.12), thick, d + np.array([0, -.6, 0]), paint, bend=np.array([0, lf * .5, 0]) + d * 2, mid=.46, mid_w=.84)

def shoe(m, sole_paint, upper_paint, sole_y, foot, levels, top_ring):
    """foot: contorno da sola (lado direito); levels: (y, z máx. do bico, encolhimento)."""
    def one(s, mir):
        w = rigid(f'foot{s}')
        F = np.array([(-x, 0, z) for x, z in foot], float); c = F.mean(0)
        zs = F[:, 2]; lo, hi = zs.min(), zs.max(); iz = int(np.argmin(zs)); fr = int(np.argmax(zs))
        idx = [(iz + k) % len(F) for k in range(len(F))]; cut_i = idx.index(fr)
        A, B = F[idx[1:cut_i + 1]], F[[idx[0]] + idx[:cut_i - 1:-1]]       # contornos interno e externo
        side = lambda P, z: np.interp(z, P[np.argsort(P[:, 2])][:, 2], P[np.argsort(P[:, 2])][:, 0])
        def ring(y, zmax, k):
            r = F.copy(); nz = lo + (zs - lo) * (min(zmax, hi) - lo) / (hi - lo)
            a0, b0, a1, b1 = side(A, zs), side(B, zs), side(A, nz), side(B, nz); d = np.where(abs(b0 - a0) < 1, 1, b0 - a0)
            r[:, 0] = np.where(abs(b0 - a0) < 1, (a1 + b1) / 2, a1 + (F[:, 0] - a0) / d * (b1 - a1)); r[:, 2] = nz
            cc = r.mean(0); r = cc + (r - cc) * np.array([k, 0, k]); r[:, 1] = y
            return mir([tuple(v) for v in r])
        m.loft([ring(sole_y, 999, 1.0), ring(997.5, 999, 1.0)], w, sole_paint)
        rs = [ring(y, z, k) for y, z, k in levels]
        t = np.array(top_ring_fit(top_ring, F)); rs.append(mir([tuple(v) for v in t]))
        m.loft(list(reversed(rs)), lambda p: {f'foot{s}': 1.0}, upper_paint, cap1=False)
    both(one)
def top_ring_fit(tr, F):
    y, x0, x1, z0, z1, tilt = tr; c = F.mean(0); out = []
    for v in F:
        d = v - c; a = math.atan2(d[0], d[2]); s, k = math.sin(a), math.cos(a); q = (abs(s) ** 3 + abs(k) ** 3) ** (-1 / 3)
        out.append((-(x0 + x1) / 2 + (x1 - x0) / 2 * s * q, y + tilt * k * q, (z0 + z1) / 2 + (z1 - z0) / 2 * k * q))
    return out

FOOT = [(47, -52), (58, -63), (98, -63), (110, -50), (122, -8), (150, 28), (157, 56), (146, 80), (112, 86), (78, 70), (58, 34), (49, -5)]
SKIN = {1: ((198, 156, 150), (216, 178, 168), (227, 192, 183)), 2: ((192, 138, 121), (212, 165, 146), (224, 179, 161)),
        3: ((184, 150, 135), (208, 176, 159), (219, 189, 172)), 4: ((198, 150, 134), (217, 178, 160), (226, 190, 172))}
HAIR = {1: ((174, 159, 195), (193, 180, 212), (205, 192, 220), (213, 201, 226), (221, 210, 234)),
        2: ((158, 87, 93), (172, 102, 106), (183, 114, 116), (192, 122, 123), (199, 131, 131)),
        3: ((25, 22, 40), (31, 28, 47), (35, 31, 52), (40, 36, 58), (46, 42, 65))}
SKIN_ROWS = {
    1: dict(cuff_end=505, cuff_x=(58, 115), cuff_z=(575, 637), hand_z=(577, 629)),
    2: dict(cuff_end=503, cuff_x=(59, 113), cuff_z=(581, 640), hand_z=(579, 630)),
    3: dict(cuff_end=505, cuff_x=(66, 124), cuff_z=(576, 638), hand_z=(577, 630), hand_dx=3),
    4: dict(cuff_end=506, cuff_x=(68, 114), cuff_z=(592, 641), hand_z=(589, 636), hand_dx=-1),
}

# ------------------------------------------------------------------ personagens
def character01(m, sh):
    m.dark = (16, 12, 20); m.skin = SKIN[1]
    P = project
    torso(m, sh, [322, 352, 382, 412, 446, 474, 496],
          [(203, -50, 50, -44, 36), (212, -84, 84, -46, 34), (219, -101, 101, -46, 24), (232, -92, 92, -52, 40), (262, -84, 84, -56, 48), (295, -77, 77, -53, 53)], paint=P('fb', ymin={0: 212, 2: 213}))
    hip_block(m, sh)
    arms(m, sh, {217: (598, 660), 250: (595, 664), 300: (598, 663), 352: (601, 662), 366: (599, 663), 412: (590, 660), 484: (571, 648)}, SKIN_ROWS[1], solid((30, 20, 36), (36, 26, 42)), ymin={0: 214, 2: 216})
    legs(m, sh, [482, 512, 545, 600, 655, 692, 712, 745, 790, 835, 862, 884, 906, 924, 944],
         over={906: (86, 187, -66, 24), 924: (93, 178, -64, 26), 944: (92, 178, -62, 24)}, side_from=590)
    shoe(m, P(), P(), 979, FOOT, [(979, 82, .97), (966, 78, .95), (955, 52, .92)], (936, 58, 118, -60, 14, 4))
    collar(m, [(216, 60, -46, 47, 4), (206, 56, -44, 46, 5), (190, 55, -43, 48, 7), (174, 57, -46, 52, 9)], P('all', front_bias=1.8, ymin={0: 177, 1: (-44, 170, 51, 194), 3: (-44, 170, 51, 194), 2: 170}), (30, 22, 36), (40, 29, 47))
    head(m, [(70, 40, 40, -40, 2), (104, 43, 47, -44, 3), (128, 42, 47, -44, 3), (137, 40, 47, -42, 3.5), (146, 38, 52, -40, 7), (152, 35, 49, -37, 4), (160, 28, 46, -34, 3), (167, 21, 43, -31, 4), (174, 13, 38, -24, 4)], (236, 196, 180), (186, 142, 134), ymax={0: 169, 1: (0, 157, 40, 174), 3: (0, 157, 40, 174)}, zmax=24)
    ears(m, 40, 121, 150, -17, -2)
    # venda
    band = []
    for y0, g in ((99, -1), (101, 2.5), (128, 2.5), (131, -1)):
        r = []
        for x, yy, z in oval(y0, -46 - g, 46 + g, -45 - g, 51 + g, 14, 2.5): r.append((x, yy + np.interp(z, [-45, 0, 50], [9, 1, 1.5]), z))
        band.append(r)
    m.loft(band, rigid('head'), solid((30, 23, 32), (36, 28, 39), (43, 34, 46)), cap0=False, cap1=False)
    hair = solid(*HAIR[1])
    cap(m, (0, 98, 2), (47, 52, 50), hair, low=-.02)
    C, K = (0, 100, 2), (47, 52, 49)
    crown(m, 46, 4, 90, C, K, 82, 18, 10, hair, 4, lift=9)
    spikes_radial(m, [(4, 12, 70, 14, 8, -8, .5, 0)], C, K, hair, 5)

def character02(m, sh):
    m.dark = (18, 14, 22); m.skin = SKIN[2]
    P = project
    torso(m, sh, [322, 352, 382, 412, 446, 474, 493],
          [(203, -50, 50, -46, 36), (212, -84, 84, -50, 36), (219, -101, 101, -48, 24), (232, -92, 92, -56, 42), (262, -84, 84, -55, 49), (295, -77, 77, -54, 56)], paint=P('fb', ymin={0: 226, 2: 246}))
    hip_block(m, sh)
    arms(m, sh, {217: (598, 658), 250: (594, 664), 300: (599, 664), 352: (604, 661), 366: (603, 663), 412: (596, 660), 484: (579, 646)}, SKIN_ROWS[2], solid((124, 34, 46), (156, 44, 57)), ymin={0: 222, 2: 248, 1: (-50, 248, -38, 222), 3: (-50, 248, -38, 222)})
    legs(m, sh, [482, 512, 545, 600, 655, 692, 712, 745, 790, 830, 853], side_from=590,
         over={853: (94, 198, -64, 32)})
    legs(m, sh, [800, 830, 860, 905], side_from=0, inside=False, over={800: (124, 168, -41, 4), 830: (124, 168, -41, 4), 905: (122, 162, -40, 0)})
    shoe(m, P(), P(), 976, FOOT, [(977, 82, .98), (962, 80, .96), (950, 54, .92), (930, 28, .9), (915, 16, .88)], (893, 55, 117, -56, 11, 0))
    # gola dupla vermelha, mais caída atrás
    collar(m, [(232, 60, -66, 38, -10), (222, 73, -72, 44, -10), (204, 74, -72, 50, -1), (194, 69, -65, 48, 3), (184, 66, -66, 48, 6), (172, 65, -68, 48, 9)], P('all', front_bias=1.8, ymin={0: 186, 1: (-69, 175, 48, 193), 3: (-69, 175, 48, 193), 2: 176}), (96, 18, 32), (140, 34, 50), thick=.84)
    head(m, [(70, 42, 42, -42, 2), (98, 46, 46, -48, 3), (116, 46, 47, -46, 3), (130, 44, 46, -42, 3), (139, 41, 52, -39, 8), (146, 39, 49, -36, 4), (154, 34, 46, -33, 3), (163, 26, 45, -30, 4), (173, 14, 39, -24, 4)], (222, 164, 134), (164, 110, 92), ymax={0: 172}, zmax=26)
    ears(m, 42, 109, 144, -18, 2, 14)
    hair = solid(*HAIR[2])
    K = np.array([56, 56, 58.]); C = np.array([0, 85, -4.])
    cap(m, C, K * .97, hair, low=.0)
    rnd = np.random.RandomState(3)
    def surf(el, a, k):
        e = math.radians(el); return C + np.array([math.cos(e) * math.sin(a), -math.sin(e), math.cos(e) * math.cos(a)]) * K * k
    # tufos em folha espalhados em espiral, deitados sobre a cabeça e com a ponta levantada
    for el, az in golden(78, -34, 88):
        a = math.radians(az); c = math.cos(a)
        if el < 4 and c > .42 or el < -16 and c > -.2: continue
        k = rnd.uniform(1.22, 1.38) if el > -8 else 1.14; ln = 27; te = el + rnd.uniform(-4, 4)
        if c > .42 and el < 26: k = 1.16
        b, md, tip = surf(te + ln, a, .95), surf(te + ln * .5, a, 1.09), surf(te + 3, a + rnd.uniform(-.1, .1), k)
        spike(m, b, tip, 18 * rnd.uniform(.9, 1.15), 9, md - C, hair, bend=md - (b + (tip - b) * .5), mid=.5, mid_w=1.0)
    spike(m, C + np.array([0, -52, 6]), C + np.array([4, -66, 14]), 15, 9, (0, -1, 0), hair)

def character03(m, sh):
    m.dark = (14, 12, 24); m.skin = SKIN[3]
    P = project
    torso(m, sh, [322, 352, 382, 412, 446, 474, 495],
          [(205, -50, 50, -50, 32), (217, -78, 78, -54, 32), (227, -101, 101, -50, 20), (240, -92, 92, -58, 36), (264, -84, 84, -64, 42), (295, -77, 77, -62, 47)], paint=P('fb', ymin={0: 226, 2: 216}))
    hip_block(m, sh)
    arms(m, sh, {217: (604, 662), 250: (600, 670), 300: (601, 670), 352: (604, 668), 366: (602, 669), 412: (593, 664), 486: (575, 648)}, SKIN_ROWS[3], solid((27, 23, 38), (33, 28, 45)), ymin={0: 228, 2: 228}, shoulder_y=226, sleeve_end=486)
    legs(m, sh, [482, 512, 545, 600, 655, 692, 712, 745, 790, 835, 865], side_from=590, over={865: (96, 200, -64, 34)})
    legs(m, sh, [800, 835, 865, 912], side_from=0, inside=False, over={800: (119, 161, -42, 2), 835: (119, 161, -42, 2), 865: (119, 160, -42, 2), 912: (120, 159, -41, 2)})
    shoe(m, P(), P(), 973, FOOT, [(973, 80, .96), (960, 74, .93), (948, 44, .9), (930, 22, .88)], (900, 58, 114, -54, 14, -3))
    collar(m, [(222, 60, -52, 43, 6), (212, 57, -52, 42, 6), (194, 58, -53, 40, 8), (177, 62, -56, 43, 9)], P('all', front_bias=1.8, ymin={0: 184, 1: (-57, 174, 41, 196), 3: (-57, 174, 41, 196), 2: 178}), (24, 20, 38), (40, 35, 56), thick=.88)
    head(m, [(70, 42, 40, -44, 2), (104, 44, 45, -48, 3), (122, 42, 46, -48, 3), (138, 39, 45, -46, 3), (146, 37, 50, -44, 8), (153, 34, 47, -42, 4), (161, 30, 43, -38, 3), (170, 23, 41, -34, 4), (179, 14, 36, -26, 4)], (226, 186, 166), (170, 128, 118), ymax={0: 178}, zmax=16)
    ears(m, 40, 124, 158, -19, -2, 13)
    hair = solid(*HAIR[3])
    cap(m, (0, 92, -4), (50, 46, 52), hair, low=.1)
    C, K = (0, 96, -4), (48, 46, 50)
    lying = lambda el, az: abs(az) < 46 and el < 34 or abs(az) < 80 and el < -6
    crown(m, 50, -30, 90, C, K, lambda el, az: 82 if el < -16 else 99 - max(0, el - 40) * .28, 18, 10, hair, 7, lift=6, skip=lying, var=.08)
    # franja: mechas que saem do topo e deitam sobre a testa
    for x, y, w, z in ((-50, 142, 11, 34), (-41, 124, 13, 46), (-27, 132, 13, 51), (-12, 119, 14, 54), (0, 136, 10, 55), (12, 121, 13, 54), (25, 131, 13, 51), (38, 122, 13, 47), (49, 140, 11, 35),
                       (-34, 98, 17, 58), (-8, 92, 18, 63), (20, 95, 18, 61), (42, 92, 16, 50), (-56, 96, 15, 44), (60, 100, 15, 38)):
        up = 50 if y < 110 else 62; b = np.array([x * .5, up, 18 if up == 50 else 28.]); t = np.array([x, y, z]); md = (b + t) / 2
        spike(m, b, t, w, 6, (x * .012, -.25, 1), hair, bend=(x * .16, -3, 10), mid=.52, mid_w=1.0)
    for x in (-34, -14, 10, 32):
        spike(m, (x * .8, 120, -46), (x, 152 + (x % 3) * 3, -56), 13, 6, (0, 0, -1), hair, bend=(0, 0, -3))

def character04(m, sh):
    m.dark = (16, 13, 24); m.skin = SKIN[4]
    P = project
    # jaqueta curta
    torso(m, sh, [322, 345, 361],
          [(208, -34, 34, -36, 24), (215, -66, 66, -42, 26), (222, -86, 86, -38, 18), (234, -84, 84, -48, 38), (258, -78, 78, -53, 56), (285, -71, 71, -48, 71), (300, -69, 69, -44, 70)], n=16, paint=P('fb', ymin={0: 222, 2: 214}))
    arms(m, sh, {217: (598, 656), 250: (592, 662), 300: (598, 656), 352: (604, 654), 366: (603, 656), 412: (599, 655), 490: (586, 649)}, SKIN_ROWS[4], solid((188, 180, 192), (212, 206, 214)), ymin={0: 224, 2: 226}, shoulder_y=221, sleeve_end=491, inner=162)
    belt = [oval(y, -h, h, z0, z1, 16, 2.6) for y, h, z0, z1 in ((352, 49, -40, 50), (365, 51, -40, 53), (389, 52, -41, 53), (396, 52, -41, 52))]
    m.loft(belt, w_torso, P('fb'), cap0=False, cap1=False)
    # fivela
    b = [[(-14, y, z), (15, y, z), (15, y, z + 4), (-14, y, z + 4)] for y, z in ((363, 53), (389, 53))]
    m.loft(b, w_torso, P('fb'))
    # saia pregueada
    rings = []
    N = 32
    for y in (390, 402, 430, 470, 515, 560, 610, 650, 678):
        x0, x1 = sh.seg(min(max(y, 402), 668), 225); hw = (x1 - x0) / 2; z0, z1 = sh.body_z(max(y, 402))
        if y < 402: hw *= .95; z0 *= .95; z1 *= .95
        k = np.interp(y, [390, 678], [.0, .075]); r = oval(y, -hw, hw, z0, z1, N, 2.25, phase=0)
        cz = (z0 + z1) / 2
        rings.append([(x * (1 - k * (i % 4 == 2)), yy, cz + (z - cz) * (1 - k * (i % 4 == 2))) for i, (x, yy, z) in enumerate(r)])
    m.loft(rings, w_skirt, P(side_from=590), cap1=False)
    last = np.array(rings[-1]); c = last.mean(0)
    m.loft([last, c + (last - c) * .96, c + (last - c) * .86 - np.array([0, 24, 0])], w_skirt, solid((22, 18, 34)), cap0=False, cap1=False, inward=True)
    # pernas (meia-calça)
    def zz(y): return sh.body_z(y)
    ov = {y: (x0, x1, *z) for y, x0, x1, z in ((482, 140, 222, (-34, 40)), (560, 136, 214, (-36, 40)), (640, 136, 200, (-30, 40)))}
    ov[938] = (116, 151, -35, 5)
    legs(m, sh, [482, 560, 640, 692, 720, 750, 785, 830, 880, 915, 938], side_from=690, over=ov, inside=False)
    foot4 = [(68, -40), (75, -47), (102, -47), (111, -38), (120, -5), (136, 28), (140, 55), (131, 78), (110, 86), (88, 76), (76, 40), (70, 0)]
    shoe(m, P(), P(), 985, foot4, [(985, 84, .97), (970, 74, .94), (957, 40, .92)], (937, 72, 112, -45, 10, 6))
    collar(m, [(220, 35, -34, 32, 4), (212, 32, -31, 32, 6), (193, 31, -29, 32, 5)], P('all', front_bias=1.8, ymin={0: 200, 1: (-29, 191, 33, 201), 3: (-29, 191, 33, 201), 2: 193}), (30, 26, 44), (38, 33, 54), thick=.9, depth=12)
    collar(m, [(200, 28, -26, 29, 5), (187, 28, -26, 30, 5)], solid((214, 210, 226)), (180, 176, 196), (226, 222, 232), thick=.85, depth=14)
    head(m, [(60, 38, 40, -40, 2), (96, 43, 47, -44, 3), (116, 42, 48, -44, 3), (132, 41, 46, -42, 3), (142, 38, 51, -39, 7), (149, 37, 54, -36, 9), (156, 34, 49, -33, 4), (166, 29, 47, -30, 3), (176, 21, 43, -27, 4), (184, 11, 37, -22, 4)], (240, 200, 180), (178, 132, 118), ymax={0: 184}, zmax=30)
    ears(m, 41, 118, 152, -17, 0, 11)
    bob(m)

def shell(m, cols, Y, RX, RF, RB, p, dark, dz=-1, y_max=180, top=28, inset=60):
    """Casca de cabelo facetada. cols: (ângulo em graus, 0 = frente, + = esquerda do personagem; linha onde a mecha termina)."""
    def at(a, y, inset=0):
        t = math.radians(a); s, c = math.sin(t), math.cos(t); yy = min(y, y_max)
        rx = np.interp(yy, Y, RX) - inset; rz = (np.interp(yy, Y, RF) if c > 0 else np.interp(yy, Y, RB)) - inset
        q = (abs(s) ** 2.3 + abs(c) ** 2.3) ** (-1 / 2.3)
        return np.array([rx * s * q, y, rz * c * q + dz])
    w = rigid('head')
    for (a0, e0), (a1, e1) in zip(cols, cols[1:]):
        am = (a0 + a1) / 2; prev = None
        for t in (0, .06, .16, .3, .46, .64, .82, 1):
            q0, q1 = at(a0, top + (e0 - top) * t), at(a1, top + (e1 - top) * t)
            if prev is not None:
                o = (q0 + q1 + prev[0] + prev[1]) / 4 - np.array([0, 105, 0]); 
                m.quad(prev[0], prev[1], q1, q0, w, p, o)
            prev = (q0, q1)
        # espessura na barra: face interna mais escura
        i0, i1 = at(a0, e0 - 3, 7), at(a1, e1 - 3, 7); u0, u1 = at(a0, max(50, e0 - inset), 5), at(a1, max(50, e1 - inset), 5)
        if abs(a1 - a0) > 2:
            m.quad(prev[0], prev[1], i1, i0, w, dark, (0, 1, 0)); m.quad(i0, i1, u1, u0, w, dark, -(i0 + i1) / 2 * np.array([1, 0, 1]))
    return at

def bob(m):
    """Cabelo chanel: casca facetada com risca lateral, franja varrida e mechas separadas na barra."""
    # colunas: (ângulo em graus, 0 = frente, + = esquerda do personagem; y final; abertura)
    cols = [(-180, 178), (-162, 181), (-145, 175), (-128, 180), (-112, 174), (-100, 172), (-99.5, 113), (-82, 111), (-81.5, 186), (-66, 192),
            (-50, 184), (-37, 168), (-33, 126), (-22, 111), (-8, 96), (5, 82), (17, 71), (25, 78), (34, 96), (42, 118), (50, 146), (66, 134), (80, 112), (97, 113), (97.5, 172),
            (112, 178), (128, 174), (145, 181), (162, 175), (180, 178)]
    Y = [28, 33, 47, 66, 88, 112, 140, 166, 180]
    RX = [6, 28, 48, 61, 69, 71, 70, 70, 70]; RF = [6, 34, 58, 71, 71, 66, 62, 60, 58]; RB = [6, 30, 48, 58, 64, 67, 69, 71, 72]
    p = project(head=True, front_bias=.8, hair=True); m.hair_layer = lambda r, g, b: (r > 75) & (r > 1.75 * b) & (r > 1.35 * g)
    at = shell(m, cols, Y, RX, RF, RB, p, solid((120, 58, 34), (140, 70, 42)))
    # mechas caindo na barra, como na folha
    for a, y0, y1, wd in ((-72, 160, 193, 7), (-58, 150, 186, 6), (-88, 150, 180, 6), (48, 105, 148, 6), (-150, 160, 186, 8), (-118, 160, 184, 8), (118, 160, 184, 8), (150, 160, 186, 8), (178, 160, 183, 8), (104, 150, 180, 6)):
        b, t = at(a, y0, 1), at(a, y1, -1); m_up = np.array([b[0], 0, b[2]])
        spike(m, b, t, wd, 3, m_up, p, mid=.6, mid_w=1.0)

def sleeve(m, rows, paint=None, w=None, cap0=True, cap1=False, e=3.2, n=8, keep=.84, kz=.9, **kw):
    """Manga por medidas da folha: (linha, x0, x1 na vista de frente, x0, x1 na vista de lado)."""
    def one(s, mir):
        r = [mir(oval(y, x0 - CX, x1 - CX, ZL - b, ZL - a, n, e)) for y, x0, x1, a, b in rows]
        m.loft(r, w(s) if w else w_arm(s), paint or project(front_bias=.9, squeeze=squeeze_to(r, keep, kz), **kw), cap0=cap0, cap1=cap1)
    both(one)

def strand(m, path, widths, thick, paint, w=None):
    """Mecha longa: seções em losango ao longo de um caminho, terminando em ponta."""
    P = [np.array(p, float) for p in path]; R = []
    for i, p in enumerate(P):
        d = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; d /= np.linalg.norm(d)
        s = np.array([1., 0, 0]); s -= d * np.dot(s, d); s /= np.linalg.norm(s); u = np.cross(d, s)
        a, t = widths[i], thick[i]; R.append([p + s * a, p + u * t + s * a * .3, p + u * t * .9 - s * a * .35, p - s * a, p - u * t])
    for r0, r1 in zip(R, R[1:]):
        c = (np.mean(r0, 0) + np.mean(r1, 0)) / 2
        for i in range(5):
            j = (i + 1) % 5; o = (r0[i] + r0[j] + r1[i] + r1[j]) / 4 - c; m.quad(r0[i], r0[j], r1[j], r1[i], w or rigid('head'), paint, o)

def button(m, x, y, z, r, tilt=0):
    """Botão dourado em relevo, com a tinta da própria folha."""
    w = rigid('chest'); g = solid((150, 112, 44), (178, 138, 62), (206, 168, 88)); R = []
    for k, d in ((1, 0), (1, 3), (.7, 5)): R.append([(x + r * k * math.sin(t), y - r * k * math.cos(t), z + d - tilt * math.cos(t)) for t in (2 * math.pi * i / 9 for i in range(9))])
    for r0, r1 in zip(R, R[1:]):
        for i in range(9):
            j = (i + 1) % 9; mid = (np.array(r0[i]) + r0[j]) / 2 - (x, y, z); m.quad(r0[i], r0[j], r1[j], r1[i], w, g, mid + (0, 0, 2))
    for i in range(9): m.tri((x, y, z + 5.5), R[2][i], R[2][(i + 1) % 9], w, project('fb') if CX else g, (0, 0, 1))

FOOT_B = [(66, -58), (76, -67), (104, -67), (117, -52), (126, -10), (150, 28), (159, 56), (150, 80), (118, 87), (94, 74), (76, 36), (68, -5)]
SKIN |= {5: ((196, 156, 142), (222, 186, 170), (236, 204, 190)), 6: ((200, 160, 148), (224, 190, 178), (236, 206, 194)), 7: ((206, 176, 166), (230, 206, 196), (242, 222, 212))}
HAIR |= {5: ((22, 21, 29), (27, 26, 35), (31, 30, 40), (36, 35, 46), (42, 41, 53)),
         6: ((20, 32, 36), (25, 39, 43), (29, 45, 49), (34, 52, 56), (40, 60, 63))}
SKIN_ROWS |= {5: dict(cuff_end=503, cuff_x=(78, 128), cuff_z=(615, 675), hand_z=(616, 664), hand_dx=1),
              6: dict(cuff_end=504, cuff_x=(62, 111), cuff_z=(586, 638), hand_z=(583, 631), hand_dx=-4),
              7: dict(cuff_end=499, cuff_x=(66, 116), cuff_z=(603, 655), hand_z=(598, 648), hand_dx=0)}

def character05(m, sh):
    m.dark = (118, 110, 132); m.skin = SKIN[5]; P = project
    m.joints = {'upperArmR': (-90, 238, -24), 'lowerArmR': (-108, 374, -25), 'handR': (-134, 500, -18)}
    # blusa com a barra fofa
    torso(m, sh, [], [(205, -50, 50, -48, 34), (213, -84, 84, -52, 36), (221, -101, 101, -50, 28), (235, -90, 90, -58, 44), (262, -82, 82, -60, 58), (281, -76, 76, -59, 66), (320, -70, 70, -57, 65), (355, -68, 68, -56, 66), (380, -75, 75, -60, 72), (396, -77, 77, -62, 75), (405, -66, 66, -53, 64)], paint=P('fb', ymin={0: 227, 2: 212}))
    A = [(221, 126, 150, 615, 666), (230, 122, 151, 611, 672), (250, 117, 152, 609, 680), (285, 110, 154, 608, 677), (320, 103, 154, 611, 674), (350, 95, 153, 613, 681), (368, 80, 152, 606, 688),
         (384, 82, 149, 609, 684), (405, 74, 149, 606, 687), (428, 65, 149, 598, 695), (439, 72, 146, 605, 687), (447, 79, 129, 615, 676)]
    sleeve(m, A, keep=.72, ymin={0: 224, 2: 226})
    sleeve(m, [(446, 78, 129, 615, 676), (473, 75, 125, 615, 675)], keep=.35, ymin={0: 452, 1: 452, 2: 456, 3: 456}, ymax={0: 464, 1: 470, 2: 472, 3: 474}, cap0=False, cap1=True)
    sleeve(m, [(470, 82, 109, 627, 661), (486, 80, 106, 626, 660), (500, 74, 107, 622, 661)], solid(*m.skin), cap0=False)
    both(lambda s, mir: hand(m, s, mir, SKIN_ROWS[5]))
    # faixa na cintura, quadril e laço
    m.loft([oval(y, -h, h, a, b, 14, 2.8) for y, h, a, b in ((400, 64, -52, 60), (418, 67, -54, 61))], w_torso, P('fb', xmax=56, ymin={0: 408, 2: 409}, ymax={0: 415, 2: 418}), cap0=False, cap1=False)
    m.loft([oval(y, -h, h, a, b, 14, 2.7) for y, h, a, b in ((416, 65, -53, 59), (440, 73, -55, 60), (474, 81, -55, 60), (506, 84, -54, 58), (524, 58, -40, 44))], w_torso, P('fb', xmax=lambda y: np.interp(y, [416, 440, 480], [54, 61, 70]), ymin={0: 484, 2: 426}, ymax={0: 512, 2: 514}), cap0=False)
    bow = solid((82, 78, 98), (102, 97, 118), (120, 115, 136)); w = lambda p: {'hips': 1}
    for x0, y0, x1, y1, wd in ((-6, 416, -22, 470, 8), (6, 416, 23, 471, 8), (-5, 418, -10, 478, 6), (7, 418, 12, 476, 6)):
        r = [[(x0 + (x1 - x0) * t - k, y0 + (y1 - y0) * t, z), (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z + 4), (x0 + (x1 - x0) * t + k, y0 + (y1 - y0) * t, z), (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z - 2)] for t, k, z in ((0, 3, 62), (.45, wd, 70), (1, wd * .9, 66))]
        m.loft(r, w, bow)
    m.loft([[(x, y, z) for x, z in ((-9 * k, 60), (-7 * k, 71), (7 * k, 71), (9 * k, 60))] for y, k in ((403, .8), (411, 1), (421, .8))], w, bow)
    legs(m, sh, [440, 482, 512, 545, 600, 655, 692, 712, 745, 790, 835, 862, 874, 886, 896, 908], side_from=590, keep=.86,
         over={440: (158, 226, -44, 48), 862: (98, 176, -62, 22), 874: (95, 176, -65, 24), 886: (103, 166, -62, 20), 896: (100, 168, -66, 22), 908: (104, 158, -58, 16)})
    shoe(m, P(), P(), 978, FOOT_B, [(978, 82, .98), (966, 80, .95), (952, 54, .92), (932, 30, .9)], (902, 62, 122, -60, 16, 0))
    collar(m, [(224, 58, -46, 45, 6), (213, 54, -44, 45, 6), (197, 53, -45, 49, 7), (181, 57, -49, 53, 8)], P('all', front_bias=1.8, ymin={0: 184, 1: (-48, 179, 52, 200), 3: (-48, 183, 52, 204), 2: 177}), (150, 142, 166), (206, 199, 214))
    button(m, 46.5, 240, 41, 8.6, 5)
    head(m, [(70, 42, 46, -40, 2), (108, 44, 50, -42, 3), (128, 43, 50, -42, 3), (138, 42, 50, -40, 3.5), (147, 40, 53, -38, 8), (154, 37, 53, -35, 4), (162, 31, 51, -31, 3), (171, 22, 48, -28, 4), (180, 12, 44, -24, 4)], (232, 196, 180), (178, 138, 126), ymax={0: 177, 1: 175, 3: 177}, zmax=24)
    ears(m, 41, 121, 151, -26, -9)
    # cabelo: casca com a pintura da folha e, por cima, tufos que soltam a ponta
    m.hair_layer = lambda r, g, b: (r < 66) & (b > r + 3) & (b < 78) & (r > 14); hair = solid(*HAIR[5]); C, K = (0, 88, 0), (60, 58, 66)
    half = [(0, 135), (6, 114), (11, 118), (17, 88), (24, 89), (31, 112), (36, 101), (42, 121), (46, 113), (51, 143), (56, 126), (61, 139), (66, 122), (72, 143), (79, 125), (86, 140), (93, 116), (101, 121), (109, 113), (117, 127), (125, 142), (131, 133), (139, 161), (146, 150), (153, 170), (161, 158), (169, 173), (175, 160)]
    cols = [(-180, 172)] + [(-a, y) for a, y in reversed(half[1:])] + half + [(180, 172)]
    shell(m, cols, [27, 33, 45, 62, 80, 98, 115, 132, 150, 172], [10, 30, 47, 57, 62, 63, 62, 58, 50, 36], [12, 42, 54, 62, 66, 66, 65, 63, 62, 58], [10, 34, 49, 59, 65, 67, 66, 60, 50, 36], P(head=True, front_bias=1.0, hair=True), solid((17, 16, 23), (22, 21, 29)), dz=0, top=27, inset=46)
    rnd = np.random.RandomState(4)
    for el, n, ph, k, ln, skip in ((60, 5, .3, 1.1, 30, 0), (33, 9, .5, 1.2, 34, 0), (10, 11, .2, 1.31, 38, 40), (-10, 12, .5, 1.3, 36, 84), (-30, 11, .3, 1.2, 34, 108)):
        for i in range(n):
            az = (360 * (i + ph) / n + 180) % 360 - 180 + rnd.uniform(-5, 5)
            if abs(az) < skip: continue
            a = math.radians(az); q = lambda e, r: np.array(C) + np.array([math.cos(math.radians(e)) * math.sin(a), -math.sin(math.radians(e)), math.cos(math.radians(e)) * math.cos(a)]) * K * r
            e = el + rnd.uniform(-5, 5); b, md, tip = q(min(88, e + ln), .97), q(e + ln * .42, 1.07), q(e, k * rnd.uniform(.96, 1.04)); spike(m, b, tip, 13 * rnd.uniform(.9, 1.15), 5, md - C, hair, bend=md - (b + tip) / 2, mid=.5, mid_w=1.0)
    for x, y0, x1, y1, z in ((-3, 34, -9, 22, 4), (6, 34, 12, 24, 8), (0, 36, 3, 25, -10)): spike(m, (x, y0, z), (x1, y1, z + 4), 7, 4, (0, -1, .3), hair)

def character06(m, sh):
    m.dark = (20, 17, 30); m.skin = SKIN[6]; P = project
    torso(m, sh, [], [(203, -36, 36, -34, 24), (210, -66, 66, -42, 28), (216, -92, 92, -38, 20), (232, -82, 82, -50, 42), (262, -69, 69, -53, 74), (285, -66, 66, -50, 73), (310, -61, 61, -44, 69), (345, -57, 57, -39, 68), (370, -66, 66, -43, 69), (381, -63, 63, -40, 69)], n=16, paint=P('fb', ymin={0: 212, 2: 224}))
    arms(m, sh, {216: (606, 664), 250: (607, 671), 300: (607, 662), 352: (608, 657), 366: (604, 659), 412: (601, 653), 488: (582, 641)}, SKIN_ROWS[6], solid((196, 190, 212), (214, 209, 228), (228, 224, 240)), shoulder_y=217, sleeve_end=489, ymin={0: 224, 2: 226}, keep=.86)
    rings, N = [], 32
    for y, h, a, b in ((374, 58, -36, 60), (386, 62, -34, 60), (402, 74, -34, 64), (430, 86, -46, 73), (470, 96, -57, 81), (520, 107, -70, 89), (560, 115, -80, 95), (587, 120, -85, 98)):
        k = np.interp(y, [390, 587], [0, .07]); cz = (a + b) / 2
        rings.append([(x * (1 - k * (i % 4 == 2)), yy, cz + (z - cz) * (1 - k * (i % 4 == 2))) for i, (x, yy, z) in enumerate(oval(y, -h, h, a, b, N, 2.25, phase=0))])
    m.loft(rings, w_skirt, P(side_from=560, squeeze=lambda p: p[0] * .92, ymin={0: 390, 2: 396}, ymax={0: 580, 1: 582, 2: 584, 3: 582}), cap1=False)
    last = np.array(rings[-1]); c = last.mean(0)
    m.loft([last, c + (last - c) * .96, c + (last - c) * .86 - np.array([0, 24, 0])], w_skirt, solid((22, 19, 32)), cap0=False, cap1=False, inward=True)
    ov = {y: (x0, x1, -36, 46) for y, x0, x1 in ((482, 140, 221), (560, 126, 206))}; ov[865] = (106, 141, -37, 5)
    legs(m, sh, [482, 560, 600, 640, 692, 720, 750, 785, 820, 865], side_from=596, over=ov, inside=False)
    foot6 = [(76, -46), (84, -57), (112, -60), (127, -50), (138, -12), (156, 28), (164, 56), (158, 78), (138, 87), (112, 79), (94, 40), (80, 0)]
    shoe(m, P(), P(), 983, foot6, [(983, 84, .97), (966, 80, .95), (954, 52, .92), (936, 26, .88)], (913, 72, 126, -52, 17, 0))
    def boot(s, mir):
        w = rigid(f'foot{s}'); R = lambda y, x0, x1, a, b: mir(oval(y, x0 - CX, x1 - CX, a, b, 10, 2.9))
        m.loft([R(864, 92, 152, -51, 21), (R(890, 95, 147, -49, 19)), R(916, 96, 150, -51, 18)], w, P(ymin={0: 868, 1: 874, 2: 868, 3: 874}), cap1=False)
        t = np.array(R(864, 92, 152, -51, 21)); c = t.mean(0); q = c + (t - c) * .84
        m.loft([t, q, q + np.array([0, 22, 0])], w, solid((26, 23, 30), (40, 36, 46)), cap0=False, cap1=False, inward=True)
        m.loft([R(892, 90, 152, -54, 24), R(911, 90, 152, -54, 24)], w, solid((40, 35, 44), (50, 45, 56), (58, 52, 64)))
        x = 89 - CX; box = lambda y: mir([(x - 4, y, -26), (x + 4, y, -26), (x + 4, y, -12), (x - 4, y, -12)])
        m.loft([box(889), box(914)], w, solid((62, 56, 70), (78, 71, 86)))
    both(boot)
    white = (228, 224, 240)
    collar(m, [(214, 39, -40, 31, 5), (204, 37, -37, 30, 5), (191, 37, -38, 33, 5), (180, 38.5, -40, 35, 5)], P('all', front_bias=1.8, ymin={0: 183, 1: (-40, 181, 35, 192), 3: (-40, 186, 35, 197), 2: 184}), white, white, thick=.88)
    button(m, 44, 223, 27, 8.2, 8)
    head(m, [(62, 38, 45, -36, 2), (104, 42, 51, -40, 3), (126, 41, 51, -40, 3), (138, 40, 50, -38, 3), (147, 38, 53, -36, 8.5), (154, 35, 53, -33, 4), (163, 29, 51, -30, 4), (171, 21, 49, -28, 4), (180, 11, 44, -24, 4)], (240, 204, 190), (184, 146, 136), ymax={0: 175}, bias=7, xmax=lambda y: np.interp(y, [146, 156, 163, 169, 176], [35, 30, 20, 12, 4]))
    ears(m, 40, 116, 147, -23, -6, 12)
    # óculos: aros, ponte e hastes, por cima da pintura do rosto
    G = solid((44, 38, 62), (56, 49, 78), (68, 60, 92)); w = rigid('head')
    def bar(a, b, r):
        a, b = np.array(a, float), np.array(b, float); d = b - a; d /= np.linalg.norm(d); u = np.cross(d, (0, 0, 1.)); u = u / np.linalg.norm(u) if np.linalg.norm(u) > .1 else np.array([0, 1., 0]); v = np.cross(d, u)
        A, B = [[p + (u * x + v * y) * r for x, y in ((1, 1), (1, -1), (-1, -1), (-1, 1))] for p in (a - d * r * .6, b + d * r * .6)]; c = (a + b) / 2
        for i in range(4):
            j = (i + 1) % 4; m.quad(A[i], A[j], B[j], B[i], w, G, (A[i] + A[j] + B[i] + B[j]) / 4 - c)
        m.quad(*A, w, G, -d); m.quad(*B, w, G, d)
    for s in (-1, 1):
        q = [(s * 8.5, 122.5, 55), (s * 41, 118, 40), (s * 38, 135, 41), (s * 11, 135.5, 55)]
        for i in range(4): bar(q[i], q[(i + 1) % 4], 1.7 if i % 2 else 1.5)
        bar((s * 41.5, 120, 40), (s * 45, 123, 20), 1.7); bar((s * 45, 123, 20), (s * 45, 126, -4), 1.6)
    bar((-9, 125, 55.5), (9, 125, 55.5), 1.7)
    m.erase = ((184, 108, 264, 160), [[(180, 119), (217, 122)], [(183, 119), (187, 135), (213, 135), (216, 122)], [(214, 125), (235, 125)], [(233, 122), (264, 117), (262, 134), (234, 135), (232, 122)], [(262, 119), (270, 122)]], 5)
    # cabelo preso: casca lisa, franja, duas mechas longas e rabo alto
    m.hair_layer = lambda r, g, b: (g > r + 6) & (b > r + 6) & (g > 24) & (b < g + 16)
    p = P(head=True, front_bias=.9, hair=True); dk = solid((17, 27, 31), (21, 33, 37)); Y = [34, 38, 50, 66, 90, 112, 140, 165, 180]; RX = [8, 30, 48, 58, 62, 61, 60, 57, 54]; RF = [6, 24, 48, 65, 73, 72, 70, 66, 64]
    front = [(-96, 110), (-92, 156), (-86, 140), (-80, 168), (-74, 152), (-68, 180), (-62, 168), (-57, 104), (-51, 113), (-45, 101), (-38, 113), (-31, 91), (-25, 104), (-18, 86), (-11, 108), (-6, 100), (0, 116), (6, 98), (11, 111), (17, 86), (24, 102), (31, 92), (38, 113), (44, 102), (51, 112), (57, 104), (62, 170), (68, 181), (74, 150), (80, 166), (86, 141), (92, 158), (96, 110)]
    shell(m, front, Y, RX, RF, [6, 26, 42, 53, 58, 57, 50, 40, 30], p, dk, dz=1, top=34, inset=40)
    back = [(96, 110), (106, 112), (116, 122), (124, 142), (132, 157), (140, 150), (148, 163), (157, 150), (167, 158), (174, 150), (180, 160), (186, 150), (193, 158), (203, 150), (212, 163), (220, 150), (228, 157), (236, 142), (244, 122), (254, 112), (264, 110)]
    shell(m, back, Y, [8, 30, 48, 58, 62, 60, 48, 36, 32], RF, [6, 26, 42, 53, 58, 57, 47, 36, 32], p, dk, dz=1, top=34, inset=40)
    hair = solid(*HAIR[6])
    strand(m, [(0, 46, -32), (0, 26, -52), (0, 32, -72), (0, 58, -84), (-1, 100, -90), (-2, 150, -82), (-2, 208, -68)], [8, 19, 24, 25, 21, 14, 1], [8, 13, 14, 14, 12, 9, 1], hair)
    strand(m, [(4, 44, -36), (9, 28, -58), (14, 48, -86), (17, 84, -99), (18, 116, -106), (19, 138, -111)], [6, 12, 14, 12, 8, 1], [6, 10, 11, 9, 6, 1], hair)
    strand(m, [(-4, 44, -36), (-9, 28, -58), (-13, 50, -84), (-15, 100, -97), (-12, 150, -101), (-9, 190, -95)], [6, 12, 14, 13, 9, 1], [6, 10, 11, 9, 7, 1], hair)
    strand(m, [(8, 46, -34), (17, 42, -58), (24, 70, -72), (27, 106, -78), (30, 140, -76)], [5, 9, 11, 9, 1], [5, 8, 8, 6, 1], hair)
    strand(m, [(-8, 46, -34), (-17, 42, -58), (-23, 72, -72), (-23, 116, -80), (-18, 166, -78)], [5, 9, 11, 10, 1], [5, 8, 8, 7, 1], hair)
    m.loft([[(0 + r * math.sin(t), 45 + y - r * .8 * math.cos(t), -34 + z - r * .55 * math.cos(t)) for t in (2 * math.pi * i / 8 for i in range(8))] for r, y, z in ((11, 6, 6), (13, 1, 1), (11, -5, -5))], rigid('head'), solid((60, 50, 78), (78, 66, 98)))

def character07(m, sh):
    m.dark = (14, 12, 22); m.skin = SKIN[7]; P = project
    torso(m, sh, [], [(205, -50, 50, -56, 32), (214, -80, 80, -60, 34), (221, -100, 100, -56, 24), (236, -90, 90, -64, 40), (256, -82, 82, -68, 52), (274, -75, 75, -66, 61), (320, -69, 69, -60, 60), (352, -67, 67, -58, 60), (380, -73, 73, -56, 63), (420, -84, 84, -58, 70), (456, -92, 92, -62, 76), (483, -98, 98, -66, 80)], paint=P('fb', ymin={0: 217, 2: 214}))
    hip_block(m, sh)
    arms(m, sh, {219: (622, 668), 250: (618, 677), 300: (619, 678), 352: (616, 680), 366: (617, 681), 412: (613, 673), 488: (600, 663)}, SKIN_ROWS[7], solid((26, 22, 36), (32, 28, 44)), ymin={0: 226, 2: 228}, shoulder_y=221, sleeve_end=489, keep=.84)
    legs(m, sh, [482, 512, 545, 600, 655, 692, 712, 745, 790, 825, 849], side_from=590, keep=.88, over={849: (90, 183, -68, 26)})
    legs(m, sh, [790, 822, 864], side_from=0, inside=False, over={790: (113, 152, -46, 0), 822: (113, 152, -46, 0), 864: (112, 153, -48, 1)})
    legs(m, sh, [800, 850, 896], side_from=0, inside=False, ymin={0: 866, 1: 868, 2: 876, 3: 886}, over={800: (116, 148, -43, -4), 850: (116, 148, -43, -4), 896: (114, 148, -44, -3)})
    shoe(m, P(), P(), 974, FOOT_B, [(974, 82, .98), (961, 80, .95), (950, 52, .92), (928, 26, .88)], (888, 64, 125, -58, 8, 0))
    # tira de fechamento no cano
    both(lambda s, mir: m.loft([mir(oval(y, 97 - CX, 163 - CX, -62, 13, 10, 3)) for y in (905, 925)], rigid(f'foot{s}'), P(ymin={0: 908, 1: 908, 2: 918, 3: 912}, ymax={0: 917, 1: 924, 2: 926, 3: 928})))
    collar(m, [(214, 58, -60, 37, 8), (206, 55, -58, 39, 8), (194, 58, -63, 44, 6), (185, 53, -60, 46, 6), (170, 59, -63, 52, 5), (152, 66, -67, 57, 5)], P('all', front_bias=1.8, ymin={0: 152, 1: (-67, 148, 57, 160), 3: (-67, 153, 57, 165), 2: 153}), (22, 19, 32), (44, 39, 60), thick=.9, depth=30)
    button(m, 47.5, 229.5, 30, 8.6, 7)
    head(m, [(70, 42, 44, -44, 2), (108, 44, 47, -46, 3), (128, 43, 47, -46, 3), (138, 42, 47, -44, 3.5), (146, 40, 50, -42, 8), (154, 36, 47, -38, 4), (163, 29, 46, -34, 3), (172, 20, 43, -30, 4), (180, 11, 38, -26, 4)], (240, 218, 206), (190, 164, 156), ymax={0: 140, 1: (-40, 137, 50, 145), 3: (-40, 141, 50, 149)}, zmax=22)
    ears(m, 41, 118, 146, -30, -12, 13)
    m.hair_layer = lambda r, g, b: (r > 118) & (r - b < 26) & (r - b > 4) & (r < 226)
    p = P(head=True, front_bias=1.0, hair=True); dk = solid((112, 104, 108), (128, 120, 122))
    m.loft([oval(y, -h, h, a, b, 14, 2.4) for y, h, a, b in ((92, 58, -66, -4), (122, 52, -61, -6), (140, 46, -55, -8), (158, 42, -50, -10))], rigid('head'), solid((112, 104, 110), (124, 116, 121), (136, 128, 132)), cap1=False)
    half = [(0, 130), (7, 112), (11, 119), (17, 86), (24, 104), (30, 119), (35, 104), (43, 132), (50, 114), (58, 134), (65, 112), (74, 127), (81, 110), (88, 138), (95, 113), (103, 121), (110, 111), (119, 123), (126, 112), (136, 125), (143, 113), (152, 131), (159, 117), (169, 135), (175, 118)]
    cols = [(-a, y) for a, y in reversed(half[1:])] + half; cols = [(-180, 131)] + cols + [(180, 131)]
    shell(m, cols, [27, 32, 45, 62, 80, 95, 112, 138], [10, 32, 53, 64, 71, 71, 70, 66], [10, 30, 48, 60, 68, 69, 69, 65], [10, 32, 54, 69, 75, 77, 76, 67], p, dk, dz=0, top=27, inset=44)
    hs = solid((168, 158, 154), (182, 172, 167), (194, 184, 179))
    for x, y, z, wd, b in ((72, 108, -14, 8, (62, 74, -16)), (-72, 112, 4, 8, (-62, 76, 2)), (64, 112, -48, 9, (52, 76, -46)), (-58, 108, -58, 9, (-46, 74, -54)), (20, 122, -78, 10, (16, 82, -72)), (-22, 119, -78, 10, (-18, 80, -72)), (50, 106, 46, 7, (42, 70, 46)), (-52, 104, 42, 7, (-44, 70, 43))):
        spike(m, b, (x, y, z), wd, 5, (b[0], 0, b[2]), hs, mid=.5, mid_w=1.0)

SKIN |= {8: ((22, 19, 31), (29, 26, 40), (38, 34, 50))}
def character08(m, sh):
    """Panda: corpo largo, braços compridos, punhos grandes e pés com dedos. Esqueleto com proporções próprias."""
    m.dark = (16, 14, 24); m.skin = SKIN[8]; P = project
    m.joints = {'hips': (0, 540, 0), 'spine': (0, 462, 0), 'chest': (0, 350, -6), 'neck': (0, 206, -10), 'head': (0, 182, -6),
                'upperArmR': (-112, 240, -26), 'lowerArmR': (-150, 382, -32), 'handR': (-184, 506, 6), 'upperLegR': (-72, 585, -4), 'lowerLegR': (-98, 738, -12), 'footR': (-112, 912, -36)}
    m.wipe = [(150, 38, 207, 98), (260, 38, 320, 98), (930, 48, 982, 104), (1028, 48, 1080, 104), (612, 36, 666, 90), (1346, 44, 1406, 98), (676, 98, 712, 148), (1418, 106, 1452, 156)]
    ink = solid((27, 24, 37), (33, 30, 44), (40, 36, 52)); fur = solid((186, 174, 184), (200, 190, 197), (212, 202, 208))
    def wt(p):
        y = p[1]; a, b = smooth(300, 400, y), smooth(420, 520, y); leg = .45 * smooth(540, 620, y); l = smooth(-60, 60, p[0])
        return {'chest': 1 - a, 'spine': a * (1 - b), 'hips': a * b * (1 - leg), 'upperLegL': a * b * leg * l, 'upperLegR': a * b * leg * (1 - l)}
    # tronco em duas pinturas: a borda de pelos do peito e da barriga vem das vistas de frente e de costas
    T = [(176, 66, -66, 48), (190, 84, -72, 58), (201, 104, -76, 64), (213, 120, -80, 68), (230, 122, -86, 74), (262, 112, -90, 80), (300, 104, -95, 85), (345, 106, -95, 90), (385, 113, -92, 99), (430, 125, -98, 113), (478, 133, -105, 122),
         (526, 134, -111, 114), (560, 126, -100, 101), (592, 102, -80, 80), (612, 62, -52, 54), (622, 20, -20, 22)]
    side = lambda p: p[0] * .9
    m.loft([oval(y, -h, h, a, b, 18, 2.35) for y, h, a, b in T], wt, P('fb', squeeze=side, ymin={0: 186, 2: 200}, ymax={0: 617, 2: 606}))
    # braços
    def warm(s):
        def f(p):
            c = .5 * (1 - smooth(214, 262, p[1])); lo = smooth(352, 412, p[1])
            return {'chest': c, f'upperArm{s}': (1 - c) * (1 - lo), f'lowerArm{s}': (1 - c) * lo}
        return f
    zz = lambda a, b: (2 * ZL - b, 2 * ZL - a)                 # nesta folha a vista de lado aponta para a direita
    A = [(208, 112, 158, 575, 640), (222, 97, 158, 556, 652), (250, 82, 152, 548, 658), (300, 67, 148, 548, 657), (345, 55, 142, 545, 653), (385, 38, 130, 542, 653), (425, 29, 118, 554, 664), (462, 23, 103, 569, 670), (490, 20, 90, 581, 671), (512, 21, 82, 592, 674)]
    sleeve(m, [(y, x0, x1, *zz(a, b)) for y, x0, x1, a, b in A], w=warm, keep=.6, kz=.66)
    def fist(s, mir):
        w = rigid(f'hand{s}'); R = lambda y, x0, x1, a, b, n=10: mir(oval(y, x0 - CX, x1 - CX, a - ZL, b - ZL, n, 2.6))
        body = [R(506, 20, 82, 594, 676), R(526, 19, 80, 595, 688), R(552, 22, 78, 597, 693), R(574, 28, 76, 602, 690), R(588, 36, 72, 608, 684)]
        m.loft(body, w, P(front_bias=1.1, squeeze=squeeze_to(body, .85)))
        for i in range(4):                                     # dedos fechados
            a = 600 + i * 22.5
            m.loft([R(556, 26, 62, a, a + 21, 7), R(578, 26, 74, a, a + 21, 7), R(598 - abs(i - 1.5) * 3, 40, 80, a + 2, a + 19, 7)], w, ink)
        m.loft([R(528, 64, 86, 660, 694, 7), R(552, 66, 90, 656, 697, 7), R(576, 60, 84, 650, 692, 7)], w, ink)
    both(fist)
    # pernas
    def wleg(s):
        def f(p):
            h = .6 * (1 - smooth(560, 640, p[1])); lo = smooth(700, 772, p[1]); return {'hips': h, f'upperLeg{s}': (1 - h) * (1 - lo), f'lowerLeg{s}': (1 - h) * lo}
        return f
    L = [(548, 104, 232, 548, 712), (575, 101, 232, 550, 712), (604, 97, 224, 551, 704), (650, 90, 214, 556, 698), (700, 84, 206, 562, 690), (728, 82, 203, 566, 684), (752, 79, 194, 558, 675), (790, 79, 189, 550, 666), (830, 80, 180, 549, 656), (872, 81, 170, 549, 648), (905, 80, 166, 545, 642), (926, 86, 160, 552, 630)]
    def leg(s, mir):
        r = [mir(oval(y, x0 - CX, x1 - CX, a - ZL, b - ZL, 11, 2.5)) for y, x0, x1, a, b in L]
        m.loft(r, wleg(s), P(squeeze=squeeze_to(r, .86), side_from=630, ymin={0: 600, 1: 625, 2: 604, 3: 632}))
    both(leg)
    foot8 = [(68, -74), (82, -89), (128, -89), (146, -72), (160, -22), (176, 22), (180, 48), (168, 66), (136, 72), (104, 66), (80, 42), (70, 0)]
    shoe(m, ink, P(squeeze=lambda p: p[0] * .985), 974, foot8, [(973, 82, 1.0), (956, 76, .99), (940, 58, .95), (926, 34, .93)], (908, 68, 156, -86, 20, 0))
    def toes(s, mir):
        w = rigid(f'foot{s}')
        for i, (d, zc, r) in enumerate(((94, 63, 15), (117, 70, 15.5), (141, 71, 15.5), (163, 65, 15), (180, 48, 13))):
            m.loft([mir(oval(y, -d - r * k, -d + r * k, zc - 26, zc + 15 * k, 8, 2.3)) for y, k in ((938, .55), (946, .9), (958, 1.04), (970, 1), (975, .82))], w, ink)
    both(toes)
    # cabeça: crânio, focinho, nariz e orelhas
    H = [(62, 12, 30, -4), (67, 32, 46, -22), (78, 52, 60, -32), (92, 60, 68, -40), (110, 65, 75, -50), (130, 71, 79, -60), (149, 77, 79, -70), (161, 79, 76, -69), (173, 72, 71, -70), (184, 60, 62, -66), (194, 46, 50, -56), (206, 34, 40, -46)]
    def face_n(v):
        q = np.array([v[0] / 78, (128 - v[1]) / 80, (v[2] - 2) / 76]); return q / np.linalg.norm(q)
    def ring(y, w, zf, zb):
        half = [(12, zf), (w * .5, zf - 5), (w * .8, zf - 18), (w * .97, zf - 42), (w, (zf + zb) / 2 - 6), (w * .84, zb + 20), (w * .42, zb + 3)]
        return [(0, y, zf)] + [(x, y, z) for x, z in half] + [(0, y, zb)] + [(-x, y, z) for x, z in reversed(half)]
    face = P(head=True, front_bias=2.2, ymax={0: 188, 1: (-60, 178, 60, 192), 2: 188, 3: (-60, 184, 60, 198)}, zmax=48)
    m.normal_fn = face_n; m.loft([ring(*h) for h in H], rigid('head'), face)
    M = [(127, 13, 82), (138, 21, 93), (146, 26, 99), (156, 33, 100), (167, 37, 96), (176, 34, 90), (184, 23, 82), (190, 8, 72)]
    rg = [[(w * math.sin(t), y, 56 + (z - 56) * max(0, math.cos(t)) ** .55) for t in np.linspace(-math.pi / 2, math.pi / 2, 11)] for y, w, z in M]
    m.loft(rg, rigid('head'), P(head=True, front_bias=9, ymax={0: 187}), cap0=False, cap1=False, closed=False)
    m.normal_fn = None
    m.loft([[(x * k, y, z + (3 if abs(x) < 9 else 0)) for x, z in ((-14, 95), (-13, 101), (0, 105), (13, 101), (14, 95), (0, 92))] for y, k in ((144.5, .85), (147, 1), (152, .8), (158, .3))], rigid('head'), solid((34, 31, 44), (46, 42, 57), (60, 55, 72)))
    def ear(s, mir):
        c = np.array([-57., 71, 13]); w = rigid('head'); ax = lambda t: np.array([math.sin(t), -math.cos(t), 0])
        T = [2 * math.pi * i / 11 for i in range(11)]; R = [mir([tuple(c + ax(t) * r + (0, 0, z)) for t in T]) for r, z in ((13, -15), (21, -11), (24.5, -2), (24, 9), (19, 16), (15, 15), (11, 8))]
        for k, (r0, r1) in enumerate(zip(R, R[1:])):
            for i in range(11):
                j = (i + 1) % 11; q = (np.array(r0[i]) + r0[j] + r1[i] + r1[j]) / 4; o = q - np.array(mir([tuple(c)])[0])
                m.quad(r0[i], r0[j], r1[j], r1[i], w, ink if k < 4 else solid((22, 19, 31), (28, 25, 38)), o if k < 4 else (0, 0, 1))
        for r, o, p in ((R[0], (0, 0, -1), ink), (R[-1], (0, 0, 1), solid((24, 21, 34)))):
            k = np.mean(r, 0)
            for i in range(11): m.tri(k, r[i], r[(i + 1) % 11], w, p, o)
    both(ear)
    # gola de pelo no pescoço, com a barra serrilhada
    G = [[(h * math.sin(t), y + dy * math.cos(t) + (0 if k < 2 else (9 if i % 2 else -2)), (a + b) / 2 + (b - a) / 2 * math.cos(t)) for i, t in enumerate(2 * math.pi * (i + .5) / 22 for i in range(22))] for k, (y, dy, h, a, b) in enumerate(((172, 3, 64, -64, 52), (187, 5, 78, -72, 59), (200, 12, 92, -76, 68)))]
    m.loft(G, lambda p: {'neck': .5, 'chest': .3, 'head': .2} if p[1] < 182 else {'chest': .8, 'neck': .2}, fur, cap0=False, cap1=False)
    # rabo
    c = np.array([0., 548, -112]); r = [[tuple(c + np.array([40 * math.sin(a) * math.cos(t), 40 * math.sin(a) * math.sin(t), -27 * math.cos(a)])) for t in (2 * math.pi * i / 10 for i in range(10))] for k, a in enumerate((.35, .8, 1.25, 1.75))]
    w = rigid('hips')
    for r0, r1 in zip(r, r[1:]):
        for i in range(10):
            j = (i + 1) % 10; q = (np.array(r0[i]) + r0[j] + r1[i] + r1[j]) / 4 - c; m.quad(r0[i], r0[j], r1[j], r1[i], w, fur, q)
    for i in range(10): m.tri(c + (0, 0, -28), r[0][i], r[0][(i + 1) % 10], w, fur, (0, 0, -1))

# ------------------------------------------------------------------ saída
def atlas(sh, mesh):
    A = Image.new('RGB', (ATLAS, ATLAS_H), (20, 16, 24)); f = sh.filled(mesh.erase, mesh.wipe); fh = sh.hair_filled(mesh.hair_layer) if mesh.hair_layer else None
    A.paste(f.resize((2048, 1365), Image.LANCZOS), (0, 0))
    for v, cx in enumerate([CX - 2.5, ZL, CB - 1, ZRH or ZR]):
        c = f.crop((int(cx - 100), HEAD_TOP, int(cx - 100) + HEAD_PX, HEAD_TOP + HEAD_PX)).resize((HEAD_CELL,) * 2, Image.LANCZOS)
        A.paste(c.filter(ImageFilter.UnsharpMask(2.2, 110, 2)), (v * HEAD_CELL, HEAD_Y0))
        if fh:
            A.paste(fh.crop((int(cx - 100), HEAD_TOP, int(cx - 100) + HEAD_PX, HEAD_TOP + HEAD_PX)).resize((HEAD_CELL,) * 2, Image.LANCZOS), (v * HEAD_CELL, HAIR_Y0))
    n = ATLAS // SW
    for i, rgb in enumerate(mesh.swatches): A.paste(rgb, (i % n * SW, SW_Y + i // n * SW, (i % n + 1) * SW, SW_Y + (i // n + 1) * SW))
    b = io.BytesIO(); A.save(b, 'JPEG', quality=88, optimize=True); return b.getvalue()

def write_glb(path, name, mesh, tex):
    at = lambda n, p: mesh.joints.get(n) or (mesh.joints[n[:-1]] if n[:-1] in mesh.joints and n[-1] == 'L' else tuple(np.multiply(mesh.joints[n[:-1]], (-1, 1, 1))) if n[:-1] in mesh.joints else p)
    pos = {n: np.array([q[0] * SCALE, (GROUND - q[1]) * SCALE, q[2] * SCALE]) for n, q in ((n, at(n, p)) for n, _, p in JOINTS)}
    P, N, UV = (np.asarray(x, np.float32) for x in (mesh.P, mesh.N, mesh.UV)); J = np.asarray(mesh.J, np.uint8); W = np.asarray(mesh.W, np.float32)
    ibm = np.zeros((len(JOINTS), 16), np.float32)
    for i, (n, _, _) in enumerate(JOINTS): ibm[i] = np.eye(4).reshape(-1); ibm[i][12:15] = -pos[n]
    blob, views, acc = b'', [], []
    def add(data, ct, ty, target=None, mm=False):
        nonlocal blob
        blob += b'\0' * (-len(blob) % 4); v = {'buffer': 0, 'byteOffset': len(blob), 'byteLength': data.nbytes}
        if target: v['target'] = target
        views.append(v); blob += data.tobytes()
        a = {'bufferView': len(views) - 1, 'componentType': ct, 'count': len(data), 'type': ty}
        if mm: a['min'] = data.min(0).tolist(); a['max'] = data.max(0).tolist()
        acc.append(a); return len(acc) - 1
    at = {'POSITION': add(P, 5126, 'VEC3', 34962, True), 'NORMAL': add(N, 5126, 'VEC3', 34962), 'TEXCOORD_0': add(UV, 5126, 'VEC2', 34962),
          'JOINTS_0': add(J, 5121, 'VEC4', 34962), 'WEIGHTS_0': add(W, 5126, 'VEC4', 34962)}
    ib = add(ibm, 5126, 'MAT4')
    blob += b'\0' * (-len(blob) % 4); views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(tex)}); blob += tex
    nodes = []
    for n, par, _ in JOINTS:
        nodes.append({'name': n, 'translation': (pos[n] - (pos[par] if par else 0)).tolist()})
    for i, (n, par, _) in enumerate(JOINTS):
        if par: nodes[JI[par]].setdefault('children', []).append(i)
    nodes.append({'name': f'{name}_mesh', 'mesh': 0, 'skin': 0}); nodes.append({'name': name, 'children': [0, len(JOINTS)]})
    blob += b'\0' * (-len(blob) % 4)
    g = {'asset': {'version': '2.0', 'generator': 'build_characters.py'}, 'scene': 0, 'scenes': [{'nodes': [len(nodes) - 1]}], 'nodes': nodes,
         'meshes': [{'name': name, 'primitives': [{'attributes': at, 'material': 0}]}],
         'skins': [{'joints': list(range(len(JOINTS))), 'inverseBindMatrices': ib, 'skeleton': 0}],
         'materials': [{'name': name, 'doubleSided': True, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 1}}],
         'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}],
         'images': [{'mimeType': 'image/jpeg', 'bufferView': len(views) - 1}],
         'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}]}
    j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    path.write_bytes(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(blob)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(blob), 0x004E4942) + blob)
    print(f'{path.name}: {len(P) // 3} triângulos, {path.stat().st_size // 1024} KB')

def portrait(sh, idx):
    """Retrato da interface: recorte da vista de frente com fundo transparente."""
    box = (125, 8, 325, 208); a = np.asarray(sh.img.crop(box)).astype(float)
    m = np.asarray(Image.fromarray(((np.asarray(sh.img.crop(box)).max(2) > 13) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8)))
    lift = 255 * (a / 255) ** .82
    Image.fromarray(np.dstack([lift, m]).astype('uint8'), 'RGBA').resize((320, 320), Image.LANCZOS).save(OUT / f'character0{idx}.webp', quality=90)

DEFAULT_AXES = {k: globals()[k] for k in ('CX', 'CB', 'ZL', 'ZR', 'ZRH', 'SIDE1', 'GROUND', 'SCALE')}
if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for i in [int(a) for a in sys.argv[1:]] or range(1, 9):
        globals().update(DEFAULT_AXES | AXES.get(i, {})); sh = Sheet(i); mesh = Mesh(); globals()[f'character0{i}'](mesh, sh)
        write_glb(OUT / f'character0{i}.glb', f'Character0{i}', mesh, atlas(sh, mesh)); portrait(sh, i)
