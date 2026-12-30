"""Peças comuns dos personagens 13 em diante.

Tudo é medido em pixels da folha: x na vista de frente, e "pf/pb" (frente/costas) na segunda vista, em que o
personagem olha para a esquerda. As tabelas têm poucas linhas; as intermediárias saem por curva suave.
"""
import math, sys
from pathlib import Path
import numpy as np
from scipy.interpolate import PchipInterpolator
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import build_characters as B
import build_skins as K
from build_characters import (Mesh, Sheet, both, cap, crown, ears, flowing, golden, hand, head, mirror, oval, project as P, rigid, shell, smooth, solid,
                              spike, spikes_radial, squeeze_to, strand, torus, w_arm, w_leg, w_skirt, w_torso)
from build_skins import W_NECK, foot, hem, lining, plate, shoe, side_in, star, tones

lerp = np.interp
W_CHEST, W_HEAD, W_HIPS = rigid('chest'), rigid('head'), rigid('hips')
def curve(T, n=None, at=None):
    """Tabela curta → n linhas por curva monótona (sem barriga entre as medidas)."""
    T = np.array(sorted(T), float); y = np.linspace(T[0, 0], T[-1, 0], n) if at is None else np.array(at, float)
    if at is None: y = np.array(sorted(set(np.round(np.r_[y, T[:, 0]], 1)))); y = y[np.r_[True, np.diff(y) > 3.5]]
    f = PchipInterpolator(T[:, 0], T[:, 1:]); return [(q, *f(q)) for q in y]
def Zs(pf, pb): return B.ZL - pb, B.ZL - pf

def body(m, T, weight=w_torso, paint=None, n=20, e=2.6, k=10, tilt=0, dx=0, **kw):
    """Peça central. T: (linha, meia largura, pf, pb)."""
    R = [oval(y, dx - w, dx + w, *Zs(a, b), n, e, tilt) for y, w, a, b in curve(T, k)]
    m.loft(R, weight, paint or P('fb', squeeze=lambda p: p[0] * .95), **kw); return R
def wide(m, T, weight=w_skirt, paint=None, n=22, e=2.4, k=10, hemfn=None, topfn=None, folds=0, depth=0, **kw):
    """Saia ou capa. T: (linha, x esq., x dir. na folha, pf, pb); folds/depth: pregas que crescem até a barra."""
    rows = curve(T, k); y0, y1 = rows[0][0], rows[-1][0]; R = []
    for y, xa, xb, a, b in rows:
        r = np.array(oval(y, xa - B.CX, xb - B.CX, *Zs(a, b), n, e)); t = (y - y0) / (y1 - y0)
        if folds:
            c = r.mean(0); s = 1 - depth * t * np.array([(i % 2) for i in range(n)]); r[:, 0] = c[0] + (r[:, 0] - c[0]) * s; r[:, 2] = c[2] + (r[:, 2] - c[2]) * s
        R.append(r)
    if topfn:
        d = np.array([topfn(x, z) for x, _, z in R[0]])
        for r in R: r[:, 1] += d * (1 - smooth(y0, y0 + (y1 - y0) * .3, r[0, 1]))
    if hemfn:
        d = np.array([hemfn(x, z) for x, _, z in R[-1]])
        for r in R: r[:, 1] += d * smooth(y0 + (y1 - y0) * .25, y1, r[0, 1])
    m.loft(R, weight, paint or P('all', front_bias=1.0, squeeze=lambda p: p[0] * .95), **kw); return R

def tube(m, s, T, w, paint=None, n=10, e=2.7, k=9, keep=.86, kz=.88, right=False, drop=None, inner=None, cap0=True, cap1=False, inside=None, hemfn=None, **kw):
    """Braço, manga ou perna de um lado. T: (linha, x0, x1, pf, pb). right: medidas tiradas da metade direita da folha (lado esquerdo do
    personagem); sem isso, as medidas da metade esquerda são espelhadas. pf/pb podem vir da vista do próprio lado."""
    R = []
    for y, x0, x1, a, b in curve(T, k):
        r = oval(y, x0 - B.CX, x1 - B.CX, *Zs(a, b), n, e); R.append(r if (s == 'L') == right else mirror(r))
    if drop is None: drop = 12 if w is w_arm and R[0][0][1] < 230 else 0
    if drop:                                                   # ombro caído: a borda de fora do topo desce
        y0 = R[0][0][1]
        for i, r in enumerate(R):
            t = 1 - smooth(y0, y0 + 55, r[0][1]); ax = [abs(p[0]) for p in r]; a, b = min(ax), max(ax)
            if t > 0: R[i] = [(x, y + drop * t * ((abs(x) - a) / (b - a)) ** 1.5, z) for x, y, z in r]
    if hemfn: R[-1] = [(x, y + hemfn(abs(x), z), z) for x, y, z in R[-1]]
    f = paint or P(squeeze=squeeze_to(R, keep, kz), **({'front_bias': .95} | kw)); g = 1 if s == 'L' else -1
    if w is w_arm:
        WRIST[s] = R
        side = lambda q, t, n: inner(q, t, n) if inner and _inside(R, t, g) else f(q, t, np.array([abs(n[0]) * g, n[1], n[2]]))
    m.loft(R, w(s), side if w is w_arm else f, cap0=cap0, cap1=cap1)   # a face de dentro usa a vista do próprio lado
    if inside: lining(m, R[-1], w(s), inside, k=.86, depth=16)
    return R
def strap(m, T, xs, y0, y1, weight, paint, inner, lift=2.5, e=2.6):
    """Alça que passa por cima do ombro acompanhando o tronco (mesma tabela T de body). y0/y1: onde começa na frente e termina nas costas."""
    C = curve(T, 24); ys = [c[0] for c in C]; w = np.maximum.accumulate([c[1] for c in C]); G = []
    def at(x, y, s):
        rx = lerp(y, ys, w) + lift; zb, zf = Zs(lerp(y, ys, [c[2] for c in C]), lerp(y, ys, [c[3] for c in C])); c, r = (zb + zf) / 2, (zf - zb) / 2 + lift; return (x, y, c + s * r * max(0, 1 - min(1, abs(x) / rx) ** e) ** (1 / e))
    for x in xs:
        top = lerp(abs(x), w, ys) - lift; G.append([at(x, y, 1) for y in np.linspace(y0(x), top + 1, 7)] + [at(x, y, -1) for y in np.linspace(top + 1, y1(x), 7)])
    cloth(m, G, weight, paint, inner, lambda p: (0, -1, 0) if abs(p[2]) < 12 else (0, -.3, np.sign(p[2])), 3)
def tubes(m, T, w, **kw):
    for s in 'RL': tube(m, s, T, w, **kw)
def _inside(R, t, g):
    """A face está no lado do braço voltado para o corpo?"""
    c = (t[0] + t[1] + t[2]) / 3; r = R[int(np.argmin([abs(np.mean([p[1] for p in o]) - c[1]) for o in R]))]; xs = [p[0] * g for p in r]; return (c[0] * g - min(xs)) / (max(xs) - min(xs)) < .34
WRIST = {}
def pair(m, y, x, pf, pb, k=1.0, sides='RL', skin=None, lean=0, **kw):
    """Mão relaxada: y do punho, x do centro na folha (metade esquerda), pf/pb na segunda vista."""
    old = m.skin; m.skin = skin or old
    for s in sides:
        mir = (lambda r: r) if s == 'R' else mirror; c = np.array([x - B.CX, y, B.ZL - (pf + pb) / 2]); d = np.array([0, 0, 0.])
        f = lambda r: mir([tuple(c + (np.array(v) - c) * k + np.array([0, 0, lean * max(0, v[1] - y)])) for v in r])
        q = min(WRIST[s], key=lambda r: abs(np.mean([v[1] for v in r]) - y + 8 * k)) if s in WRIST else None
        if q is not None: q = np.array(mir(list(q))); q = ((q - c) / k + c)[:, [0, 2]]; q = (q.min(0), q.max(0))   # o punho nasce da largura do braço
        hand(m, s, f, dict(cuff_end=y, hand_z=(pf, pb), hand_dx=x - 88, wrist=q, **kw))
    m.skin = old
def arm(m, sides, T, y, x, pf, pb, k=1.0, paint=None, skinny=True, **kw):
    """Braço à mostra com a mão. T como em tube. skinny: por dentro, onde a folha mostra a roupa, a pele é lisa."""
    rest = {a: b for a, b in kw.items() if a not in ('cap0', 'lean', 'skin')}
    for s in sides: tube(m, s, T, w_arm, paint, cap0=kw.get('cap0', False), inner=solid(*(kw.get('skin') or m.skin)[:2]) if skinny and not paint else None, **rest)
    pair(m, y, x, pf, pb, k, sides, lean=kw.get('lean', 0), skin=kw.get('skin'))
def shoes(m, y, F, levels, top, bottom, sole=None, upper=None, split=None):
    """Calçado dos dois pés, pintado pela folha; split: linha entre a sola e o corpo do calçado."""
    q = split or y; shoe(m, sole or P(ymin={k: q + 3 for k in range(4)}), upper or P(ymax={k: q - 3 for k in range(4)}), y, foot(*F), levels, top, bottom)

def profile(sh, y, v=1):
    """Frente do rosto na segunda vista (z)."""
    r = np.where(sh.mask[int(round(y)), int(B.ZL - 130):int(B.ZL + 130)])[0] + int(B.ZL - 130); return B.ZL - float(r.min())
FACE = [(-.62, .80, 0, 2), (-.2, .97, 0, 3), (.12, 1.0, 0, 3), (.3, .99, 1, 5), (.44, .97, 1, 8), (.55, .89, 2, 8), (.68, .75, 4, 5), (.8, .54, 6, 4), (.9, .32, 9, 4), (1, .1, 12, 3)]
def face(m, sh, eye, chin, fw, back, skin, zf=None, fringe=None, bias=6, neck=None, wide_jaw=0, ymax=None, tab=None):
    """Rosto cujo perfil sai da folha. eye/chin: linhas; fw: meia largura; back: z da nuca; fringe: até onde a franja cobre o perfil."""
    H = []; h = chin - eye; z0 = profile(sh, max(eye - 4, fringe or 0) + 2) - 2 if zf is None else zf
    for t, w, dz, nose in FACE if tab is None else tab:
        y = eye + t * h; z = profile(sh, y) - .5 if zf is None and y > (fringe or eye - 6) else z0
        if zf is not None and t > .2: z = zf + {.3: 1, .44: 6, .55: 2, .68: 0, .8: 0, .9: -1, 1: -4}.get(t, 0)
        if t == 1: z = min(z, H[-1][2]) - 3
        w2 = fw * (w + wide_jaw * smooth(.5, .9, t)); H.append((y, w2, z, back + dz + (8 if t > .7 else 0), nose))
    ys = [q[0] for q in H]; ws = [q[1] for q in H]
    ym = ymax if ymax is not None else {0: chin - 3, 2: eye}; jaw = lambda x, y, z, n: abs(n[0]) > .45 and abs(x) > fw * .4 and y > lerp(z, [back, z0 - 6], [eye + h * .4, chin + 2])
    head(m, H, skin[-1], skin[0], ymax=ym, bias=bias, neck=neck, wrap=lambda p: zone(jaw, solid(skin[1]), p), xmax=lambda y: float(lerp(y, ys, [w * .84 for w in ws])))
    return H
def split(front, back, side=.0):
    """Pintura diferente na frente e nas costas (roupa que a folha mostra atrás do cabelo)."""
    return lambda q, t, n: (back if n[2] < side else front)(q, t, n)
def zone(test, a, b):
    """Escolhe a pintura pelo centro da face: a onde test(x, y, z, n) vale, b no resto."""
    return lambda q, t, n: (a if test(*((t[0] + t[1] + t[2]) / 3), n) else b)(q, t, n)
def hip(cloth, paint, y1=600, k=.55): return zone(lambda x, y, z, n: y < y1 and abs(n[0]) > k, solid(*cloth), paint)   # lado do quadril, que na folha fica atrás do braço
def lim(ys, xs, k=.95): return lambda p: math.copysign(min(abs(p[0]) * k, lerp(p[1], ys, xs)), p[0])   # a tinta não passa desta meia largura
def nape(m, T, paint=None, k=5): return body(m, T, W_NECK, paint or solid(*m.skin[:2]), n=14, e=2.2, k=k, cap0=False, cap1=False)

def outline(sh, y, cx=None):
    """Meias larguras e profundidades do cabelo numa linha: (meia largura, z da frente, z de trás)."""
    x0, x1 = sh.seg(y, B.CX); a, b = sh.seg(y, B.ZL); return (x1 - x0) / 2, B.ZL - a, B.ZL - b
def wig(m, sh, cols, V, dark, paint=None, tuck=None, inset=36, dz=0, top=None):
    """Casca de cabelo. cols: (ângulo a partir da frente, linha final), de 0 a 180 (espelha) ou de -180 a 180; V: volume (linha, meia largura, pf, pb)."""
    V = curve(V, 11); Z = [Zs(a, b) for _, _, a, b in V]; top = top or V[0][0] - 1; Y = [top, *(v[0] + .2 for v in V)]; RX = [5] + [v[1] for v in V]
    RF = [5] + [z[1] - dz for z in Z]; RB = [5] + [dz - z[0] for z in Z]
    if cols[0][0] == 0: cols = [(-a, y) for a, y in reversed(cols[1:])] + list(cols)
    return shell(m, cols, Y, RX, RF, RB, paint or P(head=True, front_bias=1.0, hair=True), dark, dz=dz, top=top, y_max=V[-1][0], inset=inset, tuck=tuck)
W_HAIR = lambda p: (lambda t: {'head': 1 - t, 'chest': t})(smooth(165, 260, p[1]) * .85)
def mane(m, T, paint, inner, n=18, e=2.3, k=12, jag=0, weight=None):
    """Cabelo comprido solto nas costas: casca grossa. T: (linha, x esq., x dir. na folha, pf, pb); jag: pontas desiguais."""
    R = [np.array(oval(y, xa - B.CX, xb - B.CX, *Zs(a, b), n, e)) for y, xa, xb, a, b in curve(T, k)]
    if jag:
        for i in range(n): R[-1][i][1] += jag * ((i % 2) - .5) * 2 + jag * .5 * math.sin(i * 2.4)
    w = weight or W_HAIR; f = lambda q, t, nn: (inner if nn[2] > .55 else paint)(q, t, nn); m.loft(R, w, f, cap0=False, cap1=True); return R
def lock(m, path, w0, th, paint, weight=None, taper=(1, 1.05, .95, .1)):
    """Mecha longa por caminho; largura afina até a ponta."""
    n = len(path); u = np.linspace(0, 1, n); a = lerp(u, np.linspace(0, 1, len(taper)), taper); strand(m, path, [w0 * q for q in a], [th * max(q, .3) for q in a], paint, weight or W_HAIR)
def fringe(m, V, locks, paint, dz=0, th=4, out=1.03):
    """Pontas da franja sobre a casca. locks: (ângulo da raiz, linha da raiz, ângulo da ponta, linha da ponta, largura)."""
    V = np.array(sorted(V), float)
    def at(a, y, k):
        t = math.radians(a); s, c = math.sin(t), math.cos(t); yy = min(y, V[-1, 0]); zb, zf = B.ZL - lerp(yy, V[:, 0], V[:, 3]), B.ZL - lerp(yy, V[:, 0], V[:, 2]); q = (abs(s) ** 2.3 + abs(c) ** 2.3) ** (-1 / 2.3)
        return np.array([lerp(yy, V[:, 0], V[:, 1]) * k * s * q, y, dz + ((zf - dz) if c > 0 else (dz - zb)) * k * c * q])
    for a0, y0, a1, y1, wd in locks:
        a, b = at(a0, y0, .97), at(a1, y1, out - .04); md = at((a0 + a1) / 2, (y0 + y1) / 2, out + .03); spike(m, a, b, wd, th, (md[0], -8, md[2]), paint, bend=md - (a + b) / 2, mid=.5, mid_w=.95)
def rope(m, path, radii, paint, weight, n=8, caps=True):
    """Tubo por um caminho qualquer (trança, corpo de serpente, cordão)."""
    Q = [np.array(p, float) for p in path]; R = []; up = np.array([0.03, .1, 1.])
    for i, p in enumerate(Q):
        d = Q[min(i + 1, len(Q) - 1)] - Q[max(i - 1, 0)]; d /= np.linalg.norm(d) + 1e-9; u = up - d * np.dot(up, d); u /= np.linalg.norm(u) + 1e-9; s = np.cross(d, u); up = u
        r = radii[i] if hasattr(radii, '__len__') else radii; R.append([p + (s * math.cos(t) + u * math.sin(t)) * r for t in (2 * math.pi * (j + .5) / n for j in range(n))])
    w = weight if callable(weight) else rigid(weight)
    for r0, r1 in zip(R, R[1:]):
        c = (np.mean(r0, 0) + np.mean(r1, 0)) / 2
        for i in range(n): j = (i + 1) % n; m.quad(r0[i], r0[j], r1[j], r1[i], w, paint, (r0[i] + r0[j] + r1[i] + r1[j]) / 4 - c)
    if caps:
        for r, o in ((R[0], Q[0] - Q[1]), (R[-1], Q[-1] - Q[-2])):
            c = np.mean(r, 0) + o / (np.linalg.norm(o) + 1e-9) * np.linalg.norm(r[0] - np.mean(r, 0)) * .5
            for i in range(n): m.tri(c, r[i], r[(i + 1) % n], w, paint, o)
def beads(m, path, radii, paint, weight, n=9, waist=.72):
    """Corpo em gomos: tubo que engorda no meio de cada trecho do caminho."""
    Q = [np.array(p, float) for p in path]; pts, rad = [Q[0]], [radii[0] * waist]
    for i, (a, b) in enumerate(zip(Q, Q[1:])):
        r = radii[i]
        for t, k in ((.2, .97), (.5, 1.06), (.8, .97), (1, waist)): pts.append(a + (b - a) * t); rad.append(r * k)
    rope(m, pts, rad, paint, weight, n)
def braid(m, path, r, paint, weight=None, turns=None):
    """Trança: gomos em V alternados."""
    Q = np.array(path, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; n = turns or int(L[-1] / (r * 1.25)); at = lambda s: np.array([lerp(s, L, Q[:, i]) for i in range(3)])
    for i in range(n):
        s0 = L[-1] * i / n; a, b = at(s0), at(min(L[-1], s0 + r * 1.9)); d = b - a; d /= np.linalg.norm(d); o = np.array([0, 0, 1.]) if abs(Q[:, 2].mean()) < 1 else np.array([0, 0, np.sign(a[2] or 1)]); side = np.cross(d, o); side /= np.linalg.norm(side)
        k = lerp(i / n, [0, .5, 1], [1, .92, .68])
        for q in (1, -1): spike(m, a + side * q * r * .75 * k, b - side * q * r * .1 * k + d * r * .5, r * .62 * k, r * .62 * k, o, paint, bend=side * q * r * .18, mid=.5, mid_w=1.15, w=weight or W_HAIR)
def fur(m, ring_pts, ln, wd, paint, weight, seed=1, out=None, th=4, bend=(0, 2, 0)):
    """Pelo em tufos ao longo de um caminho. out(p, i): direção."""
    rnd = np.random.RandomState(seed)
    for i, p in enumerate(ring_pts):
        p = np.array(p, float); d = np.array(out(p, i), float) + rnd.uniform(-.28, .28, 3); d /= np.linalg.norm(d); L = ln * rnd.uniform(.75, 1.2); spike(m, p - d * L * .3, p + d * L, wd * rnd.uniform(.85, 1.15), th, (0, -.3, 1) if abs(d[2]) < .8 else (0, -1, 0), paint, bend=bend, mid=.45, mid_w=.95, w=weight)
def flat(m, pts, thick, weight, paint, out):
    """Placa de contorno livre com espessura nos dois lados; out: direção da face pintada."""
    A = np.array(pts, float); o = np.array(out, float); o /= np.linalg.norm(o); F, G = A + o * thick / 2, A - o * thick / 2; c, d = F.mean(0), G.mean(0)
    for i in range(len(A)):
        j = (i + 1) % len(A); m.tri(c, F[i], F[j], weight, paint, o); m.tri(d, G[i], G[j], weight, paint, -o); m.quad(A[i] + o * thick / 2, A[j] + o * thick / 2, G[j], G[i], weight, paint, (A[i] + A[j]) / 2 - A.mean(0))
def cloth(m, grid, weight, paint, inner, out, thick=3):
    """Pano por uma grade de pontos [coluna][linha]; out(p): lado de fora."""
    G = np.array(grid, float); O = np.array([[np.array(out(p), float) / (np.linalg.norm(out(p)) + 1e-9) for p in c] for c in G]); I = G - O * thick; a, b = len(G), len(G[0])
    for i in range(a - 1):
        for j in range(b - 1): o = O[i][j] + O[i + 1][j + 1]; m.quad(G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1], weight, paint, o); m.quad(I[i][j], I[i + 1][j], I[i + 1][j + 1], I[i][j + 1], weight, inner, -o)
    E = [(G[i][k], G[i + 1][k], I[i + 1][k], I[i][k]) for k in (0, -1) for i in range(a - 1)] + [(G[k][j], G[k][j + 1], I[k][j + 1], I[k][j]) for k in (0, -1) for j in range(b - 1)]
    c = G.reshape(-1, 3).mean(0)
    for q in E: m.quad(*q, weight, inner, np.mean(q, 0) - c)
def loop(m, c, r, tube, weight, paint, normal=(0, 0, 1), n=14, k=5, sy=1.0):
    """Aro em qualquer plano (óculos, brincos, elásticos de cabelo). normal: para onde o aro olha; sy: achatamento vertical."""
    o = np.array(normal, float); o /= np.linalg.norm(o); u = np.cross((0, 1, 0) if abs(o[1]) < .9 else (0, 0, 1), o); u /= np.linalg.norm(u); v = np.cross(o, u); c = np.array(c, float)
    rope(m, [c + u * r * math.cos(t) + v * r * sy * math.sin(t) for t in np.linspace(0, 2 * math.pi, n + 1)], tube, paint, weight, n=k, caps=False)
