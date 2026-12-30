#!/usr/bin/env python3
"""Gera client/assets/characters/characterNN.glb dos personagens 11 em diante.

Mesmo processo de build_characters.py (medidas em pixels da folha, pintura projetada das quatro vistas),
com as peças de build_skins.py.

Do 13 em diante cada personagem tem o próprio arquivo em tools/cast/, com as peças comuns em tools/cast/parts.py.

Uso:  python3 tools/build_cast.py [11 12 … 41 general]
"""
import importlib, math, sys
import numpy as np
import build_characters as B
from build_characters import (Mesh, Sheet, both, cap, collar, ears, golden, hand, head, oval, project as P, shell, smooth, solid, spike, strand, torus,
                              w_arm, w_leg, w_skirt, w_torso, rigid)
from build_skins import W_NECK, foot, hands, hem, limb, limbs, lining, pants, rings_loft, shoe, side_in, tones

AXES = {11: dict(CX=239.0, CB=1005.0, ZL=626.0, ZR=1385.0, GROUND=1007, HEAD_AT=([235.5, 626, 1002.5, 1374], 15)),
        12: dict(CX=230.0, CB=1003.0, ZL=622.0, ZR=1373.0, GROUND=1007, HEAD_AT=([228.5, 622, 1001.5, 1367], 15))}

def flap(m, xs, rows, bottom, edge, z, paint, inner, n=8, lift=0):
    """Pano pendurado (frente ou costas). rows: linhas; bottom(u): barra; edge(y): meia largura; z(u, y): profundidade; u vai de -1 a 1."""
    y0 = rows; G = []
    for u in xs:
        yb = bottom(u); G.append([(edge(y) * u, y, z(u, y) + lift) for y in np.linspace(y0, yb, n)])
    s = 1 if z(0, y0) > 0 else -1; G = np.array(G, float); I = G.copy(); I[..., 2] -= 3.5 * s
    for a in range(len(xs) - 1):
        for b in range(n - 1):
            o = np.array([(xs[a] + xs[a + 1]) * .5, 0, s]); m.quad(G[a][b], G[a + 1][b], G[a + 1][b + 1], G[a][b + 1], w_skirt, paint, o); m.quad(I[a][b], I[a + 1][b], I[a + 1][b + 1], I[a][b + 1], w_skirt, inner, -o)
        m.quad(G[a][-1], G[a + 1][-1], I[a + 1][-1], I[a][-1], w_skirt, inner, (0, 1, 0))
    for a, k in ((0, -1), (-1, 1)):
        for b in range(n - 1): m.quad(G[a][b], G[a][b + 1], I[a][b + 1], I[a][b], w_skirt, inner, (k, 0, 0))

def character11(m, sh):
    """Colete escuro com faixa e panos sobre roupa clara de mangas largas; gola caída e dois coques de pontas."""
    cloth = tones(sh, (190, 460, 320, 620)); m.dark = cloth[0]; m.skin = tones(sh, (88, 505, 112, 560)); pale = tones(sh, (100, 720, 220, 840)); wrap = tones(sh, (125, 870, 162, 930))
    m.joints = {'chest': (0, 345, -4), 'neck': (0, 205, -10), 'head': (0, 176, -4), 'upperArmR': (-99, 238, -24), 'lowerArmR': (-124, 372, -20), 'handR': (-144, 497, -2), 'upperLegR': (-50, 512, 0), 'lowerLegR': (-72, 702, -4), 'footR': (-98, 936, -31)}
    ink = solid(*cloth)
    # colete
    T = [(200, 60, -58, 34), (206, 80, -64, 36), (213, 101, -68, 34), (221, 121, -67, 24), (229, 121, -69, 26), (242, 114, -76, 44), (262, 108, -77, 54), (300, 98, -73, 59), (340, 87, -68, 64), (366, 78, -67, 63), (386, 68, -62, 59)]
    rings_loft(m, T, w_torso, P('fb', ymin={0: 226, 2: 214}, squeeze=side_in(60, .86)), n=18, e=2.6)
    # faixa
    rings_loft(m, [(382, 63, -56, 56), (386, 65.5, -58, 60), (408, 65.5, -58, 60), (430, 66, -59, 62), (434, 64, -57, 60)], w_torso, P('fb', ymin={0: 391, 2: 398}, ymax={0: 427, 2: 430}, squeeze=side_in(48, .85)), n=18)
    # manga larga: a barra sobe na frente e desce atrás
    A = [(228, 128, 160, 630, 676), (238, 123, 160, 614, 688), (254, 117, 158, 609, 692), (280, 109, 157, 606, 694), (312, 98, 157, 604, 696), (345, 83, 156, 602, 698), (376, 71, 154, 599, 701), (408, 59, 151, 594, 704), (440, 46, 148, 589, 707), (466, 36, 145, 585, 709), (500, 30, 141, 583, 711)]
    both(lambda s, mir: sleeve11(m, sh, s, mir, A))
    skin = solid(*m.skin); limbs(m, [(440, 80, 116, 611, 654), (476, 80, 112, 611, 651), (504, 82, 115, 606, 648)], w_arm, skin, cap0=False); hands(m, 504, (597, 645), 10)
    # quadril e panos
    rings_loft(m, [(428, 67, -60, 62), (440, 77, -70, 66), (462, 85, -76, 73), (486, 90, -76, 77), (506, 90, -70, 74), (524, 60, -40, 44)], lambda p: w_skirt(p), ink, n=18)
    ell = lambda u: max(0, 1 - abs(u * .95) ** 2.5) ** (1 / 2.5); lerp = np.interp
    fz = lambda u, y: lerp(y, [430, 480, 560, 640, 727], [62, 76, 85, 89, 90]) * (.4 + .6 * ell(u))
    bz = lambda u, y: -lerp(y, [430, 480, 560, 684], [62, 78, 77, 90]) * (.3 + .7 * ell(u))
    fe = lambda y: lerp(y, [430, 445, 480, 520, 640], [66, 78, 87, 88, 86]); be = lambda y: lerp(y, [430, 445, 500, 640], [66, 78, 92, 104]); U = np.linspace(-1, 1, 11)
    pf = P('fb', ymin={0: 440, 2: 442}, squeeze=lambda p: p[0] * .96)
    flap(m, U, 432, lambda u: lerp(u, [-1, -.62, 0, .3, 1], [634, 657, 672, 684, 630]), fe, fz, pf, ink)
    flap(m, U, 434, lambda u: lerp(u, [-1, 0, 1], [634, 682, 634]), be, bz, pf, ink)
    # tira central, por cima
    X = np.linspace(-1, 1, 7); cx = lambda u: -5 + 47 * u
    k = lambda y: lerp(y, [430, 520, 727], [.98, 1, 1]); G = lambda u, y: fz(cx(u) / 88, y)
    m2 = [[(cx(u) * k(y), y, G(u, y) + 4.5) for y in np.linspace(432, lerp(u, [-1, .05, .9, 1], [710, 726, 705, 690]), 9)] for u in X]
    for a, b in zip(m2, m2[1:]):
        for i in range(8): m.quad(a[i], b[i], b[i + 1], a[i + 1], w_skirt, pf, (0, 0, 1)); j = lambda q: (q[0], q[1], q[2] - 5); m.quad(j(a[i]), j(b[i]), j(b[i + 1]), j(a[i + 1]), w_skirt, ink, (0, 0, -1))
        m.quad(a[-1], b[-1], j(b[-1]), j(a[-1]), w_skirt, ink, (0, 1, 0))
    for a, q in ((m2[0], -1), (m2[-1], 1)):
        for i in range(8): m.quad(a[i], a[i + 1], j(a[i + 1]), j(a[i]), w_skirt, ink, (q, 0, 0))
    # calça bufante, tornozelo enfaixado e botas
    L = {484: (158, 238, 580, 682), 512: (153, 238, 578, 684), 545: (145, 237, 574, 684), 600: (132, 236, 566, 687), 650: (119, 235, 558, 692), 700: (106, 233, 559, 700)}
    # sob os panos a folha não mostra a calça: a tinta vem do trecho livre mais próximo, na mesma altura
    free = lambda p: math.copysign(max(min(abs(p[0]), 236) * .97 + 2, lerp(p[1], [636, 650, 672, 684, 711, 727, 738], [107, 78, 57, 55, 54, 30, 0])), p[0]); free.z = lambda p: np.clip(p[2] * .95, *((-26, 45) if p[1] < 716 else (-99, 99)))
    limbs(m, pants(sh, L, [726, 746, 760, 772, 790, 808, 822, 838]) + [(850, 100, 186, 598, 692), (861, 101, 181, 601, 690)], w_leg, P(front_bias=.9, side_from=560, squeeze=free, ymin={0: 640, 1: 592, 2: 640, 3: 592}), n=11, e=2.6, inside=(wrap[0], wrap[1]))
    limbs(m, [(846, 125, 166, 628, 677), (872, 124, 166, 628, 677), (888, 124, 163, 630, 676), (902, 123, 162, 631, 677), (918, 119, 162, 633, 680), (938, 116, 162, 628, 684)], w_leg, n=10, e=2.7, side_from=0, keep=.86, ymin={k: 872 for k in range(4)}, cap0=False)
    shoe(m, P(ymin={k: 994 for k in range(4)}), P(ymax={k: 984 for k in range(4)}), 989, foot(80, 166, 552, 698), [(989, 554, .98), (975, 558, .95), (965, 572, .9), (955, 596, .84)], (944, 114, 163, 620, 685, 0), 1007.5)
    # gola caída em duas voltas
    collar(m, [(226, 52, -64, 40, 22), (214, 64, -66, 45, 18), (207, 66, -65, 43, 16), (200, 67, -64, 44, 18), (190, 70, -65, 49, 18), (178, 69.5, -64, 45, 18), (167, 66, -62, 35, 16)],
           P('all', front_bias=1.4, ymin={0: 190, 1: (-62, 160, 45, 206), 3: (-62, 160, 45, 206), 2: 160}, squeeze=lambda p: p[0] * .95), cloth[0], cloth[2], depth=34, thick=.88, n=20)
    head11(m, sh)

def sleeve11(m, sh, s, mir, A):
    R = [oval(y, x0 - B.CX, x1 - B.CX, B.ZL - b, B.ZL - a, 12, 2.9) for y, x0, x1, a, b in A]
    fn = lambda x, z, y: np.interp(z, [-85, -40, 20, 43], [520, 512, 488, 482]) + np.interp(x, [-209, -150, -98], [-8, -3, 5]); R[-1] = hem(R[-1], fn); R = [mir(r) for r in R]
    # até a sombra da barra a pintura não desce: por dentro a manga é lisa
    m.loft(R, w_arm(s), P(front_bias=1.1, ymin={0: 246, 1: 246, 2: 250, 3: 246}, ymax={0: 462, 1: 476, 2: 466, 3: 476}, squeeze=B.squeeze_to(R, .84, .8)), cap1=False); i = np.array(R[-1], float); c = i.mean(0); u = c + (i - c) * np.array([.93, 1, .93]); g = tones(sh, (70, 492, 125, 512), pick=lambda r, g, b: abs(r - b) < 26)
    m.loft([i, u, c + (u - c) * np.array([.62, .5, .62]) - np.array([0, 60, 0])], w_arm(s), solid(*g), cap0=False, inward=True)

def head11(m, sh, buns=True, neck=((25, -30, 14), (30, -36, 16))):
    head(m, [(56, 36, 40, -38, 2), (90, 39, 50, -42, 3), (112, 39.5, 53, -42, 3), (126, 39, 53, -40, 4), (138, 37.5, 57, -38, 7), (146.5, 36, 61, -36, 9), (153, 33, 53, -34, 4), (161, 28, 51, -31, 4), (169, 20, 49.5, -28, 4), (176, 12, 47.5, -25, 4), (181.5, 4, 43, -22, 4)], (236, 206, 194), (186, 148, 142),
         ymax={0: 178, 1: (-25, 140, 47, 176), 3: (-25, 140, 47, 176), 2: 145}, bias=7, xmax=lambda y: np.interp(y, [60, 112, 126, 140, 150, 160, 170, 180], [35, 34, 33, 31, 27, 20, 11, 3]), neck=neck)
    ears(m, 38.5, 111, 145, -17, 0, 12)
    m.hair_layer = lambda r, g, b: (r < 122) & (r > g + 9) & (r > b + 1) & (r > 40) & (r < 1.9 * g)
    T = tones(sh, (150, 40, 215, 85), 5); hair = solid(*T); half = [(0, 83), (10, 86), (20, 90), (32, 91), (44, 92), (53, 98), (60, 108), (66, 119), (71, 128), (75, 117), (80, 108), (86, 104), (95, 103), (103, 107), (109, 126), (118, 141), (132, 150), (150, 153), (166, 152)]
    cols = [(-180, 152)] + [(-a, y) for a, y in reversed(half[1:])] + half + [(180, 152)]
    shell(m, cols, [46, 51, 58, 68, 80, 95, 112, 128, 152], [9, 27, 38, 47, 53, 55, 53, 47, 41], [10, 33, 49, 60, 63, 60, 56, 53, 50], [10, 30, 42, 51, 56, 58, 54, 45, 34], P(head=True, front_bias=1.0, hair=True), solid(T[0], T[1]), dz=0, top=45, y_max=152, inset=40,
          tuck=lambda a: np.interp(abs(a), [0, 40, 52, 62, 76, 85, 180], [5, 7, 10, 9, 6, 3, 0]))
    # sulcos penteados para os coques e risca no meio
    rnd = np.random.RandomState(11)
    for k in (1, -1):
        for x, y, z, x2, y2, z2, wd in ((5, 47, 34, 34, 54, -30, 9), (14, 56, 52, 40, 58, -26, 9), (26, 68, 56, 46, 64, -24, 9), (38, 78, 46, 50, 74, -26, 9), (46, 86, 30, 50, 84, -32, 9), (6, 47, 0, 30, 54, -46, 9), (6, 52, -34, 30, 66, -58, 9), (12, 76, -56, 34, 76, -58, 9), (18, 100, -57, 40, 84, -50, 9)):
            a, b = np.array([x * k, y, z], float), np.array([x2 * k, y2, z2], float); c = (a + b) / 2; o = c - np.array([0, 92, 0]); spike(m, a, b, wd, 4, o, hair, bend=o / np.linalg.norm(o) * 7, mid=.45, mid_w=1.1)
        # coque: bola de base e pontas em todas as direções
        C = np.array([41. * k, 62, -50]); buns and cap(m, C, (21, 21, 21), hair, rows=6, n=10, low=1.1)
        for el, az in golden(23, -58, 86) if buns else ():
            e, a = math.radians(el), math.radians(az); d = np.array([math.cos(e) * math.sin(a), -math.sin(e), math.cos(e) * math.cos(a)])
            if d[0] * k < -.45 and d[1] > -.5 or d[2] > .72 and d[1] > -.3: continue
            L = rnd.uniform(52, 63) * (.86 if d[1] > .2 else 1); spike(m, C + d * 9, C + d * L, 11.5, 8, (0, -1, .2) if abs(d[1]) < .8 else (1, 0, 0), hair, bend=(0, -2, 0), mid=.4, mid_w=1.0)
        for q in (((36, 92, -40), (62, 112, -34)), ((34, 88, -52), (56, 108, -66)), ((46, 86, -10), (60, 108, -6))): a, b = (np.array([p[0] * k, *p[1:]], float) for p in q); spike(m, a, b, 6, 4, (k, 0, 0), hair)
        # fios soltos na testa e na têmpora
        for path, w in (([(20, 82, 60), (22, 96, 62), (21, 113, 60)], 2.4), ([(31, 86, 55), (35, 112, 50), (34, 140, 45)], 2.4), ([(38, 96, 42), (42.5, 120, 34), (41, 143, 32)], 2.2)): strand(m, [(x * k, y, z) for x, y, z in path], [w, w * .9, .2], [1.6, 1.4, .2], solid(T[0], T[1], T[2]))

def character12(m, sh):
    """Corpo enorme: camiseta justa, faixa clara na cintura, calça bufante e sapatilha; coque alto de laços."""
    m.dark = (16, 15, 24); m.skin = tones(sh, (62, 390, 108, 480)); cloth = tones(sh, (130, 600, 215, 800)); shirt = tones(sh, (150, 230, 310, 380))
    m.joints = {'hips': (0, 488, 0), 'spine': (0, 428, 2), 'chest': (0, 340, -6), 'neck': (0, 190, -26), 'head': (0, 158, -2), 'upperArmR': (-116, 232, -36), 'lowerArmR': (-136, 366, -32), 'handR': (-157, 500, 3), 'upperLegR': (-54, 512, 0), 'lowerLegR': (-82, 702, -6), 'footR': (-108, 944, -26)}
    def wt(p): s = smooth(160, 196, p[1]); q = w_torso(p); return {k: v * s for k, v in q.items()} | {'neck': 1 - s} if s < 1 else q
    T = [(128, 27, -24, 6), (138, 31, -31, 11), (148, 33.5, -38, 17), (158, 34.5, -45, 22), (165, 40, -51, 25), (171, 58, -58, 27), (179, 78, -65, 26), (188, 99, -71, 24), (197, 112, -76, 31), (208, 113, -81, 41), (222, 112, -86, 53), (238, 110, -88, 64), (256, 107, -88, 72), (274, 101, -86, 77), (290, 96, -82, 73), (306, 92, -77, 69), (324, 88, -72, 69), (342, 80, -68, 68), (364, 75, -63, 66), (384, 76, -61, 66), (398, 77, -58, 64)]
    rings_loft(m, T, wt, P('fb', ymin={0: 172, 2: 142}, ymax={0: 388, 2: 392}, squeeze=lambda p: side_in(64, .84)(p) * np.interp(p[1], [150, 172], [.76, 1])), n=20, e=2.5, cap0=False, cap1=False)
    # manga curta colada e braço
    limbs(m, [(192, 128, 162, 634, 684), (199, 108, 162, 620, 696), (210, 96, 160, 612, 704), (226, 87, 156, 607, 708), (244, 83.5, 152, 607, 708), (262, 82, 148, 610, 705), (278, 79, 144, 614, 702), (294, 75, 142, 617, 700), (308, 73, 140, 618, 698)], w_arm, n=11, e=2.6, keep=.88, inside=(shirt[0], shirt[1]), ymin={0: 206, 2: 208}, ymax={0: 302, 1: 300, 2: 304, 3: 300})
    limbs(m, [(300, 78, 137, 622, 694), (322, 74.5, 136, 621, 693), (340, 74, 132, 623, 690), (356, 71, 126, 622, 688), (370, 65, 120, 618, 689), (384, 60, 120, 617, 687), (402, 58, 119, 616, 682), (422, 57, 114, 615, 676), (442, 57, 105, 613, 667), (462, 57, 97, 610, 656), (480, 55, 91, 605, 646), (496, 54, 91, 600, 638), (511, 53, 95, 584, 640)], w_arm, n=11, e=2.6, keep=.72, kz=.7, cap0=False, ymin={0: 316, 1: 314, 2: 318, 3: 314}, ymax={0: 500, 1: 500, 2: 494, 3: 500})
    K = 1.12; grow = lambda r: [(-156 + (x + 156) * K, 504 + (y - 504) * K, z) for x, y, z in r]
    both(lambda s, mir: hand(m, s, lambda r: mir(grow(r)), dict(cuff_end=509, hand_z=(580, 639), hand_dx=-14)))
    # faixa
    S = [(389, 74, -58, 63), (393, 79, -61, 67), (408, 79.5, -61, 68), (412, 78.5, -60, 67), (426, 81, -61, 70), (430, 80, -60, 69), (443, 83, -62, 72), (449, 80, -60, 69)]
    rings_loft(m, S, lambda p: {'spine': .6, 'hips': .4}, P('fb', ymin={0: 398, 2: 404}, ymax={0: 440, 2: 441}, squeeze=side_in(60, .86)), n=20)
    # calça
    rings_loft(m, [(442, 79, -58, 68), (462, 90, -63, 70), (484, 97, -68, 72), (506, 103, -73, 73), (524, 100, -68, 70), (556, 60, -40, 44)], w_torso, P('fb', ymin={0: 456, 2: 456}, squeeze=side_in(80, .9)), n=20)
    L = {488: (138, 231, 552, 690), 508: (128, 231, 551, 695), 528: (122.5, 231, 549, 699), 550: (117.5, 231, 547, 699), 575: (112, 230.5, 546, 698), 600: (106.5, 229, 545, 697)}
    limbs(m, pants(sh, L, [625, 655, 685, 702, 720, 740, 758, 775, 795, 815, 830, 845, 858, 870]) + [(881, 100, 158, 616, 690)], w_leg, n=12, e=2.6, side_from=600, keep=.96, ymin={0: 460, 2: 460}, inside=(cloth[0], (18, 17, 27)))
    limbs(m, [(874, 100, 156, 618, 689), (880, 100, 155, 622, 688), (902, 102, 153, 625, 687)], w_leg, n=12, e=2.6, side_from=0, keep=.86, ymin={k: 886 for k in range(4)}, ymax={0: 896, 1: 899, 2: 896, 3: 899}, inside=(cloth[0], (18, 17, 27)))
    limbs(m, [(890, 106, 146, 629, 681), (912, 106, 146, 628, 680), (930, 102, 143, 628, 677), (946, 93, 143, 616, 680), (960, 86, 144, 606, 683), (970, 84, 144, 602, 684)], w_leg, n=10, e=2.6, side_from=0, keep=.84, ymin={k: 912 for k in range(4)}, ymax={0: 950, 1: 950, 2: 950, 3: 950}, cap0=False)
    shoe(m, P(ymin={0: 1000, 1: 1001, 2: 1000, 3: 1001}), P(ymin={0: 970, 1: 976, 2: 970, 3: 976}, ymax={0: 990, 1: 992, 2: 990, 3: 992}), 995, foot(44, 149, 542, 689), [(995, 545, .985), (984, 551, .965), (973, 572, .94)], (961, 82, 148, 600, 687, 3), 1007.5)
    head12(m, sh)

def head12(m, sh, loops=True):
    head(m, [(50, 30, 46, -26, 2), (78, 38, 60, -32, 3), (100, 40, 63.5, -33, 3), (113, 39.5, 63, -32, 4), (122, 38.5, 66, -31, 7), (131.5, 37, 69, -29, 9), (138, 35, 61, -28, 4), (146, 31, 60, -26, 4), (154, 23, 58.5, -24, 4), (160, 14, 57, -21, 4), (165.5, 5, 53, -18, 4)], (238, 200, 174), (176, 126, 108),
         ymax={0: 162, 1: (-10, 126, 52, 160), 3: (-10, 126, 52, 160), 2: 126}, bias=7, neck=None, xmax=lambda y: np.interp(y, [60, 88, 100, 115, 125, 135, 143, 150, 158, 164], [36, 34, 32.5, 31.5, 30.5, 29, 26, 20, 11, 3]))
    ears(m, 39, 96, 129, -8, 8, 11)
    m.hair_layer = lambda r, g, b: (r < 74) & (b < r + 17) & (b > r + 2) & (r > 14); T = tones(sh, (205, 48, 262, 74), 5); hair = solid(*T)
    half = [(0, 79), (14, 79), (27, 78), (38, 76), (45, 76), (51, 88), (60, 96), (70, 112), (79, 113), (85, 99), (97, 97), (107, 99), (113, 116), (124, 127), (138, 137), (155, 139), (170, 138)]
    cols = [(-180, 138)] + [(-a, y) for a, y in reversed(half[1:])] + half + [(180, 138)]
    shell(m, cols, [43, 48, 56, 66, 78, 92, 108, 124, 139], [8, 25, 36, 42.5, 45, 44.5, 42.5, 37.5, 31], [8, 24, 36, 47.5, 50.5, 50, 48, 46, 44], [8, 24, 38, 46, 49, 50, 48, 44, 39], P(head=True, front_bias=1.0, hair=True), solid(T[0], T[1]), dz=12, top=43, y_max=139, inset=36, tuck=lambda a: np.interp(abs(a), [0, 40, 56, 70, 85, 180], [2, 3, 5, 4, 2, 0]))
    for k in (1, -1):                                          # sulcos do cabelo puxado
        for a, b, wd in (((3, 60, 56), (3, 44, -8), 7), ((14, 63, 54), (7, 45, -10), 7), ((25, 66, 48), (12, 47, -12), 7), ((36, 76, 34), (16, 51, -16), 7), ((41, 88, 8), (16, 57, -24), 7), ((36, 96, -22), (12, 64, -32), 7), ((16, 104, -36), (6, 66, -33), 7)):
            a, b = np.array([a[0] * k, *a[1:]], float), np.array([b[0] * k, *b[1:]], float); c = (a + b) / 2; o = c - np.array([0, 88, 12]); spike(m, a, b, wd, 2.6, o, hair, bend=o / np.linalg.norm(o) * 7.5, mid=.5, mid_w=1.1)
    # coque: argolas soltas em volta de um nó
    C = np.array([1., 41, -26]); cap(m, C, (17, 13, 15), hair, rows=5, n=10, low=1.0); torus(m, (0, 48, -23), 15, 3.2, rigid('head'), solid(T[0], (22, 20, 28)), n=12, tilt=(0, -7))
    for i, (el, az, R, W) in enumerate(() if not loops else ((72, 20, 32, 9), (58, -90, 34, 9), (56, 95, 34, 9), (18, -78, 34, 8), (18, 80, 34, 8), (50, 178, 36, 9), (14, 150, 34, 8), (12, -146, 34, 8), (-24, 176, 34, 8), (44, 30, 28, 8), (40, -34, 28, 8))):
        e, a = math.radians(el), math.radians(az); d = np.array([math.cos(e) * math.sin(a), -math.sin(e), math.cos(e) * math.cos(a)]); s = np.cross(d, (0.3 * (-1) ** i, 1, .4)); s /= np.linalg.norm(s); u = np.cross(d, s)
        path = [C + d * (6 + R * (.5 - .5 * math.cos(t))) + s * W * math.sin(t) * (1.15 - .3 * math.cos(t)) + u * 3 * math.sin(2 * t) for t in np.linspace(.15, 2 * math.pi - .15, 11)]
        ribbon(m, path, 4.4, 2.6, hair, C + d * R * .55)

def ribbon(m, path, wd, th, paint, c0):
    """Fita curva de seção retangular; a face larga acompanha a volta."""
    Q = [np.array(p, float) for p in path]; R = []
    for i, p in enumerate(Q):
        d = Q[min(i + 1, len(Q) - 1)] - Q[max(i - 1, 0)]; d /= np.linalg.norm(d); o = p - c0; o -= d * np.dot(o, d); o /= np.linalg.norm(o) + 1e-9; s = np.cross(d, o); R.append([p + s * wd + o * th * .3, p + o * th, p - s * wd + o * th * .3, p - o * th])
    for r0, r1 in zip(R, R[1:]):
        c = (np.mean(r0, 0) + np.mean(r1, 0)) / 2
        for i in range(4): j = (i + 1) % 4; m.quad(r0[i], r0[j], r1[j], r1[i], rigid('head'), paint, (r0[i] + r0[j] + r1[i] + r1[j]) / 4 - c)

CAST = range(13, 42)
BASE = B.JOINTS
def creature(name):
    """Invocação com esqueleto (tools/cast/<nome>.py): sai em client/assets/creatures, sem retrato."""
    q = importlib.import_module(f'cast.{name}'); B.JOINTS = BASE + q.BONES; B.JI = {n: k for k, (n, _, _) in enumerate(B.JOINTS)}; B.__dict__.update(B.DEFAULT_AXES | q.AXES); sh = Sheet(f'{name}.png'); m = Mesh(); q.build(m, sh)
    out = B.OUT.parent / 'creatures'; out.mkdir(exist_ok=True); B.write_glb(out / f'{name}.glb', name, m, B.atlas(sh, m), compact=True)
def build(i):
    if i in AXES: ax, fn = AXES[i], globals()[f'character{i}']
    else: q = importlib.import_module(f'cast.character{i}'); ax, fn = q.AXES, q.build
    B.JOINTS = BASE + getattr(q if i not in AXES else None, 'BONES', []); B.JI = {n: k for k, (n, _, _) in enumerate(B.JOINTS)}   # ossos a mais (asas, auréola)
    B.__dict__.update(B.DEFAULT_AXES | {k: v for k, v in ax.items() if k != 'FACE'}); sh = Sheet(i); import refit
    if i in refit.SPEC: refit.make(i)                           # já refeito com o encaixe fino (refit.py)
    else: m = Mesh(); fn(m, sh); B.write_glb(B.OUT / f'character{i}.glb', f'Character{i}', m, B.atlas(sh, m), compact=i in CAST)
    if i not in AXES and hasattr(q, 'portrait'): q.portrait(B.OUT / f'character{i}.webp')
    else: B.portrait(sh, i, ax.get('FACE'))

if __name__ == '__main__':
    for a in sys.argv[1:] or [*AXES, *CAST, 'general']: build(int(a)) if str(a).isdigit() else creature(a)
