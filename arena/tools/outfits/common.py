"""Peças repetidas nas skins."""
from cast.parts import *

def remap(rows, old, new, cols=(1,)):
    """Leva as linhas de um cabelo já medido em outra folha para as linhas desta (topo, olhos, queixo)."""
    f = lambda y: float(np.interp(y, old, new)) if old[0] <= y <= old[-1] else float(new[-1] + (y - old[-1]) * (new[-1] - new[0]) / (old[-1] - old[0])) if y > old[-1] else float(new[0] + y - old[0])
    return [tuple(f(v) if i in cols else v for i, v in enumerate(r)) for r in rows]

def stagger(m, dz, y0=500, y1=960):
    """As folhas mostram o pé mais próximo deslocado para trás: devolve as pernas ao eixo do corpo sem mudar a pintura."""
    m.move = lambda v: (0, 0, dz * float(smooth(y0, y1, v[1])))

def bow(m, c, wing, w, paint, normal=1, knot=6):
    """Laço: duas asas e o nó. wing: pontos (x, y, z) de uma asa, relativos ao centro."""
    c = np.array(c, float)
    for k in (1, -1): flat(m, [c + np.array([k * x, y, z]) for x, y, z in wing], 7, w, paint, (k * .15, 0, normal))
    cap(m, tuple(c + np.array([0, 0, 2 * normal])), (knot, knot * 1.1, knot), w and paint, rows=3, n=8, low=1.2) if w is W_HEAD else rope(m, [c + np.array([0, -knot, 0]), c + np.array([0, 0, 3 * normal]), c + np.array([0, knot, 0])], [knot * .7, knot, knot * .7], paint, w, n=7)

def scarf(m, rings, paint, inner, w=None):
    """Cachecol enrolado: volta grossa em torno do pescoço. rings: (linha, meia largura, pf, pb, inclinação), de cima para baixo."""
    w = w or W_CHEST; R = [oval(y, -h, h, *Zs(a, b), 20, 2.3, t) for y, h, a, b, t in rings]
    m.loft(R, w, paint, cap0=False, cap1=False); lining(m, R[0], w, inner, depth=26, k=.82); lining(m, R[-1], w, inner, depth=10, k=.86, down=False)

def panel(m, path, half, thick, weight, paint, out=(0, 0, 1), fringe=None, col=None):
    """Ponta de cachecol ou de faixa pendurada. path: centros (x, y, z); fringe: (quantas, comprimento)."""
    Q = [np.array(p, float) for p in path]; n = len(Q); h = [half] * n if not hasattr(half, '__len__') else half; o = np.array(out, float); o /= np.linalg.norm(o); R = []
    for i, p in enumerate(Q):
        d = Q[min(i + 1, n - 1)] - Q[max(i - 1, 0)]; d /= np.linalg.norm(d); s = np.cross(d, o); s /= np.linalg.norm(s); u = np.cross(s, d); R.append([p + s * h[i] + u * thick / 2, p + u * thick * .7, p - s * h[i] + u * thick / 2, p - s * h[i] - u * thick / 2, p + s * h[i] - u * thick / 2])
    for r0, r1 in zip(R, R[1:]):
        c = (np.mean(r0, 0) + np.mean(r1, 0)) / 2
        for i in range(5): j = (i + 1) % 5; m.quad(r0[i], r0[j], r1[j], r1[i], weight, paint, (r0[i] + r0[j] + r1[i] + r1[j]) / 4 - c)
    for r, k in ((R[0], -1), (R[-1], 1)):
        c = np.mean(r, 0)
        for i in range(5): m.tri(c, r[i], r[(i + 1) % 5], weight, paint, (0, k, 0))
    if fringe:
        a, b = R[-1][0], R[-1][2]; nf, L = fringe; d = Q[-1] - Q[-2]; d /= np.linalg.norm(d)
        for i in range(nf):
            t = (i + .5) / nf; p = a + (b - a) * t - o * thick * .3; q = p + d * L * (1 + .08 * (-1) ** i); strand(m, [p - d * 3, (p + q) / 2, q], [np.linalg.norm(b - a) / nf * .36] * 3, [thick * .4] * 3, col or paint, weight)

def heel(m, F, y, heel_px, h=62, paint=None, top=None, thin=1, at=None):
    """Sapato de salto: bico no chão, calcanhar erguido e salto. F: (x0, x1, pf, pb) na folha; heel_px: onde o salto começa;
    thin: grossura do salto embaixo; at: centros do pé direito e do esquerdo na folha, quando a pintura vem dela."""
    x0, x1, a, b = F; L = b - a; cx = (x0 + x1) / 2 - B.CX; w = (x1 - x0) / 2; base = paint or P(front_bias=1.2)
    # seções do bico ao calcanhar: (posição 0..1, meia largura, linha de cima, linha de baixo)
    S = [(0, .3, y - 8, y - 1), (.08, .66, y - 14, y), (.24, .92, y - 26, y), (.42, .9, y - 37, y - 2), (.56, .8, y - 44, y - 15), (.72, .72, y - 58, y - h * .55), (.88, .66, y - 70, y - h * .72), (1, .4, y - 68, y - h * .66)]
    if top: S = top
    for s in 'RL':
        k = 1 if s == 'R' else -1; wt = rigid(f'foot{s}'); R = []; d = 0 if not at else at[s == 'L'] - B.CX - k * cx; p = shifted(base, lambda _, d=d: d) if d else base
        for t, u, t0, t1 in S:
            z = B.ZL - (a + L * t); q = lerp(t, [0, .5, 1], [-.12, 0, .14]) * w; R.append([(k * (cx + q + w * u * i), yy, z) for i, yy in ((-.55, t0), (.55, t0), (1, (t0 + t1) / 2), (.8, t1), (-.8, t1), (-1, (t0 + t1) / 2))])
        for r0, r1 in zip(R, R[1:]):
            c = (np.mean(r0, 0) + np.mean(r1, 0)) / 2
            for i in range(6): j = (i + 1) % 6; m.quad(r0[i], r0[j], r1[j], r1[i], wt, p, (np.array(r0[i]) + r0[j] + r1[i] + r1[j]) / 4 - c)
        for r, o in ((R[0], (0, 0, 1)), (R[-1], (0, 0, -1))):
            c = np.mean(r, 0)
            for i in range(6): m.tri(c, r[i], r[(i + 1) % 6], wt, p, o)
        zb, za = B.ZL - b, B.ZL - heel_px; H = [[(k * (cx + w * .1 + i * w * u), yy, zz) for i, zz in ((-1, za0), (1, za0), (1, zb0), (-1, zb0))] for yy, u, za0, zb0 in ((y - h * .75, .5, za + 6, zb + 2), (y - h * .3, .34 * thin, lerp(thin, [1, 2.2], [(za + zb) / 2 + 5, za + 2]), zb + 3), (y + 2, .34 * thin, lerp(thin, [1, 2.2], [(za + zb) / 2 + 4, za]), zb + 4))]
        m.loft(H, wt, p)

def bust(m, T, paint, front, back, weight=None, k=13, n=20, e=2.6, **kw):
    """Tronco com decote inclinado: a borda de cima desce `front` px na frente e sobe `back` px na nuca. T: (linha, meia largura, pf, pb)."""
    y, h, a, b = T[0]; zb, zf = Zs(a, b)
    return wide(m, [(y, B.CX - h, B.CX + h, a, b) for y, h, a, b in T], weight or w_torso, paint, n=n, e=e, k=k, topfn=lambda x, z: lerp(z, [zb, (zb + zf) / 2, zf], [-back, 0, front]), **kw)

def drape(m, T, yb, weight=None, paint=None, inner=None, n=36, k=12, e=2.3, open_=None, thick=4, pleat=0, topfn=None):
    """Saia ou casaco de barra livre. T: (linha, x esq., x dir., pf, pb) até a linha mais baixa; yb(ângulo): barra, com 0 na frente e +90 à esquerda
    do personagem; open_(linha): meia abertura na frente (casaco aberto) em graus."""
    T = np.array(sorted(T), float); y0 = T[0, 0]; f = lambda y: [lerp(y, T[:, 0], T[:, i]) for i in range(1, 5)]
    def at(a, y, s=0.):
        xa, xb, pa, pb = f(y); t = math.radians(a); si, co = math.sin(t), math.cos(t); q = (abs(si) ** e + abs(co) ** e) ** (-1 / e); zb, zf = Zs(pa, pb)
        return ((xa + xb) / 2 - B.CX + ((xb - xa) / 2 - s) * si * q, y, (zb + zf) / 2 + ((zf - zb) / 2 - s) * co * q)
    U = np.linspace(-1, 1, n + 1); G = []; I = []
    for i, u in enumerate(U):
        c = []; d = []; ang = lambda y: u * 180 if not open_ else 180 + u * (180 - open_(y))   # casaco: de uma borda à outra, pelas costas
        for j in range(k + 1):
            t = j / k; y = y0
            for _ in range(3): y = y0 + (yb(((ang(y) + 180) % 360) - 180) - y0) * t
            a = ang(y); s = pleat * t * (i % 2); c.append(at(a, y, s)); d.append(at(a, y, s + thick))
        G.append(c); I.append(d)
    G, I = np.array(G), np.array(I); w = weight or w_skirt; p = paint or P('all'); q = inner
    if topfn:
        for A in (G, I): A[:, 0, 1] += [topfn(*v) for v in A[:, 0]]
    ctr = lambda y: np.array([(f(y)[0] + f(y)[1]) / 2 - B.CX, y, B.ZL - (f(y)[2] + f(y)[3]) / 2])
    for i in range(n):
        for j in range(k):
            o = (G[i][j] + G[i + 1][j + 1]) / 2; o = o - ctr(o[1]); o[1] = 0
            m.quad(G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1], w, p, o); m.quad(I[i][j], I[i + 1][j], I[i + 1][j + 1], I[i][j + 1], w, q, -o)
        m.quad(G[i][k], G[i + 1][k], I[i + 1][k], I[i][k], w, q, (0, 1, 0))
    if open_:
        for i, s in ((0, 1), (n, -1)):
            for j in range(k): m.quad(G[i][j], G[i][j + 1], I[i][j + 1], I[i][j], w, q, G[i][j] - G[min(i + 1, n) if i == 0 else i - 1][j])

def shifted(paint, dx):
    """Mesma pintura, lida dx(linha) px ao lado: pernas que na folha não estão à mesma distância do eixo."""
    return lambda q, t, n: paint(q, [np.array(v, float) + (dx(v[1]), 0, 0) for v in t], n)
def legs2(m, T, paint=None, k=12, n=12, **kw):
    """Pernas simétricas pintadas por pernas assimétricas da folha. T: (linha, distância do eixo, meia largura, pf, pb, centro dir. na folha, centro esq. na folha)."""
    A = np.array(sorted(T), float); y = A[:, 0]
    for s, i, g in (('R', 5, -1), ('L', 6, 1)):
        dx = lambda v, i=i, g=g: lerp(v, y, A[:, i]) - B.CX - g * lerp(v, y, A[:, 1]); base = paint or P(front_bias=1.1)
        def sq(q, t, nn, g=g, dx=dx):
            c = lambda v: g * lerp(v, y, A[:, 1]); return base(q, [np.array([c(v[1]) + (v[0] - c(v[1])) * .82 + dx(v[1]), v[1], v[2]]) for v in t], nn)
        R = []
        for yy, d, w, a, b in curve([tuple(r[:5]) for r in A], k): R.append(oval(yy, g * d - w, g * d + w, *Zs(a, b), n, 2.4))
        m.loft(R, w_leg(s), sq, cap0=kw.get('cap0', False), cap1=False)
        if kw.get('inside'): lining(m, R[-1], w_leg(s), kw['inside'], k=.86, depth=14)
def furring(m, path, r, tones_, weight, seed=1, n=8, tuft=16, wd=9, rows=(0, 120, 240)):
    """Gola ou punho de pelo: cordão grosso com tufos."""
    rope(m, path, r, solid(*tones_), weight, n=n); Q = [np.array(p, float) for p in path]; rnd = np.random.RandomState(seed); w = weight if callable(weight) else rigid(weight); rr = r if hasattr(r, '__len__') else [r] * len(Q)
    for i in range(1, len(Q) - 1):
        d = Q[i + 1] - Q[i - 1]; d /= np.linalg.norm(d); u = np.cross(d, (0, 1, .01)); u /= np.linalg.norm(u); v = np.cross(d, u)
        for a in rows:
            t = math.radians(a + rnd.uniform(-25, 25) + (i % 2) * 45); o = u * math.cos(t) + v * math.sin(t); p = Q[i] + o * rr[i] * .75; spike(m, p, p + o * tuft * rnd.uniform(.5, .8) + np.array([0, tuft * .45, 0]) + d * rnd.uniform(-5, 5), wd, 4, o, solid(*tones_), mid=.4, mid_w=1.0, w=w)
def ring_path(c, rx, rz, a0, a1, n, tilt=0):
    """Arco deitado em volta de c, de a0 a a1 graus (0 na frente)."""
    return [(c[0] + rx * math.sin(t), c[1] + tilt * math.cos(t), c[2] + rz * math.cos(t)) for t in np.radians(np.linspace(a0, a1, n))]

def flower(m, c, r, normal, weight, petal, core, n=6, depth=5):
    """Flor em relevo: pétalas facetadas em volta do miolo."""
    c = np.array(c, float); o = np.array(normal, float); o /= np.linalg.norm(o); u = np.cross((0, 1, 0), o); u /= np.linalg.norm(u); v = np.cross(o, u)
    for i in range(n):
        t = 2 * math.pi * i / n + .3; d = u * math.cos(t) + v * math.sin(t); s = u * -math.sin(t) + v * math.cos(t); L = r * (1 + .06 * (-1) ** i)
        P0 = [c + o * 1.5, c + d * L * .5 + s * L * .3 + o * depth * .5, c + d * L * .9 + s * L * .2, c + d * L * .98, c + d * L * .9 - s * L * .2, c + d * L * .5 - s * L * .3 + o * depth * .5]; md = c + d * L * .55 + o * depth
        for j in range(6): m.tri(md, P0[j], P0[(j + 1) % 6], weight, petal, o)
        for j in range(6): a, b = P0[j], P0[(j + 1) % 6]; m.quad(a, b, b - o * depth, a - o * depth, weight, petal, (a + b) / 2 - md)
    k = r * .15; ring = [c + (u * math.cos(t) + v * math.sin(t)) * k + o * depth * .8 for t in np.linspace(0, 2 * math.pi, 7)[:-1]]
    for j in range(6): m.tri(c + o * depth * 1.7, ring[j], ring[(j + 1) % 6], weight, core, o)
def mirrored(paint, x0=12, side=1):
    """Metade da frente repetida do outro lado: para quando um acessório cobre um lado da roupa na folha."""
    return lambda q, t, n: paint(q, [np.array([-v[0], v[1], v[2]]) for v in t], np.array([-n[0], n[1], n[2]])) if n[2] > 0 and (t[0][0] + t[1][0] + t[2][0]) / 3 * side > x0 else paint(q, t, n)
