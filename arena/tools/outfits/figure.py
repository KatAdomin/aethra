"""Peças das skins com encaixe fino (refit.py): as tabelas saem medidas da própria folha, e o encaixe leva cada peça até o contorno.

Na folha, a primeira vista é a frente e a segunda, o lado esquerdo (rosto para a esquerda). `sh` já vem de refit.skin_sheet: sem a perna de trás."""
import contextlib
from scipy import ndimage
from .common import *
from build_skins import W_COLLAR

@contextlib.contextmanager
def tag(m, name):
    """Nome da peça: cada nome recebe só a tinta dele. Os que começam com body, arm, leg, hand e shoe seguem as regras de corpo, braço, perna, mão e calçado."""
    old = getattr(m, 'tag', None); m.tag = name
    try: yield
    finally: m.tag = old

# ---- medidas
def spans(sh, y, v=0, least=5):
    """Trechos da figura numa linha da vista v, em pixels da folha."""
    r = sh.mask[int(round(min(y, 1023)))].astype(int); o = [B.CX, B.ZL, B.CB, B.ZR][v]; lo, hi = max(int(o - 190), 0), int(o + 190); r = r[lo:hi]; e = np.flatnonzero(np.diff(np.r_[0, r, 0])); return [(a + lo, b + lo) for a, b in zip(e[::2], e[1::2]) if b - a > least]
def side(sh, y):
    """Frente e costas da figura (pf, pb) na segunda vista."""
    q = spans(sh, y, 1); return min(a for a, _ in q), max(b for _, b in q)
def at(T, y): return [lerp(y, [r[0] for r in T], [r[i] for r in T]) for i in range(1, len(T[0]))]
def mean_front(sh, y):
    """Linha da vista de frente com os dois lados do corpo na média: [(de dentro, de fora)] em distância do eixo, só o lado."""
    q = spans(sh, y); L = [(B.CX - b, B.CX - a) for a, b in q]; R = [(a - B.CX, b - B.CX) for a, b in q]; return L, R
def outer(sh, y):
    L, R = mean_front(sh, y); return (max(b for _, b in L) + max(b for _, b in R)) / 2
def gap(sh, y, x0=20):
    """Onde o tronco acaba e o braço começa (distâncias do eixo), quando a folha mostra o vão; senão None."""
    out = []
    for q in mean_front(sh, y):
        q = sorted(q); c = [r for r in q if r[0] < x0]; far = [r for r in q if r[0] >= x0]
        if c and far: out.append((max(b for _, b in c), min(a for a, _ in far)))
    return tuple(np.mean(out, 0)) if len(out) == 2 else out[0] if out else None

def trunk_rows(sh, ys, hw, z=None):
    """Tronco: (linha, meia largura, pf, pb). hw: tabela (linha, meia largura) para onde o braço encosta; z: (linha, pf, pb) ou None = contorno de lado."""
    R = []
    for y in ys:
        g = gap(sh, y); a, b = at(z, y) if z else side(sh, y); R.append((y, g[0] if g and (not hw or g[0] < at(hw, y)[0] + 14) else at(hw, y)[0], a, b))
    return R
def arm_rows(sh, ys, inner, z):
    """Manga ou braço: (linha, x0, x1, pf, pb) na metade esquerda. inner: (linha, distância do eixo até a borda de dentro)."""
    R = []
    for y in ys: g = gap(sh, y); i = at(inner, y)[0]; i = g[1] if g and abs(g[1] - i) < 22 else i; R.append((y, B.CX - outer(sh, y), B.CX - i, *at(z, y)))
    return R
def leg_rows(sh, ys, z=None, over=None, crotch=560):
    """Perna: média dos dois lados na frente; de lado, o contorno (ou z)."""
    R = []
    for y in ys:
        o, i = [], []
        for q in mean_front(sh, y):
            q = [r for r in q if r[1] > 12 and r[0] < 150]
            if q: w = max(q, key=lambda r: min(r[1], 150) - max(r[0], 0)); o.append(w[1]); i.append(max(w[0], 0))
        o, i = np.mean(o), np.mean(i); a, b = at(z, y) if z else side(sh, y)
        if over and over[0][0] <= y <= over[-1][0]: o, i = at(over, y)
        R.append((y, B.CX - o, B.CX - (i if y > crotch else -2), a, b))
    return R

# ---- peças
def sleeves(m, T, name='', inside=None, sides='RL', right=None, **kw):
    for s in sides:
        with tag(m, f'arm{s}{name}'): tube(m, s, right if right and s == 'L' else T, w_arm, right=bool(right and s == 'L'), n=kw.get('n', 12), inside=inside, **{k: v for k, v in kw.items() if k != 'n'})
def trousers(m, T, name='', inside=None, **kw):
    for s in 'RL':
        with tag(m, f'leg{s}{name}'): tube(m, s, T, w_leg, n=kw.get('n', 12), inside=inside, **{k: v for k, v in kw.items() if k != 'n'})
def trunk(m, T, name='', weight=w_torso, inside=None, **kw):
    with tag(m, 'body' + name):
        R = body(m, T, weight, P('fb'), **kw)
        if inside: lining(m, R[-1], weight, inside, depth=16)
    return R
def opening(T, xs, e=2.3):
    """Ângulo da borda de um casaco aberto a partir da meia abertura em pixels. xs: (linha, meia abertura)."""
    T = np.array(sorted(T), float); t = np.radians(np.linspace(1, 89, 60)); si = np.sin(t) * (np.sin(t) ** e + np.cos(t) ** e) ** (-1 / e)
    def f(y): h = (lerp(y, T[:, 0], T[:, 2]) - lerp(y, T[:, 0], T[:, 1])) / 2; return float(np.interp(min(at(xs, y)[0] / h, .98), si, np.degrees(t)))
    return f
def coat(m, T, hem_, open_=None, name='coat', inner=((20, 18, 26), (28, 26, 36)), weight=None, n=40, k=14, **kw):
    """Casaco ou saia de barra livre. T: (linha, meia largura, pf, pb); hem_: linha da barra (número ou função do ângulo); open_: (linha, meia abertura)."""
    Q = [(y, B.CX - h, B.CX + h, a, b) for y, h, a, b in T]
    with tag(m, 'body' + name if not name.startswith(('collar', 'gear')) else name): drape(m, Q, hem_ if callable(hem_) else lambda a: hem_, weight or w_torso, P('all'), solid(*inner), n=n, k=k, open_=opening(Q, open_) if open_ else None, **kw)
def footwear(m, sh, top, sole, bottom, split=None, k=(.97, .95, .92, .9), x=None, z=None, ankle=None, toe=None):
    """Calçado medido na folha: contorno de cima, bico e calcanhar. top: linha do cano; sole: alto da sola; bottom: chão; toe: contorno do peito do pé na vista de lado [(linha, x)]."""
    ys = np.linspace(sole, top + (sole - top) * .16, 4); low = np.arange(sole - 26, sole + 10, 4); inn, out = [], []
    for y in low:
        for q in mean_front(sh, y):
            if not (q := [r for r in q if r[1] > 20]): continue
            inn.append(min(r[0] for r in q)); out.append(max(r[1] for r in q))
    x0, x1 = x or (B.CX - np.percentile(out, 90), B.CX - np.percentile(inn, 10)); S = [side(sh, y) for y in low if spans(sh, y, 1)]; a, b = z or (min(s[0] for s in S), max(s[1] for s in S)); t = ankle or (lambda r: (r[1], r[2], r[3], r[4]))(leg_rows(sh, [top], crotch=0)[0])
    lv = [(y, float(np.clip(lerp(y, *zip(*toe)) if toe else side(sh, y)[0], a + 2 + i * 3, t[2] - 1)), c) for i, (y, c) in enumerate(zip(ys, k))]
    with tag(m, 'shoe'): shoes(m, sole, (x0, x1, a, b), lv, (top, *t, 0), bottom, split=split or sole)
def slipper(m, F, ground, sole, heel, vamp, mouth=.6, upper=((22, 21, 28), (34, 32, 42)), edge=((118, 112, 124), (150, 144, 156)), inner=None, name='slip', shift=8):
    """Sapatilha baixa aberta em cima, de cor lisa. F: (x0, x1, pf, pb) na folha; sole, heel e vamp: linhas do alto da sola, do calcanhar e do peito do pé; mouth: onde a boca acaba (0 calcanhar, 1 bico)."""
    from build_skins import foot
    # foot() devolve o pé esquerdo (x > 0)
    O = np.array(foot(*F)); lo, hi = O[:, 1].min(), O[:, 1].max(); c = O.mean(0); v = (O[:, 1] - lo) / (hi - lo); up, ed, dk = solid(*upper), solid(*edge), solid(*(inner or upper[:1] * 2)); ring = lambda k, y: [((c + (p - c) * kk)[0], yy, (c + (p - c) * kk)[1]) for p, yy, kk in zip(O, y if hasattr(y, '__len__') else [y] * len(O), k if hasattr(k, '__len__') else [k] * len(O))]
    rim = lerp(v, [0, .25, mouth, 1], [heel, heel + (vamp - heel) * .5, vamp, sole - 7]); mid = [np.mean([p[0] for p in O[abs(v - mouth) < .2]]) + shift, vamp - 4, lo + mouth * (hi - lo)]
    for s in 'RL':
        q = mirror if s == 'R' else (lambda r: r); w = rigid('foot' + s); A = [ring(.93, ground), ring(1, ground - 2), ring(1, sole), ring(.985, sole), [(x + shift * .4, y, z) for x, y, z in ring(lerp(v, [0, .35, .65, 1], [.97, .94, .92, .97]), (rim + sole) / 2)], [(x + shift, y, z) for x, y, z in ring(lerp(v, [0, .35, .65, 1], [.93, .84, .78, .9]), rim)]]
        with tag(m, f'leg{s}{name}'):
            m.loft([q(r) for r in A[:3]], w, ed, cap0=True, cap1=False); m.loft([q(r) for r in A[3:]], w, up, cap0=False, cap1=False); lining(m, q(A[-1]), w, (dk and (inner or upper))[:2] if inner else upper, depth=8, k=.94)
            T = [i for i in range(len(O)) if v[i] >= mouth - .04]; n = len(O); L = [[np.array(A[-1][i]) * (1 - t) + np.array([mid[0] + (O[i][0] + shift - mid[0]) * .6, mid[1], mid[2]]) * t + (0, -7 * math.sin(math.pi * t) * v[i], 0) for t in (0, .35, .7, 1)] for i in range(n)]
            for i in T:
                j = (i + 1) % n
                if j in T:
                    for a in range(3): m.quad(*[q([tuple(p)])[0] for p in (L[i][a], L[j][a], L[j][a + 1], L[i][a + 1])], w, up, (0, -1, .2))
def sandal(m, F, top, ground, straps, sole=((84, 62, 46), (120, 92, 68), (142, 112, 84)), strap=((28, 30, 52), (44, 48, 78)), r=5.5):
    """Sandália de tira: placa lisa sob o pé e tiras. F: (x0, x1, pf, pb); straps: caminhos (x, linha, profundidade) na folha, do dedo para os lados."""
    from build_skins import foot
    O = np.array(foot(*F)); c = O.mean(0)
    for s in 'RL':
        q = (lambda r: r) if s == 'R' else mirror; w = rigid('foot' + s); R = [q([(-x, y, z) for x, z in c + (O - c) * k]) for y, k in ((top, .99), (top + 2, 1.02), (ground - 2, 1.0), (ground, .97))]
        with tag(m, f'leg{s}slab'): m.loft(R, w, solid(*sole))
        with tag(m, f'leg{s}strap'):
            for path in straps: rope(m, [q([(x - B.CX, y, B.ZL - z)])[0] for x, y, z in path], [r * .7, *[r] * (len(path) - 2), r * .9], solid(*strap), w, n=6)
def patch(m, s, box, lift, w, name, y=None):
    """Bolso em relevo na lateral de uma perna ou manga. box: [(linha, pf, pb, distância do eixo)]; lift: quanto sai."""
    k = 1 if s == 'L' else -1; G = [[(k * (d + u), y, B.ZL - z) for z in (a, b)] for y, a, b, d in box for u in (0,)]; O = [[(p[0] + k * lift, *p[1:]) for p in r] for r in G]; I = [[(p[0] - k * 5, *p[1:]) for p in r] for r in G]
    with tag(m, name):
        for i in range(len(O) - 1):
            m.quad(O[i][0], O[i][1], O[i + 1][1], O[i + 1][0], w(s), P(), (k, 0, 0))
            for j in (0, 1): m.quad(I[i][j], I[i + 1][j], O[i + 1][j], O[i][j], w(s), P(), (0, 0, 1 if j == 0 else -1))
        for i, u in ((0, -1), (-1, 1)): m.quad(I[i][0], I[i][1], O[i][1], O[i][0], w(s), P(), (0, u, 0))
def gloves(m, y, x, pf, pb, k=1., **kw): pair(m, y, x, pf, pb, k=k, **kw)

# ---- cabeça
def neck_(m, T, name='neck'):
    with tag(m, name): nape(m, T, P('fb'))
def hairdo(m, sh, tones_, rows, cols, front=None, low=(), inset=40, tuck=None, locks=(), out=1.03, e=None):
    """Casca do cabelo pelo contorno da folha. rows: linhas em que a silhueta é só cabelo; low: (linha, meia largura, pf, pb) daí para baixo; cols: (ângulo, linha final)."""
    V = [(y, w, B.ZL - f, B.ZL - b) for y, (w, f, b) in ((y, outline(sh, y)) for y in rows)]; V = [(y, max(w - 3, 8), a + 3, b - 3) for y, w, a, b in V] + list(low); dk, hr = solid(*tones_[:2]), solid(*tones_)
    wig(m, sh, cols, V, dk, hr, tuck=tuck or (lambda a: 2), inset=inset)
    if locks: fringe(m, V, locks, hr, out=out)
    return V
def mitten(m, T, thumb, skin):
    """Luva sem dedos. T: (linha, x0, x1, pf, pb) da metade esquerda, do punho à ponta; thumb: caminho (x, y, z) do polegar no lado direito do personagem."""
    for s in 'RL':
        q = (lambda r: r) if s == 'R' else mirror; w = rigid('hand' + s); R = [q(oval(y, a - B.CX, b - B.CX, *Zs(f, g), 12, 2.3)) for y, a, b, f, g in curve(T, 9)]
        with tag(m, 'hand' + s): m.loft(R, w, P(front_bias=1.0)); rope(m, [q([p])[0] for p in thumb], [9, 11, 9.5, 5], P(front_bias=1.0), w, n=8)
def plane(m, c, pts, thick, weight, paint, normal):
    """Placa de contorno livre em qualquer inclinação. pts: (de lado, para baixo) em volta de c."""
    o = np.array(normal, float); o /= np.linalg.norm(o); u = np.cross((0, 1, 0), o); u /= np.linalg.norm(u); v = np.cross(o, u); v *= -1 if v[1] < 0 else 1; c = np.array(c, float); flat(m, [c + u * a + v * b for a, b in pts], thick, weight, paint, o)
