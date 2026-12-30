"""Encaixe fino: leva a malha de um personagem até o contorno da folha nas quatro vistas e refaz a pintura peça por peça.

1. `Raw` guarda a malha em pixels da folha, com vértices soldados.
2. `conform` empurra os vértices até a silhueta de cada vista bater com o desenho (contorno contra contorno, com rigidez entre vizinhos).
3. `bake` descobre, em cada vista, que peça aparece em cada pixel; cada peça só recebe tinta dos pixels que são dela, e o que a folha
   esconde (tronco atrás do braço, coxa atrás da mão) é completado com as cores da própria peça."""
import math
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage, sparse
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree
import build_characters as B

AXIS = ((0, 1), (2, 1), (0, 1), (2, 1))                       # coordenadas do modelo que cada vista mostra
def sign(v): return (1, B.SIDE1, -1, 1)[v]
def origin(v): return (B.CX, B.ZL, B.CB, B.ZR)[v]
FACE = np.array([(0, 0, 1), (1, 0, 0), (0, 0, -1), (-1, 0, 0)], float)   # para onde olha quem está sendo visto em cada vista

def column(sh, v):
    f = Fit.__new__(Fit); f.sh = sh; return f.vis(v)
def align(sh, log=None):
    """Põe costas e lado direito no mesmo eixo e tamanho das vistas espelhadas (frente e lado esquerdo): deslocamento e escala que melhor sobrepõem as silhuetas."""
    H, W = sh.mask.shape; M = [column(sh, v) for v in range(4)]; a0 = sh.a.copy(); a, mask = sh.a.copy(), sh.mask.copy(); hole = getattr(sh, 'hole', None); g = np.arange(-165, 165, 2) + .5; yy = np.arange(1, H, 2) + .5; done = []
    def look(v, dx, dy, sx, sy): x = origin(v) + dx + sign(v) * g * sx; y = 512 + dy + (yy - 512) * sy; return M[v][np.clip(y, 0, H - 1).astype(int)[:, None], np.clip(x, 0, W - 1).astype(int)[None]]
    for r, v in ((0, 2), (1, 3)):
        ref = look(r, 0, 0, 1, 1); err = lambda p: (ref ^ look(v, *p)).sum(); p = min(((dx, 0, 1, 1) for dx in range(-20, 21, 2)), key=err); step = [2, 2, .01, .01]
        for _ in range(4):
            for _ in range(6):
                q = min((tuple(p[k] + (d * step[k] if k == j else 0) for k in range(4)) for j in range(4) for d in (-1, 0, 1)), key=err)
                if q == p: break
                p = q
            step = [t / 2 for t in step]
        dx, dy, sx, sy = p; c = M[v].any(0).nonzero()[0]; x0, x1 = max(c.min() - 14, 0), min(c.max() + 15, W); X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(H) + .5); o = origin(v); co = [512 + dy + (Y - 512) * sy - .5, o + dx + (X - o) * sx - .5]
        far = ndimage.binary_dilation(M[v], iterations=3); m = ndimage.map_coordinates(M[v].astype(float), co, order=1) > .5
        for k in range(3): a[:, x0:x1, k] = np.clip(ndimage.map_coordinates(np.where(far, a0[..., k], 0).astype(float), co, order=1), 0, 255)
        mask[:, x0:x1] = m
        if hole is not None: h2 = ndimage.map_coordinates(hole.astype(float), co, order=1) > .3; hole = hole.copy(); hole[:, x0:x1] = h2
        done.append((round(err((0, 0, 1, 1)) / ref.sum(), 3), round(err(p) / ref.sum(), 3), tuple(round(t, 3) for t in p)))
    sh.a, sh.mask = a, mask
    if hole is not None: sh.hole = hole
    return done

class Raw(B.Mesh):
    """Mesh que também guarda cada triângulo em pixels, com o tipo de pintura."""
    def __init__(self): super().__init__(); self.T, self.TW, self.K, self.O = [], [], [], []; self.tag = None
    def tri(self, a, b, c, weight, paint, out=None):
        n0 = len(self.P); super().tri(a, b, c, weight, paint, out)
        if len(self.P) == n0: return
        s = B.SCALE; self.T.append([(p[0] / s, B.GROUND - p[1] / s, p[2] / s) for p in self.P[-3:]]); self.TW.append((self.J[-3:], self.W[-3:]))
        v = self.UV[-1][1] * B.ATLAS_H; self.K.append('solid' if v >= B.SW_Y else 'hair' if v >= B.HAIR_Y0 else 'head' if v >= B.HEAD_Y0 else 'sheet'); self.O.append(self.tag)

class Fit:
    def __init__(self, m, sh):
        self.m, self.sh = m, sh; T = np.array(m.T, float).reshape(-1, 3); key = np.round(T * 20).astype(np.int64)
        _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
        self.V = T[first]; self.F = inv.reshape(-1, 3); nb = len(B.JOINTS); J = np.array([t[0] for t in m.TW]).reshape(-1, 4); W = np.array([t[1] for t in m.TW], float).reshape(-1, 4)
        S = np.zeros((len(T), nb)); np.add.at(S, (np.arange(len(T))[:, None], J), W); self.S = S[first]; self.uv = np.array(m.UV).reshape(-1, 3, 2); self.N0 = np.array(m.N).reshape(-1, 3, 3)
        self.kind = np.array(m.K); self.tag = np.array([t or '' for t in m.O], object); ok = (self.F[:, 0] != self.F[:, 1]) & (self.F[:, 1] != self.F[:, 2]) & (self.F[:, 0] != self.F[:, 2]); self.keep(ok); self.groups()
    def keep(self, ok):
        for k in ('F', 'uv', 'kind', 'N0', 'tag'): setattr(self, k, getattr(self, k)[ok])
        for k in ('group', 'comp'):
            if hasattr(self, k): setattr(self, k, getattr(self, k)[ok])
    KEYS = ('F', 'uv', 'kind', 'N0', 'tag', 'group', 'comp')
    def aside(self, sel):
        """Guarda peças que a folha não mostra (mão escondida, asas): não tapam nem puxam nada e voltam com cor lisa em back()."""
        self.A = {k: getattr(self, k)[sel] for k in self.KEYS}; self.keep(~sel)
    def back(self):
        if not hasattr(self, 'A'): return
        n = len(self.F); [setattr(self, k, np.concatenate([getattr(self, k), self.A[k]])) for k in self.KEYS]; self.extra = np.arange(len(self.F)) >= n
    def groups(self):
        """Peças: componentes ligados da malha; fios de cabelo, dedos e afins viram uma peça só."""
        n = len(self.V); F = self.F; g = sparse.coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), (n, n)); _, lab = sparse.csgraph.connected_components(g, directed=False); self.comp = lab[F[:, 0]]
        name = np.empty(len(F), object); JI = B.JI
        for c in np.unique(self.comp):
            f = self.comp == c; v = np.unique(F[f]); w = self.S[v].mean(0); s = 'L' if self.V[v, 0].mean() > 0 else 'R'; b = lambda *q: sum(w[JI[x + y]] for x in q for y in ('L', 'R')); tag = next((t for t in self.tag[f] if t), '')
            if w[len(JI) - getattr(self.m, 'more', 0):].sum() > .3: name[f] = 'extra'; continue
            if tag: name[f] = 'hair' if tag in ('scalp', 'bang') else tag + (s if tag in ('hand', 'shoe', 'ear') else str(c) if tag in ('collar', 'button', 'torus') else ''); continue
            kinds = self.kind[f]
            if b('hand') > .5: name[f] = 'hand' + s
            elif b('foot') > .5: name[f] = f'shoe{s}'
            elif w[JI['head']] > .5: name[f] = 'hair' if 'hair' in kinds else 'face' if 'head' in kinds else f'gear{c}'
            elif b('upperArm', 'lowerArm') > .5: name[f] = f'arm{s}{c}'
            elif b('upperLeg', 'lowerLeg') > .5 and abs(np.sign(self.V[v, 0]).mean()) > .8: name[f] = f'leg{s}{c}'
            else: name[f] = f'body{c}'
        self.group = name
    # ---- subdivisão das arestas longas, para o contorno poder dobrar
    def split(self, longest=24, times=3, skip=(), only=None, where=None):
        for _ in range(times):
            F, V = self.F, self.V; no = np.isin(self.group, list(skip)); E = np.sort(np.stack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1), 2); L = np.linalg.norm(V[E[..., 0]] - V[E[..., 1]], axis=2); long = (L > longest) & ~no[:, None]; long &= np.isin(self.tag, only)[:, None] if only else True
            if where: long &= where(V[F].mean(1))[:, None]
            if not long.any(): return
            u, inv = np.unique(E.reshape(-1, 2), axis=0, return_inverse=True); inv = inv.reshape(-1, 3); hit = np.zeros(len(u), bool); hit[inv[long]] = True; mid = np.full(len(u), -1); mid[hit] = len(V) + np.arange(hit.sum())
            self.V = np.r_[V, (V[u[hit, 0]] + V[u[hit, 1]]) / 2]; self.S = np.r_[self.S, (self.S[u[hit, 0]] + self.S[u[hit, 1]]) / 2]; out = {k: [] for k in ('F', 'uv', 'N0', 'src')}
            for i, f in enumerate(F):
                m = mid[inv[i]]; P = [(f[k], self.uv[i, k], self.N0[i, k]) for k in range(3)]; M = [(m[k], (self.uv[i, k] + self.uv[i, (k + 1) % 3]) / 2, (self.N0[i, k] + self.N0[i, (k + 1) % 3]) / 2) if m[k] >= 0 else None for k in range(3)]
                poly = [q for k in range(3) for q in (P[k], M[k]) if q is not None]
                if len(poly) == 3: tris = [poly]
                elif len(poly) == 6: tris = [(P[0], M[0], M[2]), (M[0], P[1], M[1]), (M[2], M[1], P[2]), (M[0], M[1], M[2])]
                else:
                    k = next(j for j in range(3) if M[j] is not None and (len(poly) == 4 or M[(j + 1) % 3] is not None)); a, b, c, m0, m1 = P[k], P[(k + 1) % 3], P[(k + 2) % 3], M[k], M[(k + 1) % 3]
                    tris = [(a, m0, c), (m0, b, c)] if len(poly) == 4 else [(m0, b, m1), (a, m0, m1), (a, m1, c)]
                for t in tris: out['F'].append([q[0] for q in t]); out['uv'].append([q[1] for q in t]); out['N0'].append([q[2] for q in t]); out['src'].append(i)
            s = np.array(out['src']); self.F = np.array(out['F']); self.uv = np.array(out['uv']); self.N0 = np.array(out['N0']); self.kind = self.kind[s]; self.tag = self.tag[s]; self.group = self.group[s]; self.comp = self.comp[s]
    def trim(self, tag, masks):
        """Corta da casca do cabelo o que a folha mostra como rosto, nas vistas para as quais a face olha."""
        n, _ = self.normals(); c = self.V[self.F].mean(1); bad = np.zeros(len(self.F), bool); votes = np.zeros((len(self.F), 2))
        for v, M in masks.items():
            d = n @ FACE[v]; q = self.view(v, c); x, y = np.clip(q[:, 0], 0, M.shape[1] - 1).astype(int), np.clip(q[:, 1], 0, M.shape[0] - 1).astype(int); w = np.where(d > .25, d ** 2, 0); votes[:, 0] += w * ~M[y, x]; votes[:, 1] += w
        bad = np.isin(self.tag, tag) & (votes[:, 0] > .5 * votes[:, 1]) & (votes[:, 1] > 0); self.keep(~bad); return int(bad.sum())
    def clip(self, tags, masks, cz, grow=0., y1=1e9):
        """Recorta as peças pela linha exata do desenho: masks {vista: onde a folha mostra pele do rosto}. Cada vértice é julgado pela vista do lado da cabeça em que ele está; o triângulo que cruza a linha é cortado nela."""
        sel = np.isin(self.tag, tags); vs = np.unique(self.F[sel]); V = self.V[vs]; d = np.c_[V[:, 0], V[:, 2] - cz]; d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; f = np.zeros(len(self.V)); acc = np.zeros(len(vs))
        for v, M in masks.items():
            w = np.maximum(d @ FACE[v][[0, 2]], 0) ** 3; D = ndimage.gaussian_filter(ndimage.distance_transform_edt(~M) - ndimage.distance_transform_edt(M), .9) + grow; q = self.view(v, V); acc += w * ndimage.map_coordinates(np.clip(D, -9, 9), [q[:, 1] - .5, q[:, 0] - .5], order=1, mode='nearest')
        f[vs] = np.where(V[:, 1] > y1, 9, acc); f[abs(f) < 1e-6] = 1e-6; s = f[self.F]; inn = (s > 0).sum(1); out = sel & (inn == 0); cut = np.where(sel & (inn > 0) & (inn < 3))[0]; NV, NS, new = [], [], {}
        def mid(a, b):
            k = (min(a, b), max(a, b))
            if k not in new: t = f[a] / (f[a] - f[b]); new[k] = len(self.V) + len(NV); NV.append(self.V[a] + (self.V[b] - self.V[a]) * t); NS.append(self.S[a] + (self.S[b] - self.S[a]) * t)
            return new[k]
        O = {k: [] for k in ('F', 'uv', 'N0')}; src = []
        for i in cut:
            F, uv, N = self.F[i], self.uv[i], self.N0[i]; one = inn[i] == 1; k = int(np.where((s[i] > 0) == one)[0][0]); a, b, c = k, (k + 1) % 3, (k + 2) % 3; ab, ac = mid(F[a], F[b]), mid(F[a], F[c])
            for t in ([(F[a], a), (ab, a), (ac, a)],) if one else ([(ab, b), (F[b], b), (F[c], c)], [(ab, b), (F[c], c), (ac, c)]): O['F'].append([q[0] for q in t]); O['uv'].append([uv[q[1]] for q in t]); O['N0'].append([N[q[1]] for q in t]); src.append(i)
        ok = ~out; ok[cut] = False; extra = {k: getattr(self, k)[src] for k in ('kind', 'tag', 'group', 'comp')} if src else None; self.keep(ok)
        if src:
            self.V = np.r_[self.V, NV]; self.S = np.r_[self.S, NS]; [setattr(self, k, np.concatenate([getattr(self, k), np.array(O[k])])) for k in O]; [setattr(self, k, np.concatenate([getattr(self, k), extra[k]])) for k in extra]
        i = np.where(np.isin(self.tag, tags))[0]; F = self.F[i]; n = len(self.V); lab = sparse.csgraph.connected_components(sparse.coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), (n, n)), directed=False)[1][F[:, 0]]; area = np.bincount(lab, self.normals()[1][i], minlength=n); ok = np.ones(len(self.F), bool); ok[i[area[lab] < 160]] = False; self.keep(ok)      # retalhos soltos
        return self
    def tuck(self, down=9):
        """Barra da perna que ficou acima do calçado desce para dentro dele: não sobra fresta no tornozelo."""
        for s in 'LR':
            q = np.unique(self.F[self.group == 'shoe' + s])
            if not len(q): continue
            top = self.V[q, 1].min(); c = self.V[q][self.V[q, 1] < top + 8].mean(0)
            for g in set(self.group):
                if not g.startswith('leg' + s): continue
                v = np.unique(self.F[self.group == g]); y = self.V[v, 1].max()
                if top - 14 < y < top + 5: e = v[self.V[v, 1] > y - 3]; self.V[e, 1] = top + down; self.V[e, 0] = c[0] + (self.V[e, 0] - c[0]) * .93; self.V[e, 2] = c[2] + (self.V[e, 2] - c[2]) * .93
        return self
    # ---- desenho das peças em cada vista
    def view(self, v, V=None): V = self.V if V is None else V; a, _ = AXIS[v]; return np.c_[origin(v) + sign(v) * V[:, a], V[:, 1]]
    def raster(self, v, which=None, V=None):
        """Índice do triângulo da frente em cada pixel (-1: vazio)."""
        H, W = self.sh.a.shape[:2]; V = self.V if V is None else V; q = self.view(v, V); d = V @ FACE[v]; idx = np.arange(len(self.F)) if which is None else np.where(which)[0]; P = q[self.F[idx]]; D = d[self.F[idx]]
        lo = np.maximum(np.ceil(P.min(1) - .5), 0).astype(int); hi = np.minimum(np.floor(P.max(1) - .5), (W - 1, H - 1)).astype(int); n = np.maximum(hi - lo + 1, 0); cnt = n[:, 0] * n[:, 1]; r = np.repeat(np.arange(len(idx)), cnt); k = np.arange(cnt.sum()) - np.repeat(np.cumsum(cnt) - cnt, cnt)
        x = lo[r, 0] + k % np.maximum(n[r, 0], 1); y = lo[r, 1] + k // np.maximum(n[r, 0], 1); A, Bq, C = P[r, 0], P[r, 1], P[r, 2]; px, py = x + .5, y + .5
        area = (Bq[:, 0] - A[:, 0]) * (C[:, 1] - A[:, 1]) - (C[:, 0] - A[:, 0]) * (Bq[:, 1] - A[:, 1]); area = np.where(abs(area) < 1e-9, 1e-9, area)
        w1 = ((px - A[:, 0]) * (C[:, 1] - A[:, 1]) - (C[:, 0] - A[:, 0]) * (py - A[:, 1])) / area; w2 = ((Bq[:, 0] - A[:, 0]) * (py - A[:, 1]) - (px - A[:, 0]) * (Bq[:, 1] - A[:, 1])) / area; w0 = 1 - w1 - w2
        ok = (w0 >= -1e-6) & (w1 >= -1e-6) & (w2 >= -1e-6); r, x, y, w0, w1, w2 = (t[ok] for t in (r, x, y, w0, w1, w2)); z = w0 * D[r, 0] + w1 * D[r, 1] + w2 * D[r, 2]; o = np.argsort(z, kind='stable'); pix = y[o] * W + x[o]
        I = np.full(H * W, -1); I[pix] = idx[r[o]]; bw = np.zeros((H * W, 3)); bw[pix] = np.c_[w0, w1, w2][o]; return I.reshape(H, W), bw.reshape(H, W, 3)
    @staticmethod
    def contour(mask, sig=1.6):
        """Pontos do contorno (x, y) e a normal de cada um."""
        e = mask & ~ndimage.binary_erosion(mask); y, x = np.where(e); g = ndimage.gaussian_filter(mask.astype(float), sig); gy, gx = np.gradient(g); n = -np.c_[gx[y, x], gy[y, x]]; return np.c_[x + .5, y + .5], n / (np.linalg.norm(n, axis=1)[:, None] + 1e-9)
    def conform(self, targets, steps=6, reach=16, stiff=3., bend=6., hold=.004, link=1.0, fixed=()):
        """targets: lista de (vista, máscara da folha, peças ou None = figura toda, peso). Cada passo casa contorno com contorno e resolve os deslocamentos."""
        n = len(self.V); F = self.F; E = np.unique(np.sort(np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1), axis=0); L = np.linalg.norm(self.V[E[:, 0]] - self.V[E[:, 1]], axis=1); we = np.clip(14 / (L + 2), .5, 4)
        d, j = cKDTree(self.V).query(self.V, 5); i = np.repeat(np.arange(n), 4); j = j[:, 1:].reshape(-1); d = d[:, 1:].reshape(-1); near = d < 14; E = np.r_[E, np.c_[i, j][near]]; we = np.r_[we, link * np.clip(4 / (d[near] + 2), 0, 1.2)]
        G = sparse.coo_matrix((np.r_[we, -we], (np.r_[np.arange(len(E))] .tolist() * 2, np.r_[E[:, 0], E[:, 1]])), (len(E), n)).tocsr(); K = G.T @ G; dg = sparse.diags(1 / np.maximum(K.diagonal(), 1e-9)); reg = stiff * K + bend * (K @ dg @ dg @ K); U = np.zeros((n, 3)); stay = np.full(n, hold)
        if len(fixed): stay[np.unique(F[np.isin(self.group, list(fixed))])] = 1e4
        reg = reg + sparse.diags(stay); T = [(v, *self.contour(M), g, w) for v, M, g, w in targets]; self.log = []
        for s in range(steps):
            R = reach * (1 - .55 * s / max(1, steps - 1)); A = [[], [], []]; e = []; full = {}
            for v, tp, tn, g, wt in T:
                if v not in full: full[v] = self.raster(v)
                I, bw = full[v]; M = I >= 0 if g is None else (I >= 0) & np.isin(self.group[np.maximum(I, 0)], list(g))
                if M.sum() < 30: continue
                p, nn = self.contour(M); a = 11.; ta, tb = cKDTree(np.c_[tp, tn * a]), cKDTree(np.c_[p, nn * a]); da, ja = ta.query(np.c_[p, nn * a]); db, jb = tb.query(np.c_[tp, tn * a]); ok, ob = da < R, db < R
                src = np.r_[np.arange(len(p))[ok], jb[ob]]; dst = np.r_[tp[ja[ok]], tp[ob]]; D = dst - p[src]; e.append(np.abs(np.r_[da[ok], db[ob]]).mean() if len(src) else 0)
                x, y = (p[src] - .5).astype(int).T; t = I[y, x]; b = bw[y, x]; ax = AXIS[v]
                A[ax[0]].append((F[t], b, D[:, 0] * sign(v), wt)); A[1].append((F[t], b, D[:, 1], wt))
            dl = np.zeros((n, 3))
            for c in range(3):
                if not A[c]: continue
                f = np.concatenate([q[0] for q in A[c]]); b = np.concatenate([q[1] for q in A[c]]); r = np.concatenate([q[2] for q in A[c]]); w = np.concatenate([np.full(len(q[0]), q[3]) for q in A[c]]) * .5; k = len(f)
                M = sparse.coo_matrix((b.reshape(-1), (np.repeat(np.arange(k), 3), f.reshape(-1))), (k, n)).tocsr(); Mw = M.multiply(w[:, None]).tocsr(); dl[:, c] = spsolve((Mw.T @ M + reg).tocsc(), Mw.T @ r - reg @ U[:, c])
            self.V = self.V + dl; U += dl; self.log.append(round(float(np.mean(e)), 2) if e else 0)
        return self
    def calm(self, V0, tags=('body', 'arm', 'leg'), r=36, lim=5.):
        """Tira bicos do encaixe: o deslocamento de cada vértice não pode fugir muito da mediana dos vizinhos da mesma peça (o vão entre braço e tronco puxava pontas)."""
        for g in set(self.group):
            if not g.startswith(tags): continue
            v = np.unique(self.F[self.group == g])
            if len(v) < 12: continue
            d = self.V[v] - V0[v]; _, j = cKDTree(V0[v]).query(V0[v], min(24, len(v)), distance_upper_bound=r); D = np.concatenate([d, np.full((1, 3), np.nan)])[j]; med = np.nanmedian(D, 1); self.V[v] = V0[v] + med + np.clip(d - med, -lim, lim)
        return self
    def under(self, low, top, d=6.):
        """Roupa de baixo: onde a de cima passa na frente (em qualquer vista), os vértices dela ficam d px atrás. low/top: começos de nome de peça."""
        lo = np.array([g.startswith(tuple(low)) for g in self.group]); hi = np.array([g.startswith(tuple(top)) for g in self.group])
        if not lo.any() or not hi.any(): return self
        u = np.unique(self.F[lo])
        for v in range(4):
            I, bw = self.raster(v, hi); ok = I >= 0; dep = np.zeros(I.shape); dep[ok] = ((self.V @ FACE[v])[self.F[I[ok]]] * bw[ok]).sum(1); near = ndimage.distance_transform_edt(~ok, return_indices=True); q = self.view(v)[u]; x, y = np.clip(q[:, 0], 0, I.shape[1] - 1).astype(int), np.clip(q[:, 1], 0, I.shape[0] - 1).astype(int)
            D = dep[near[1][0], near[1][1]][y, x]; t = self.V[u] @ FACE[v]; hit = (near[0][y, x] < 7) & (t > D - d) & (t < D + 40); self.V[u[hit]] += (D - d - t)[hit][:, None] * FACE[v]
        return self
    def level(self, y0):
        """Sola reta no chão: o desenho mostra o pé um pouco de cima, com o bico mais baixo que o calcanhar."""
        for s in 'LR':
            v = np.unique(self.F[self.group == 'shoe' + s])
            if not len(v): continue
            c = self.V[v]; yb = c[:, 1].max(); z = c[:, 2]; b = np.array([c[abs(z - t) < 14, 1].max() if (abs(z - t) < 14).any() else yb for t in z]); k = np.clip((c[:, 1] - (b - 34)) / 34, 0, 1); self.V[v, 1] += (y0 - b) * k * (b > yb - 26)
        return self
    def seat(self, lim=26):
        """O braço de cada lado vai para onde a folha o desenha: a mão manda (de frente dá x e altura, de lado dá a profundidade) e o deslocamento cresce do ombro ao punho."""
        self.label(reach=34, pull=1.2); JI = B.JI; log = {}
        for s in 'LR':
            w = sum(self.S[:, JI[b + s]] for b in ('upperArm', 'lowerArm', 'hand')); g = 'hand' + s
            if g not in self.names: continue
            k = self.names.index(g); v0 = np.unique(self.F[self.group == g]); y0, y1 = self.V[v0, 1].min(), self.V[v0, 1].max(); top = self.V[w > .6, 1].min(); d = np.zeros(3); n = np.zeros(3)
            for v in (0, 2, 1 if s == 'L' else 3):
                I = self.raster(v)[0]; A = (I >= 0) & (self.group[np.maximum(I, 0)] == g); M = self.L[v] == k; c = int(y0 + (y1 - y0) * .35); A[:c] = False; M = ndimage.binary_opening(M); M[:c] = False; l, q = ndimage.label(M)
                if q > 1: z = ndimage.sum(M, l, range(1, q + 1)); M = l == 1 + int(z.argmax())
                if A.sum() < 60 or M.sum() < 60: continue
                mid = lambda m: np.array([np.mean(np.percentile(np.where(m)[1], (6, 94))), np.percentile(np.where(m)[0], 97)]); e = mid(M) - mid(A); a = AXIS[v][0]; d[a] += e[0] * sign(v); n[a] += 1; d[1] += e[1]; n[1] += 1
            d = np.clip(d / np.maximum(n, 1), -lim, lim); d[1] = np.clip(d[1], -8, 8); u = np.clip((self.V[:, 1] - top - 40) / (y0 - top - 40), 0, 1); self.V += (w * u)[:, None] * d; log[s] = d.round(1).tolist(); J = self.m.joints
            for b, t in (('hand', 1.), ('lowerArm', .45)):
                p = J.get(b + s) or (lambda q: (-q[0], q[1], q[2]))(J[b + 'R'])
                if b + 'L' not in J: J[b + 'L'] = (-J[b + 'R'][0], *J[b + 'R'][1:])
                J[b + s] = tuple(float(q) for q in np.array(p) + d * t)
        return log
    # ---- que peça é cada pixel da folha
    def label(self, reach=14, pull=2.2, merge=lambda g: g[:-1] if g.startswith(('hand', 'shoe', 'ear')) else g):
        """Para cada vista, a peça de cada pixel: perto de onde a malha a mostra e com a cor dela. Devolve índices em self.names (-1: fundo)."""
        names = sorted(set(self.group)); self.names = names; ix = {g: i for i, g in enumerate(names)}; gi = np.array([ix[g] for g in self.group]); a = self.sh.a.astype(int); q = (a // 12); code = q[..., 0] * 484 + q[..., 1] * 22 + q[..., 2]; fams = sorted(set(merge(g) for g in names)); hist = {f: np.zeros((22, 22, 22)) for f in fams}; vis = []
        for v in range(4):
            I = self.raster(v)[0]; L = np.where(I >= 0, gi[np.maximum(I, 0)], -1); vis.append(L); M = self.vis(v)
            for g in names:
                m = L == ix[g]
                if m.sum() < 25: continue
                k = 5 if m.sum() > 1500 else 3 if m.sum() > 400 else 1; e = ndimage.binary_erosion(m, iterations=k) & M; c = code[e if e.sum() > 20 else m & M]; h = np.bincount(c, minlength=22 ** 3).reshape(22, 22, 22); hist[merge(g)] += h
        prob = {}
        for f in fams: h = ndimage.gaussian_filter(hist[f], .7); prob[f] = np.log(h / max(h.sum(), 1) + 2e-4).reshape(-1)
        skin = None
        if getattr(self, 'skin', None):                        # pele da cabeça, com olhos e boca dentro: nunca é cabelo
            r = self.skin(a); y = np.where(np.isin(np.array(names), ['face']))[0]; y1 = max((np.where((l == y[0]).any(1))[0].max() if len(y) and (l == y[0]).any() else 0) for l in vis) + 26; r[y1:] = False; r = ndimage.binary_opening(r, iterations=1); skin = ndimage.binary_fill_holes(ndimage.binary_closing(r, iterations=5) | ndimage.binary_closing(r, np.ones((29, 1)))) | r; self.S1 = skin
        out = []
        for v in range(4):
            M = self.vis(v); L = vis[v]; best = np.full(M.shape, -99.); lab = np.full(M.shape, -1); fam = {}
            for g in names:
                m = L == ix[g]
                if m.sum() < 12: continue
                ys, xs = np.where(m); y0, y1, x0, x1 = max(ys.min() - reach - 2, 0), ys.max() + reach + 3, max(xs.min() - reach - 2, 0), xs.max() + reach + 3; w = m[y0:y1, x0:x1]; d = ndimage.distance_transform_edt(~w); din = ndimage.distance_transform_edt(w); sc = prob[merge(g)][code[y0:y1, x0:x1]] - pull * np.maximum(d - 1, 0) / 4 + .5 * np.minimum(din, 5) / 4; sc = sc + (0 if skin is None else np.where(skin[y0:y1, x0:x1], -14, 0) if g == 'hair' else np.where(skin[y0:y1, x0:x1], 5, -2.5) if g in ('face', 'earL', 'earR', 'neck', 'nape') else 0); sc = ndimage.uniform_filter(sc, 3); far = g in ('face', 'earL', 'earR') and skin is not None; sc[d > (30 if far else reach)] = -99
                if g == 'hair' and skin is not None: sc[skin[y0:y1, x0:x1]] = -99
                b = best[y0:y1, x0:x1]; t = sc > b; b[t] = sc[t]; lab[y0:y1, x0:x1][t] = ix[g]
            lab[~M | (best < -60) | getattr(self.sh, 'hole', np.zeros_like(M))] = -1
            for i in range(len(names)):                       # respingos: ilhas pequenas longe do corpo da peça ficam sem dono
                l, k = ndimage.label(lab == i)
                if k > 1: z = ndimage.sum(lab == i, l, range(1, k + 1)); lab[np.isin(l, 1 + np.where((z < 160) & (z < .12 * z.max()))[0])] = -1
            out.append(lab)
        self.L = out; return self
    def part(self, v, *pre):
        ok = [i for i, g in enumerate(self.names) if g.startswith(pre)]; m = np.isin(self.L[v], ok); m = ndimage.binary_opening(m, iterations=1); l, n = ndimage.label(m)
        if n < 2: return m
        z = ndimage.sum(m, l, range(1, n + 1)); return np.isin(l, 1 + np.where(z > max(40, .06 * z.max()))[0])
    # ---- pintura
    def normals(self):
        P = self.V[self.F] * np.array([1, -1, 1]); n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); L = np.linalg.norm(n, axis=1); return n / np.maximum(L, 1e-9)[:, None], L / 2
    def outward(self):
        """Mantém cada face virada para o mesmo lado de antes do encaixe."""
        n, _ = self.normals(); s = (n * self.N0.mean(1)).sum(1); flip = s < 0; flip &= ~np.isin(self.group, ['face']); self.F[flip] = self.F[flip][:, [0, 2, 1]]; self.uv[flip] = self.uv[flip][:, [0, 2, 1]]; self.N0[flip] = self.N0[flip][:, [0, 2, 1]]
    @staticmethod
    def fill(img, ok, src=None):
        """Completa os pixels que a folha não mostra: cor do vizinho perto da borda, média suave da peça mais para dentro."""
        if not ok.any(): return img
        if src is not None and src.sum() > 30:                 # completa só com a cor de base (pele lisa), nunca com olho, boca ou sobrancelha
            smooth = Fit.fill(img, src); t = np.clip(ndimage.distance_transform_edt(~ok) / 1.5, 0, 1)[..., None]; return np.where(ok[..., None], img, smooth * t + img * (1 - t) * 0 + smooth * (1 - t))
        d, idx = ndimage.distance_transform_edt(~ok, return_indices=True); near = img[idx[0], idx[1]].astype(float); w = ok.astype(float); acc = near.copy(); s = 6.
        num = np.stack([ndimage.gaussian_filter(img[..., c] * w, s) for c in range(3)], -1); den = ndimage.gaussian_filter(w, s)[..., None]; far = np.where(den > 1e-3, num / np.maximum(den, 1e-6), 0); have = den[..., 0] > 1e-3; s = 20.
        num = np.stack([ndimage.gaussian_filter(img[..., c] * w, s) for c in range(3)], -1); den2 = ndimage.gaussian_filter(w, s)[..., None]; wide = np.where(den2 > 1e-4, num / np.maximum(den2, 1e-7), np.median(img[ok], 0)); far = np.where(have[..., None] & (d[..., None] < 14), far, wide)
        t = np.clip((d - 3) / 8, 0, 1)[..., None]; out = np.where(ok[..., None], img, near * (1 - t) + far * t); return ndimage.gaussian_filter(out, (.0, .0, 0)) if False else out
    def bake(self, scale=None, head_scale=2.5, bias=None, erode=2, size=(2048, 2048), views=None, reject=None, share=None, flat=(), smooth=2, bases=None, side_from=None, seal=0):
        """Escolhe a vista de cada face, recorta a tinta de cada peça e monta o atlas. bias: {peça: preferência pela frente/costas}."""
        a = self.sh.a; fig = ndimage.binary_erosion(self.sh.mask & ~getattr(self.sh, 'hole', np.zeros_like(self.sh.mask)), iterations=erode); F = self.F; n, area = self.normals(); vn = np.zeros((len(self.V), 3)); np.add.at(vn, F.reshape(-1), np.repeat(n * np.sqrt(area)[:, None], 3, 0)); vn /= np.linalg.norm(vn, axis=1)[:, None] + 1e-9; sn = vn[F].mean(1) + .35 * n; sn /= np.linalg.norm(sn, axis=1)[:, None] + 1e-9; aside = getattr(self, 'extra', np.zeros(len(F), bool)); R = [self.raster(v, ~aside)[0] for v in range(4)]; nt = len(F); own = np.zeros((nt, 4)); tot = np.zeros((nt, 4))
        for v in range(4):
            q = self.view(v)[F]; ar = abs((q[:, 1, 0] - q[:, 0, 0]) * (q[:, 2, 1] - q[:, 0, 1]) - (q[:, 2, 0] - q[:, 0, 0]) * (q[:, 1, 1] - q[:, 0, 1])) / 2; tot[:, v] = ar; c = np.bincount(R[v][R[v] >= 0], minlength=nt); own[:, v] = c
        see = np.where(tot > .5, own / np.maximum(tot, .5), 0).clip(0, 1); dot = np.where((n @ FACE.T) < .02, -.2, sn @ FACE.T); bias = bias or {}; mid = self.V[F].mean(1); fb = np.array([(lambda q: q(*mid[i]) if callable(q) else q)(next((bias[k] for k in bias if g.startswith(k)), 1.0)) for i, g in enumerate(self.group)]); sc = dot.copy(); sc[:, 0] *= fb; sc[:, 2] *= np.where(fb > 1.5, 1, fb)
        # peça lisa que a folha não mostra continua lisa (forros, interior das mangas)
        plain = np.zeros(nt, bool)
        for g in np.unique(self.group):
            f = (self.group == g) & (self.kind == 'solid')
            if f.any(): vis = (own[f].max(1) > .35 * np.maximum(tot[f].max(1), 1)); plain[np.where(f)[0]] = ~vis & (dot[f].max(1) < 2)
            if any(g.startswith(q) for q in flat): plain |= self.group == g
        solid = (self.kind == 'solid'); hair = np.array([g.startswith(('hair', 'hand', 'shoe')) for g in self.group]); plain &= solid & ~hair; plain |= aside
        for v in range(4): sc[:, v] += np.where(dot[:, v] > .2, .30 * see[:, v], 0)
        # média entre faces vizinhas, para as vistas formarem manchas inteiras
        E = np.sort(np.stack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1).reshape(-1, 2), 1); _, inv = np.unique(E, axis=0, return_inverse=True); inv = inv.reshape(-1); t = np.repeat(np.arange(nt), 3); X = sparse.coo_matrix((np.ones(len(t)), (inv, t))).tocsr(); X = X.T @ X; X = X.multiply(sparse.coo_matrix(X > 0)); X.setdiag(0); deg = np.maximum(np.asarray(X.sum(1)).reshape(-1), 1)
        for _ in range(smooth): sc = .6 * sc + .4 * (X @ sc) / deg[:, None]
        L3 = np.linalg.norm(self.V[F][:, [1, 2, 0]] - self.V[F], axis=2); e = np.arange(nt) * 3 + L3.argmax(1); mate = np.arange(nt); by = {}
        for i, k in enumerate(inv[e]): by.setdefault(k, []).append(i)
        for q in by.values():
            if len(q) == 2 and self.group[q[0]] == self.group[q[1]] and n[q[0]] @ n[q[1]] > .5: mate[q[0]], mate[q[1]] = q[1], q[0]
        sc = (sc + sc[mate]) / 2; sc = np.where(dot < .04, -9 + dot, sc); sc = np.where(((dot < .04) & (dot[mate] > .15)), sc[mate], sc); pick = sc.argmax(1)
        # braço, perna, mão e calçado: a face de dentro (atrás do tronco na folha) usa a vista do próprio lado
        side = np.array([1 if g.startswith(('armL', 'legL', 'handL', 'shoeL')) else 3 if g.startswith(('armR', 'legR', 'handR', 'shoeR')) else 0 for g in self.group]); pick = np.where((side > 0) & (pick % 2 == 1), side, pick)
        if views: pick = views(self, pick, n)
        self.pick = pick; k = scale or 4 / 3; jobs = []
        for g in sorted(set(self.group[~plain])):
            for v in range(4):
                f = np.where((self.group == g) & (pick == v) & ~plain)[0]
                if not len(f): continue
                q = self.view(v)[F[f]]; lo = np.floor(q.min((0, 1)) - 3).astype(int); hi = np.ceil(q.max((0, 1)) + 3).astype(int); ks = head_scale if g.startswith(('face', 'hair', 'ear')) else k; jobs.append((g, v, f, lo, hi, ks))
        # recortes empilhados em prateleiras; encolhe tudo por igual até caber
        W, H = size; m = 1.0
        while True:
            pos, x, y, row = {}, 0, 0, 0
            for i in sorted(range(len(jobs)), key=lambda i: -(jobs[i][4] - jobs[i][3])[1] * jobs[i][5]):
                w, h = (np.ceil((jobs[i][4] - jobs[i][3]) * jobs[i][5] * m).astype(int) + 2)
                if x + w > W: x, y, row = 0, y + row, 0
                pos[i] = (x, y, w, h); x += w; row = max(row, h)
            if y + row <= H - 64: break
            m *= .97
        self.fit_scale = m; A = np.zeros((H, W, 3), np.uint8); A[:] = (30, 26, 34); UV = np.zeros((nt, 3, 2)); Hs, Ws = a.shape[:2]
        for i, (g, v, f, lo, hi, ks) in enumerate(jobs):
            self.now = g; x, y, w, h = pos[i]; mine = np.zeros((Hs, Ws), bool); o = R[v] >= 0; mine[o] = self.group[R[v][o]] == g; mine = np.isin(self.L[v], [i for i, q in enumerate(self.names) if q == g or g.startswith(tuple(share or ())) and q.startswith(next(share[k] for k in share if g.startswith(k)))]) if hasattr(self, 'L') else mine; mine = ndimage.binary_closing(mine, iterations=seal) if seal else mine; mine = ndimage.binary_erosion(mine, iterations=1 if mine.sum() < 260 else erode + (mine.sum() > 3000 and not g.startswith(('face', 'hair')))) & fig
            if reject and (rj := next((reject[q] for q in reject if g.startswith(q)), None)): mine &= ~rj(self, a.astype(int), v)
            x0, y0, x1, y1 = max(lo[0], 0), max(lo[1], 0), min(hi[0], Ws), min(hi[1], Hs); pad = 30; X0, Y0, X1, Y1 = max(x0 - pad, 0), max(y0 - pad, 0), min(x1 + pad, Ws), min(y1 + pad, Hs); c, ok = a[Y0:Y1, X0:X1], mine[Y0:Y1, X0:X1]
            if ok.sum() < 12:                                  # a folha não mostra a peça por este lado: usa a cor média dela nas outras vistas
                no = [rj(self, a.astype(int), u) if seal and reject and rj else False for u in range(4)]; col = [a[fig & ~np.asarray(no[u]) & (self.L[u] == self.names.index(g) if hasattr(self, 'L') else (R[u] >= 0) & (self.group[np.maximum(R[u], 0)] == g))] for u in range(4)]; col = np.concatenate(col); col = np.median(col, 0) if len(col) > 20 else self.m.skin[-1] if g.startswith(('hand', 'nape', 'face', 'neck')) and hasattr(self.m, 'skin') else np.median(a[self.sh.mask], 0); c = np.broadcast_to(col, c.shape).astype(float)
            else: c = self.fill(c, ok, ok & base(c.astype(int)) if (base := next(((bases or {})[q] for q in bases or {} if g.startswith(q)), None)) else None)
            im = Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)); full = Image.new('RGB', tuple(int(t) for t in hi - lo)); full.paste(im, (int(X0 - lo[0]), int(Y0 - lo[1])))
            im = full.resize((int(w), int(h)), Image.LANCZOS)
            if ks > 2: im = im.filter(ImageFilter.UnsharpMask(1.6, 70, 2))
            A[y:y + h, x:x + w] = np.asarray(im); q = self.view(v)[F[f]]; UV[f] = ((q - lo) * [w / (hi - lo)[0], h / (hi - lo)[1]] + [x, y]) / [W, H]
        # cores lisas no rodapé
        s = 16
        for i, rgb in enumerate(self.m.swatches): A[H - 64 + i // (W // s) * s:, i % (W // s) * s:(i % (W // s) + 1) * s] = rgb
        cell = np.floor(self.uv[:, 0] * [B.ATLAS, B.ATLAS_H] - [0, B.SW_Y]) // B.SW; num = (cell[:, 1] * (B.ATLAS // B.SW) + cell[:, 0]).astype(int); p = np.where(plain)[0]; num = num[p]; UV[p] = np.stack([(num % (W // s) + .5) * s / W, (H - 64 + (num // (W // s) + .5) * s) / H], 1)[:, None]
        self.UV = UV; self.atlas = Image.fromarray(A); return self
    def write(self, path, name, face_round=True, quality=88):
        """Devolve tudo para uma Mesh comum e grava o .glb."""
        n, area = self.normals(); ok = area > .02; m = B.Mesh(); m.joints = self.m.joints; F = self.F[ok]; V = self.V[F].reshape(-1, 3); m.P = np.c_[V[:, 0] * B.SCALE, (B.GROUND - V[:, 1]) * B.SCALE, V[:, 2] * B.SCALE]
        N = np.repeat(n[ok], 3, 0); f = np.repeat(np.array([g.startswith('face') for g in self.group])[ok], 3); N0 = self.N0[ok].reshape(-1, 3); N[f] = N0[f]; m.N = N; m.UV = self.UV[ok].reshape(-1, 2); S = self.S[F].reshape(-1, len(B.JOINTS)); J = np.argsort(-S, 1)[:, :4]; W = np.take_along_axis(S, J, 1); W[W < .004] = 0; m.J = np.where(W > 0, J, 0); m.W = W / W.sum(1)[:, None]
        import io; b = io.BytesIO(); self.atlas.save(b, 'JPEG', quality=quality, optimize=True); B.write_glb(path, name, m, b.getvalue(), compact=True)
    def score(self):
        """Quanto a silhueta erra em cada vista (área fora do lugar sobre a área da figura)."""
        return [round(float(((self.raster(v)[0] >= 0) ^ self.vis(v)).sum() / self.vis(v).sum()), 4) for v in range(4)]
    def vis(self, v):
        """Máscara da folha só na coluna da vista v."""
        H, W = self.sh.mask.shape; c = sorted((B.CX, B.ZL, B.CB, B.ZR)); o = origin(v); i = c.index(o); x0 = 0 if i == 0 else self.gap(c[i - 1], c[i]); x1 = W if i == 3 else self.gap(c[i], c[i + 1]); M = np.zeros((H, W), bool); M[:, x0:x1] = self.sh.mask[:, x0:x1]; return M
    def gap(self, a, b):
        col = self.sh.mask[:, int(a):int(b)].sum(0); z = np.where(col == col.min())[0]; return int(a) + int(z[len(z) // 2])
