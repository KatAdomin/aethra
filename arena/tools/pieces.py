"""Peças comuns refeitas a partir das folhas: mão, calçado, rosto e pontas do cabelo. `using()` troca as antigas durante a montagem de um personagem."""
import contextlib, math, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from scipy.interpolate import PchipInterpolator
import build_characters as B

OLD = {k: getattr(B, k) for k in ('hand', 'shoe', 'head', 'ears', 'collar', 'cap', 'spike', 'strand', 'shell', 'button', 'torus')}
def tagged(name, fn):
    def f(m, *a, **k):
        old = getattr(m, 'tag', None); m.tag = old or name
        try: return fn(m, *a, **k)
        finally: m.tag = old
    return f

def hand(m, s, mir, R):
    """Mão relaxada da folha: palma larga, quatro dedos juntos que dobram para dentro e polegar solto na frente."""
    w = B.rigid(f'hand{s}'); p = B.solid(*m.skin); zf, zb = B.ZL - R['hand_z'][0], B.ZL - R['hand_z'][1]; dx, y0 = R.get('hand_dx', 0), R['cuff_end'] - 505
    X = lambda x: x + dx - B.CX; D = zf - zb; Z = lambda t: zb + D * t
    # linha de fora e de dentro da mão vista de frente; a palma vai até os nós dos dedos
    def ring(y, a, b, z0, z1, n=10, e=3.4): return mir(B.oval(y + y0, X(a), X(b), Z(z0), Z(z1), n, e))
    A, C_ = [72, 106, .02, .84], [71, 106, .0, .9]
    if not NOTCH['both']: R = {**R, 'wrist': None}            # primeira leva: punho como estava
    if R.get('wrist') is not None:                             # braço à mostra: a mão começa na largura do punho
        (xa, za), (xb, zb_) = R['wrist']; q = [xa + B.CX - dx, xb + B.CX - dx, (za - zb) / D, (zb_ - zb) / D]; q = [max(q[0], 70), min(q[1], 107), max(q[2], -.04), min(q[3], .95)]
        if q[1] - q[0] > 14 and q[3] - q[2] > .3: A, C_ = q, [(s_ + 2 * t_) / 3 for s_, t_ in zip(q, C_)]
    m.loft([ring(497, *A), ring(512, *C_), ring(524, 70, 104, -.01, .95), ring(533, 69.2, 95, -.01, .97), ring(543, 69.6, 89, .0, .97)], w, p)
    # dedos: seções ao longo da dobra; cada dedo é uma tira, encostada na vizinha
    P = [((69.6, 541), (89, 540)), ((71.2, 549), (89.6, 547)), ((74.5, 556.5), (91.2, 552.5)), ((85.5, 567), (96.5, 560)), ((96.5, 576), (101.5, 568))]
    if NOTCH['fist']: P = [((69.6, 531), (89, 530)), ((69.8, 543), (88, 538)), ((74, 552), (89, 543)), ((85, 556.5), (92, 544)), ((96, 551), (94, 540)), ((99, 541), (94, 534))]
    for i, (a, b, drop) in enumerate(((.03, .27, -14), (.262, .508, -9), (.497, .748, -6), (.735, .97, -5))):
        S = []
        for k, (o, q) in enumerate(P):
            t = k / 4; sh = 0 if NOTCH['fist'] else drop * t; za, zb_ = Z(a + .012 * t + (.05 * t if i == 0 else 0)), Z(b - .012 * t); zm = (za + zb_) / 2; o, q = np.array(o, float) + (sh * .5, sh), np.array(q, float) + (sh * .5, sh); c = (o + q) / 2
            pt = lambda v, z: (X(v[0]), v[1] + y0, z); S.append(mir([pt(o, za + 1.4), pt(o + (c - o) * -.10, zm), pt(o, zb_ - 1.4), pt(c, zb_), pt(q, zb_ - 1.2), pt(q, za + 1.2), pt(c, za)]))
        m.loft(S, w, p)
    T = [ring(508, 91, 106.5, .55, .97, 8, 2.8) if R.get('wrist') is None else ring(513, 90, min(104, A[1]), max(.45, A[2] + .1), min(.9, A[3]), 8, 2.8), ring(522, 92, 107.5, .62, 1.03, 8, 2.8), ring(535, 94, 107.8, .68, 1.05, 8, 2.8), ring(546, 96, 107, .72, 1.0, 8, 2.8)]
    if NOTCH['fist']: T = T[:3] + [ring(541, 92, 103, .6, 1.02, 8, 2.8)]
    m.loft(T, w, p)
    if 'nail' in R: m.loft([ring(k, 96.2, 107.4, .71, 1.02, 8, 2.8) for k in (539.5, 547)], w, B.solid(R['nail']))

NOTCH = {'notch': 6.5, 'splay': 0, 'plug': True, 'both': False, 'fist': False}
SOLE = ((0, .28), (.05, .41), (.25, .46), (.45, .43), (.65, .5), (.82, .49), (.93, .37), (1, .16))
def shoe(m, sole_paint, upper_paint, sole_y, foot, levels, top_ring, bottom=997.5):
    """Calçado em fatias do calcanhar ao bico: a altura de cada fatia sai do perfil de lado, a largura sai do contorno da sola."""
    F = np.array([(-x, z) for x, z in foot], float)
    if NOTCH['splay']:                                         # a tabela só diz a caixa do pé: com o ângulo dele, sai a sola girada que cabe na caixa
        t = math.radians(NOTCH['splay']); (xa, za), (xb, zb) = F.min(0), F.max(0); X, Zz = xb - xa, zb - za; L = (Zz * math.cos(t) - X * math.sin(t)) / math.cos(2 * t); W = (X * math.cos(t) - Zz * math.sin(t)) / math.cos(2 * t); q = np.array([(L * u, W * v) for u, v in SOLE] + [(L * u, -W * v) for u, v in reversed(SOLE)]); F = np.c_[-(q[:, 0] * math.sin(t)) + q[:, 1] * math.cos(t), q[:, 0] * math.cos(t) + q[:, 1] * math.sin(t)]; F += (F.min(0) + F.max(0)) * -.5 + ((xa + xb) / 2, (za + zb) / 2)
    y1, x0, x1, z0, z1, tilt = top_ring; tz = np.array([z1] + [z for y, z, k in sorted(levels) if z > z1 + 2]); ty = np.array([y1 + tilt] + [y for y, z, k in sorted(levels) if z > z1 + 2]); zmax = F[:, 1].max()
    if tz[-1] < zmax - 1: tz = np.r_[tz, zmax]; ty = np.r_[ty, sole_y - 6]
    H = PchipInterpolator(tz, np.maximum.accumulate(ty + np.arange(len(ty)) * .01)) if len(tz) > 2 else lambda z: np.interp(z, tz, ty)
    c = F.mean(0); u, _, vt = np.linalg.svd(F - c); a = vt[0] * np.sign(vt[0][1]); b = np.array([a[1], -a[0]]); b *= np.sign(b[0]); q = np.c_[(F - c) @ a, (F - c) @ b]; s0, s1 = q[:, 0].min(), q[:, 0].max(); n = len(q)
    def width(s):
        r = [q[i, 1] + (q[(i + 1) % n, 1] - q[i, 1]) * (s - q[i, 0]) / (q[(i + 1) % n, 0] - q[i, 0]) for i in range(n) if min(q[i, 0], q[(i + 1) % n, 0]) <= s <= max(q[i, 0], q[(i + 1) % n, 0]) and abs(q[(i + 1) % n, 0] - q[i, 0]) > 1e-6]; return min(r), max(r)
    st = s0 + (s1 - s0) * np.array([.004, .035, .1, .2, .3, .38, .46, .55, .64, .73, .82, .9, .96, .996]); L = s1 - s0; top_c = np.array([-(x0 + x1) / 2, (z0 + z1) / 2]) - c; tc = np.array([top_c @ a, top_c @ b]); th = (x1 - x0) / 2; ta, tb = tc[0] - (z1 - z0) / 2, tc[0] + (z1 - z0) / 2
    at = lambda s, v, y: (*((c + a * s + b * v)[[0]]), y, (c + a * s + b * v)[1])
    def one(side, mir):
        w = B.rigid(f'foot{side}'); up, so = [], []; note = NOTCH['notch']
        for s in st:
            lo, hi = width(s); u = (s - s0) / L; z = (c + a * s)[1]; mid = (lo + hi) / 2; hw = max((hi - lo) / 2, 1.5); lo, hi = mid - hw, mid + hw
            t = np.clip((s - tb) / (L * .16), 0, 1); y = y1 if s <= tb else float(H(np.clip(max(z, z1), tz[0], tz[-1]))); hy = sole_y - y
            shaft = np.array([tc[1] - th * .92, tc[1] + th * .92]); toe = np.array([mid - hw * .5, mid + hw * .5]); e = shaft * (1 - t) + toe * t; e = np.clip(e, lo + .5, hi - .5); k = min(1, hw / 14); inset = .03 * hw; ln = lambda x, f: x + (e[0 if x < mid else 1] - x) * f
            tall = np.clip(hy / 40, 0, 1); f1, f2, f3 = .10 + .06 * t, .30 + .12 * t, .66 + .1 * t
            A = [(lo + inset, sole_y), (ln(lo, f1), sole_y - hy * .34), (ln(lo, f2), sole_y - hy * .66), (ln(lo, f3), sole_y - hy * .9)]; C = [(ln(hi, f3), sole_y - hy * .9), (ln(hi, f2), sole_y - hy * .66), (ln(hi, f1), sole_y - hy * .34), (hi - inset, sole_y)]
            up.append(mir([at(s, *p) for p in A + [(e[0], y + hy * .015), ((e[0] + e[1]) / 2, y), (e[1], y + hy * .015)] + C]))
            yb = bottom - (note if .3 < u < .42 else note * .25 if u > .95 else 0); so.append(mir([at(s, *p) for p in ((lo, sole_y - 1), (hi, sole_y - 1), (hi, yb), (lo, yb))]))
        old = m.tag if hasattr(m, 'tag') else None; m.tag = 'shoe'; slices(m, up, w, upper_paint); slices(m, so, w, sole_paint); m.tag = old
    B.both(one)
def slices(m, R, w, paint):
    """Casca por fatias em qualquer direção, com tampas."""
    R = [np.asarray(r, float) for r in R]; n = len(R[0])
    for r0, r1 in zip(R, R[1:]):
        c = (r0.mean(0) + r1.mean(0)) / 2
        for i in range(n): j = (i + 1) % n; m.quad(r0[i], r0[j], r1[j], r1[i], w, paint, (r0[i] + r0[j] + r1[i] + r1[j]) / 4 - c)
    for r, o in ((R[0], R[0].mean(0) - R[1].mean(0)), (R[-1], R[-1].mean(0) - R[-2].mean(0))):
        for i in range(n): m.tri(r.mean(0), r[i], r[(i + 1) % n], w, paint, o)

def face_line(sh, y):
    q = side_line(sh, y)
    return side_line(sh, y, True) if q is None and NOTCH['both'] else q
def side_line(sh, y, other=False):
    """Frente do rosto (z) na segunda vista, só onde o que aparece é pele."""
    if other:                                                  # cabelo na frente do perfil: tenta a vista do outro lado
        r = sh.mask[int(round(y))]; z = int(B.HEAD_C[3] if B.HEAD_C else B.ZR); c = np.where(r[z - 110:z + 110])[0]
        if not len(c): return None
        x = z - 110 + (c.max() if B.SIDE1 < 0 else c.min()); p = sh.a[int(round(y)), x + 4 * B.SIDE1].astype(int); return (x + (1 if B.SIDE1 < 0 else 0) - B.ZR) * -B.SIDE1 if p[0] > 130 and p[0] - p[2] > 14 and p[1] > .68 * p[0] else None
    r = sh.mask[int(round(y))]; z = B.ZL if not B.HEAD_C else B.HEAD_C[1]; lo, hi = int(z - 110), int(z + 110); c = np.where(r[lo:hi])[0]
    if not len(c): return None
    x = lo + (c.min() if B.SIDE1 < 0 else c.max()); p = sh.a[int(round(y)), x - 4 * B.SIDE1].astype(int)
    return (x + (0 if B.SIDE1 < 0 else 1) - B.ZL) * B.SIDE1 if p[0] > 130 and p[0] - p[2] > 14 and p[1] > .68 * p[0] else None
JAW = {'rise': .5, 'from': 25}
def head(m, H, skin, skin_d, ymax=None, bias=2.4, neck=((25, -30, 22), (27, -30, 22)), wrap=None, **kw):
    """Mesma tabela da cabeça antiga, com linhas a cada 4 px e o perfil (nariz, lábios, queixo) tirado da folha."""
    T = np.array(sorted(H), float); sh = m.sheet; line = {}; yc = T[-1, 0]
    for y in np.arange(T[-1, 0] - 3, T[-1, 0] + 9):            # o queixo da folha pode ficar um pouco mais baixo que o da tabela
        q = face_line(sh, y)
        if q is None or q < T[-1, 2] - 3: break
        yc = y
    k = T[:, 0] > yc - 26; T[k, 0] = yc - 26 + (T[k, 0] - (yc - 26)) * 26 / max(T[-1, 0] - (yc - 26), 1); ys = [T[0, 0]]
    while ys[-1] < T[-1, 0] - 2: ys.append(ys[-1] + (8 if ys[-1] < T[0, 0] + (T[-1, 0] - T[0, 0]) * .3 else 3.4))
    ys[-1] = T[-1, 0]; f = PchipInterpolator(T[:, 0], T[:, 1:]); R = []
    for y in ys:
        q = face_line(sh, y) if y > T[0, 0] + (T[-1, 0] - T[0, 0]) * .28 else None; zf = float(f(y)[1])
        if q is not None and abs(q - zf) < 24: line[y] = q
    if NOTCH['both']:                                          # linha solta (mecha ou dente lido como perfil) não vira espinho
        for y in list(line):
            q = [line[t] for t in line if abs(t - y) < 13]
            if abs(line[y] - np.median(q)) > 4.5: line[y] = float(np.median(q))
    if line:                                                   # onde o cabelo tapa o perfil, o rosto acompanha o deslocamento das linhas vizinhas
        ky = sorted(line); kd = [line[y] - float(f(y)[1]) for y in ky]; lo = T[0, 0] + (T[-1, 0] - T[0, 0]) * .1; d0 = float(np.median(kd[:4]))
        for y in ys:
            if y not in line and y < ky[0]: line[y] = float(f(y)[1]) + d0 * np.clip((y - lo) / 25 + .35, 0, 1)
            elif y not in line: line[y] = float(f(y)[1]) + float(np.interp(y, ky, kd))
    for y in ys:
        w, zf, zb, nose = (float(v) for v in f(y)); w = max(w, 1); base = zf - nose
        if y in line: d = line[y] - zf; zf = line[y]; nose = max(1.5, zf - base) if d > 0 else max(1.5, min(nose + max(0, -d) * .2, 9)); nose = min(nose, 9); base = zf - nose
        q = min(27, (zf - zb) * .34); z9 = zf - nose; half = [(4.2, zf - nose * .42), (8.6, z9), (w * .40, min(z9 + 1, zf - 3 - w * .03)), (w * .62, zf - 8 - w * .06), (w * .80, zf - 8 - (q - 8) * .5), (w * .93, zf - q), (w, min((zf + zb) / 2 - 4, zf - q - 14)), (w * .94, zb + 24 if zb + 24 < (zf + zb) / 2 - 8 else (zb * .7 + zf * .3)), (w * .74, zb + 9), (w * .36, zb + 1)]
        half = [(min(x, w * .3 * (i + 1)) if i < 2 else x, z) for i, (x, z) in enumerate(half)]
        if getattr(m, 'eyes', None):                           # canto de fora do olho na mesma profundidade em que a vista de lado o desenha
            e0, e1, xe, ze = m.eyes; xs, zs = np.array([0] + [x for x, _ in half[:7]]), np.array([zf] + [z for _, z in half[:7]]); D = zf - np.interp(xe - 2, xs, zs); k = np.clip((zf - ze - 2) / max(D, 2), 1, 2.4); t = np.clip(1 - max(e0 - 4 - y, y - e1 - 2, 0) / 16, 0, 1); k = 1 + (k - 1) * t; lo = (zf + zb) / 2 - 4
            half = [(x, max(zf - (zf - z) * k, min(z, lo + (6 - i) * 2)) if i < 7 else z) for i, (x, z) in enumerate(half)]
        r = [(0, y, zf)] + [(x, y, z) for x, z in half] + [(0, y, zb)] + [(-x, y, z) for x, z in reversed(half)]; t = np.clip((y - (T[-1, 0] - 30)) / 30, 0, 1)
        R.append([(x, yy - JAW['rise'] * t * min(max(0, zf - z - JAW['from']), 58), z) for x, yy, z in r])      # linha do queixo sobe em direção à orelha
    m.rings = R; cy = T[-1, 0] - 55
    def face_n(v): k = np.array([v[0] / 52, (cy - v[1]) / 95, (v[2] + 14 - (T[:, 1].mean() - 46)) / 50]); return k / np.linalg.norm(k)
    m.normal_fn = face_n; m.tag = 'face'; p = B.project(head=True, front_bias=bias); m.loft(R, B.rigid('head'), p); m.normal_fn = None; m.tag = None
    if not neck:                                               # pescoço da própria roupa: um miolo liga a cabeça a ele
        if not NOTCH['plug']: return
        y, w, zf, zb = T[-1, 0], T[-3, 1], T[:, 2].mean(), T[:, 3].mean(); m.tag = 'neck'; m.loft([B.oval(yy, -w * .78, w * .78, zb + 6, zb + 6 + w * 1.5, 12, 2.3) for yy in (y - 48, y + 14)], B.rigid('head'), B.solid(skin_d), cap0=False, cap1=False); m.tag = None; return
    y = T[-1, 0]; nk = [B.oval(yy, -r, r, a, b, 12, 2.3) for yy, (r, a, b) in zip((y - 34, 215), neck)]; m.tag = 'neck'
    m.loft(nk, lambda p: {'neck': .6, 'head': .4 * (p[1] < 180), 'chest': .4 * (p[1] >= 180)}, B.solid(skin_d), cap0=False, cap1=False); m.tag = None

NEW = dict(hand=hand, shoe=shoe, head=head, ears=tagged('ear', OLD['ears']), collar=tagged('collar', OLD['collar']), cap=tagged('scalp', OLD['cap']), spike=tagged('hair', OLD['spike']), strand=tagged('hair', OLD['strand']), shell=tagged('hair', OLD['shell']), button=tagged('button', OLD['button']), torus=tagged('torus', OLD['torus']))
@contextlib.contextmanager
def using(**more):
    """Durante a montagem, quem chamar as peças antigas (por qualquer módulo) recebe as novas."""
    new = NEW | more; back = []
    mods = [q for n, q in list(sys.modules.items()) if q and (n in ('__main__', 'build_characters', 'build_cast', 'build_skins') or n.startswith(('cast.', 'outfits.')))]
    ids = {id(f): new[k] for k, f in OLD.items()}
    for q in mods:
        for k, v in list(vars(q).items()):
            if callable(v) and id(v) in ids: back.append((q, k, v)); setattr(q, k, ids[id(v)])
    try: yield
    finally:
        for q, k, v in back: setattr(q, k, v)

# ------------------------------------------------------------------ pontas do cabelo tiradas do contorno da folha
def simplify(P, eps):
    """Douglas–Peucker num contorno fechado."""
    def rec(a, b):
        if b <= a + 1: return []
        p, q = P[a], P[b % len(P)]; d = q - p; L = np.hypot(*d) + 1e-9; k = P[a + 1:b]; h = np.abs(d[0] * (k[:, 1] - p[1]) - d[1] * (k[:, 0] - p[0])) / L; i = int(h.argmax())
        return rec(a, a + 1 + i) + [a + 1 + i] + rec(a + 1 + i, b) if h[i] > eps else []
    j = int(((P - P[0]) ** 2).sum(1).argmax()); return P[[0] + rec(0, j) + [j] + rec(j, len(P))]
def trace(mask):
    """Contorno externo ordenado (Moore)."""
    l, n = ndimage.label(mask); mask = l == 1 + int(np.argmax(ndimage.sum(mask, l, range(1, n + 1)))); M = np.pad(mask, 1); y, x = np.argwhere(M)[0]; s = (y, x); D = [(0, -1), (-1, -1), (-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1)]; out = [s]; d = 0; p = s
    for _ in range(20000):
        for k in range(8):
            q = (d + 6 + k) % 8 if len(out) > 1 else k; r = (p[0] + D[q][0], p[1] + D[q][1])
            if M[r]: break
        p, d = r, q
        if p == s and len(out) > 2: break
        out.append(p)
    return np.array([(x - .5, y - .5) for y, x in out], float)
def tips(mask, eps=1.8, sharp=112, least=5):
    """Pontas do contorno: [(ponta, borda de um lado, borda do outro)]; cada borda vai da ponta ao vale."""
    P = simplify(trace(mask), eps); n = len(P); e = np.roll(P, -1, 0) - P; turn = np.array([e[i - 1][0] * e[i][1] - e[i - 1][1] * e[i][0] for i in range(n)]); area = (P[:, 0] * np.roll(P[:, 1], -1) - np.roll(P[:, 0], -1) * P[:, 1]).sum(); out_ = np.sign(area) * turn > 0
    ang = np.array([math.degrees(math.acos(np.clip(-(e[i - 1] @ e[i]) / (np.linalg.norm(e[i - 1]) * np.linalg.norm(e[i]) + 1e-9), -1, 1))) for i in range(n)]); R = []
    for i in range(n):
        if not out_[i] or ang[i] > sharp: continue
        def side(s):
            path = [P[i]]; k = i
            for _ in range(5):
                k = (k + s) % n; path.append(P[k])
                if not out_[k] or ang[k] < sharp: break
            return np.array(path)
        a, b = side(-1), side(1); h = min(np.linalg.norm(a[-1] - P[i]), np.linalg.norm(b[-1] - P[i]))
        if h >= least: R.append((P[i], a, b))
    return R
def along(path, t):
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]; return np.array([np.interp(t * L[-1], L, path[:, k]) for k in (0, 1)])
def blades(m, sh, view, mask, C, paint, thick=.8, depth=0, jitter=5, sink=.55, seed=1, box=None, levels=(0, .3, .62, .85), skip=None, cover=None, spread=56):
    """Uma mecha para cada ponta do contorno: a borda da mecha é a própria borda do desenho. C: centro da cabeça (x, y, z)."""
    from fit import AXIS, sign, origin
    rnd = np.random.RandomState(seed); C = np.array(C, float); ax = AXIS[view][0]; ot = 2 - ax; w = B.rigid('head')
    def P3(q, d): v = np.zeros(3); v[ax] = (q[0] - origin(view)) * sign(view); v[1] = q[1]; v[ot] = d; return v
    c2 = np.array([origin(view) + sign(view) * C[ax], C[1]]); done = []
    for tip, a, b in tips(mask):
        if box and not (box[0] <= tip[0] <= box[2] and box[1] <= tip[1] <= box[3]): continue
        va, vb = a[-1], b[-1]; mid = (va + vb) / 2; root = mid + (c2 - mid) * sink; wd = np.linalg.norm(va - vb) / 2; half = min(wd, 24); ra, rb = root + (va - mid) * .7, root + (vb - mid) * .7
        def build(dj):
            r0 = C[ot] + (dj - C[ot]) * .4; R = [[P3(ra, r0), P3(root, r0 + half * thick * .8), P3(rb, r0), P3(root, r0 - half * thick * .8)]]      # raiz perto do meio da cabeça, ponta deslocada
            for t in levels:
                p, q = along(a[::-1], t), along(b[::-1], t); o = (p + q) / 2; h = half * thick * (1 - t) ** .8; e = C[ot] + (dj - C[ot]) * (.7 + .3 * t); R.append([P3(p, e), P3(o, e + h), P3(q, e), P3(o, e - h)])
            return [np.array(r) for r in R], P3(tip, dj)
        def off(dj):
            """Quanto a mecha sai do cabelo na vista perpendicular."""
            R, T = build(dj)
            if not cover: return 0, 0
            Z = [o for o in cover if o % 2 != view % 2 and not (o == 0 and T[2] < C[2] or o == 2 and T[2] >= C[2])]; q = np.concatenate(R[1:] + [T[None]]); w = 0
            for o in Z: x = np.clip(origin(o) + sign(o) * q[:, AXIS[o][0]], 0, cover[o].shape[1] - 1).astype(int); y = np.clip(q[:, 1], 0, cover[o].shape[0] - 1).astype(int); w += (~cover[o][y, x]).mean() / max(len(Z), 1)
            return w, abs(dj - C[ot] - depth) * .0015
        base = C[ot] + depth + rnd.uniform(-jitter, jitter); dj = min((base + k for k in range(-spread, spread + 1, 4)), key=lambda k: sum(off(k))); R, T = build(dj)
        if skip and skip(*T) or off(dj)[0] > .3: continue
        m.tag = 'hair'
        for r0, r1 in zip(R, R[1:]):
            cc = (r0.mean(0) + r1.mean(0)) / 2
            for i in range(4): j = (i + 1) % 4; m.quad(r0[i], r0[j], r1[j], r1[i], w, paint, (r0[i] + r0[j] + r1[i] + r1[j]) / 4 - cc)
        cc = R[-1].mean(0)
        for i in range(4): j = (i + 1) % 4; m.tri(R[-1][i], R[-1][j], T, w, paint, (R[-1][i] + R[-1][j]) / 2 - cc)
        m.tag = None; done.append((T, mid))
    return done

def remove(m, gone):
    """Tira triângulos já guardados."""
    g = set(gone); k = [i for i in range(len(m.T)) if i not in g]; k3 = [3 * i + j for i in k for j in range(3)]
    for n in ('T', 'TW', 'K', 'O'): setattr(m, n, [getattr(m, n)[i] for i in k])
    for n in ('P', 'N', 'UV', 'J', 'W'): setattr(m, n, [getattr(m, n)[i] for i in k3])
def clamp(m, masks, C, tag='hair', keep=.35, margin=1, skip=None, drop=0):
    """Encolhe cada mecha solta até caber dentro do contorno das vistas de frente e de lado. masks: {vista: máscara}."""
    from fit import AXIS, sign, origin
    T = np.array(m.T, float); idx = [i for i, t in enumerate(m.O) if t == tag]; key = {}; par = list(range(len(idx)))
    def find(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for k, i in enumerate(idx):
        for p in np.round(T[i] * 20).astype(int): q = key.setdefault(tuple(p), k); par[find(k)] = find(q)
    comp = {}
    for k, i in enumerate(idx): comp.setdefault(find(k), []).append(i)
    C = np.array(C, float); D = {v: ndimage.binary_erosion(M, iterations=margin) for v, M in masks.items()}
    def inside(V):
        for v, M in D.items():
            x = np.clip(np.round(origin(v) + sign(v) * V[:, AXIS[v][0]] - .5), 0, M.shape[1] - 1).astype(int); y = np.clip(np.round(V[:, 1] - .5), 0, M.shape[0] - 1).astype(int)
            if not M[y, x].all(): return False
        return True
    n = 0; gone = []
    for f in comp.values():
        if len(f) > 40 or skip and skip(T[f].reshape(-1, 3)): continue
        V = T[f].reshape(-1, 3); d = np.linalg.norm(V - C, axis=1); b = V[np.argsort(d)[:max(3, len(V) // 5)]].mean(0); t = 1.
        while t > keep and not inside(b + (V - b) * t): t -= .04
        if t < 1: T[f] = (b + (V - b) * t).reshape(-1, 3, 3); n += 1
        if t < drop: gone += f
    for i in idx: m.T[i] = [tuple(p) for p in T[i]]
    remove(m, gone)
    return n

def scalp(m, C, K, y1, az, paint, k1=.96, n=22, rows=4):
    """Continuação da calota para baixo, dos lados e atrás: tampa os vãos entre as mechas. az: ângulo (a partir da frente) onde começa; y1: linha final."""
    G = []; m.tag = 'scalp'
    for t in np.linspace(0, 1, rows):
        y = C[1] - 4 + (y1 - C[1] + 4) * t; k = 1 + (k1 - 1) * t ** 1.5; G.append([(C[0] + K[0] * k * math.sin(a), y, C[2] + K[2] * k * math.cos(a)) for a in (math.radians(az + (360 - 2 * az) * i / n) for i in range(n + 1))])
    m.loft(G, B.rigid('head'), paint, cap0=False, cap1=False, closed=False); m.tag = None
def veil(m, paint, y1, lift=3.2, k=1.05, step=7, n=48):
    """Cortina de cabelo por cima do rosto inteiro, do alto da testa até y1. Quem lhe dá a forma é o recorte (Fit.clip): fica só onde a folha mostra cabelo,
    e com isso franja e mechas do rosto têm o contorno do desenho."""
    R = [np.array(r, float) for r in m.rings]; C = np.array([0, 0, (R[0][:, 2].max() + R[0][:, 2].min()) / 2]); az = np.linspace(-math.pi, math.pi, n, endpoint=False); G = []; big = None; wide = max(np.abs(r[:, 0]).max() for r in R); brow = float(np.median([r[:, 2].max() for r in R[:max(3, len(R) // 3)]]))
    for y in np.arange(R[0][:, 1].mean(), y1 + step, step):
        r = R[int(np.argmin([abs(q[0, 1] - y) for q in R]))]; q = r - C; q[:, 2] = np.minimum(q[:, 2], brow - C[2] + 1); a = np.arctan2(q[:, 0], q[:, 2]); d = np.hypot(q[:, 0], q[:, 2]); o = np.argsort(a); rad = np.interp(az, a[o], d[o], period=2 * math.pi) * k + lift; big = rad if big is None else np.maximum(big, rad); G.append([(big[i] * math.sin(t), y, C[2] + big[i] * math.cos(t)) for i, t in enumerate(az)])
    m.tag = 'scalp'; m.loft(G, B.rigid('head'), paint, cap0=False, cap1=False); m.tag = None
def locks(m, hair, skin, y0, y1, paint, step=6, cap=26):
    """Mechas ao lado do rosto: em cada altura, a frente da folha dá onde a mecha começa e acaba de lado a lado, e a vista de lado dá a profundidade. O contorno bate nas duas."""
    from fit import sign, origin
    def runs(M, y, v):
        r = M[int(y)]; e = np.flatnonzero(np.diff(np.r_[0, r.astype(int), 0])); q = [((a - origin(v)) * sign(v), (b - origin(v)) * sign(v)) for a, b in zip(e[::2], e[1::2])]; return [(min(p), max(p)) for p in q if abs(p[1] - p[0]) >= 2]
    n = 0; mid = m.rings[0][0][1] * .32 + m.rings[-1][0][1] * .68; front = float(np.median([np.max(np.array(r)[:, 2]) for r in m.rings[:len(m.rings) // 2]])) - 13
    for s, v in ((1, 1), (-1, 3)):
        def row(y, ref):
            f = [(a, b) for a, b in runs(skin[0], y, 0) if a < 14 and b > -14]
            if not f: return None
            a, b = max(f, key=lambda q: q[1] - q[0]); edge = b if s > 0 else -a; h = [(p, q) if s > 0 else (-q, -p) for p, q in runs(hair[0], y, 0)]; h = [(p, q) for p, q in h if q > edge and p < edge + 5]; z = [(p, min(q, front)) for p, q in runs(hair[v], y, v) if q > -6 and p < front - 2]
            if not h or not z: return None
            if ref is None: zq = max(z, key=lambda q: q[1])
            else:
                zq = min(z, key=lambda q: abs(q[1] - ref[4]))
                if abs(zq[1] - ref[4]) > 14: zq = (max(zq[0], ref[3] - 3), min(zq[1], ref[4] + 3))      # a franja encosta na mecha: segue reto
            x0 = max(h[0][0], edge - 1); x1 = min(h[0][1], x0 + cap); za = max(zq[0], zq[1] - 20); r = m.rings[int(np.argmin([abs(q[0][1] - y) for q in m.rings]))]; q = sorted((c, a) for a, b, c in r if a >= 0); d = max(0, float(np.interp((za + zq[1]) / 2, [c for c, _ in q], [a for _, a in q])) + 1.5 - x0) if y < m.rings[-1][0][1] else 0; x0, x1 = x0 + d, max(x1, x0 + d + 4)      # por fora da bochecha
            return (y, x0, x1, za, zq[1]) if x1 - x0 > 2 and zq[1] - za > 1.5 else None
        Y = list(np.arange(y0, y1, step)); k = int(np.argmin([abs(y - mid) for y in Y])); start = None
        while k >= 0 and start is None: start = row(Y[k], None); k -= 1
        if start is None: continue
        k += 1; g = [start]
        for j in range(k - 1, -1, -1):
            q = row(Y[j], g[0])
            if q is None: break
            g.insert(0, q)
        for j in range(k + 1, len(Y)):
            q = row(Y[j], g[-1])
            if q is None: break
            g.append(q)
        for g in (g,):
            if len(g) < 3: continue
            T = np.array(g); T[:, 1:] = ndimage.gaussian_filter1d(T[:, 1:], .7, axis=0, mode='nearest'); R = [[(s * x, y, z) for x, y, z in B.oval(y, a, b, c, d, 8, 2.6)] for y, a, b, c, d in T]; y, a, b, c, d = T[-1]; R.append([(s * x, y, z) for x, y, z in B.oval(y + step * .8, (a + b) / 2 - .8, (a + b) / 2 + .8, (c + d) / 2 - .8, (c + d) / 2 + .8, 8, 2.6)]); m.tag = 'bang'; m.loft(R, B.rigid('head'), paint); m.tag = None; n += 1
    return n
def skip_lock(old, y=165):
    """Tira as mechas antigas do rosto: quem as faz agora é locks()."""
    def f(m, ps, *a, **k):
        if ps[-1][1] < y and max(p[2] for p in ps) > 6 or ps[-1][1] < 200 and min(p[2] for p in ps) > 12: return None
        return old(m, ps, *a, **k)
    return f
