"""Traje de monge: quimono escuro de mangas enormes, manto verde de retalhos com barras douradas, calça-saia, tabi e sandálias."""
from .common import *
from cast.character40 import feet, hero_head
AXES = dict(CX=246., CB=1009., ZL=648., ZR=1389., GROUND=1010, SCALE=.00188, HEAD_C=[246., 653., 1007., 1384.], HEAD_AT=([246., 653., 1007., 1384.], 4), HEAD_TOP=4, FACE=(146, 2, 200))

def build(m, sh):
    m.skin = ((196, 168, 158), (228, 206, 194), (240, 222, 210)); hair = tones(sh, (985, 60, 1035, 170), 4); robe = tones(sh, (170, 230, 220, 300)); gold = tones(sh, (296, 190, 322, 250)); white = ((176, 176, 184), (214, 214, 220), (232, 232, 236)); m.dark = tuple(int(v * .62) for v in robe[0])
    gold = tuple(tuple(int(v * k) for v in gold[1]) for k in (.74, .92, 1.04)); g3 = solid(*gold)
    m.joints = {'chest': (0, 325, -8), 'neck': (0, 168, -8), 'head': (0, 140, 2), 'upperArmR': (-94, 214, -26), 'lowerArmR': (-128, 366, -28), 'handR': (-152, 498, 12), 'upperLegR': (-50, 505, 4), 'lowerLegR': (-86, 730, -4), 'footR': (-106, 936, -18)}
    # pescoço, gola branca e gola do quimono
    nape(m, [(122, 25, 612, 662), (146, 27, 609, 666), (168, 31, 606, 672)], P('fb', squeeze=lambda p: p[0] * .85, ymin={0: 148}, ymax={2: 60}))
    body(m, [(140, 31, 611, 668), (150, 33, 607, 672), (158, 38, 603, 676)], W_NECK, zone(lambda x, y, z, n: n[2] < .3, solid(*white), P('fb', squeeze=lambda p: p[0] * .9)), k=3, tilt=11, cap0=False, cap1=False)
    body(m, [(143, 34, 610, 674), (156, 44, 602, 682), (170, 60, 597, 692), (180, 72, 594, 696)], W_NECK, zone(lambda x, y, z, n: n[2] < .35, solid(*robe[1:]), P('fb', ymin={0: 150}, squeeze=lambda p: p[0] * .86)), k=4, tilt=11, cap0=False, cap1=False)
    T = [(160, 46, 610, 688), (170, 64, 602, 695), (182, 88, 594, 701), (196, 108, 588, 705), (212, 113, 583, 708), (240, 108, 572, 710), (280, 100, 561, 710), (320, 93, 557, 709), (360, 90, 556, 709), (402, 92, 557, 710)]
    blind = lambda x, y, z, n: n[2] < 0 and y < 282 and -62 < x < 72 or y < 202 and abs(x) > 50
    body(m, T, k=14, n=22, cap1=False, paint=zone(blind, solid(*robe[1:]), mirrored(P('fb', ymin={0: 172, 2: 176}, squeeze=lambda p: p[0] * .92), 38)))
    # quimono comprido, calça-saia e pernas
    side = lim([392, 480, 560, 640, 860], [80, 96, 112, 140, 165], .96)
    S = [(392, 152, 340, 559, 712), (460, 143, 350, 555, 717), (540, 127, 366, 550, 723), (620, 110, 382, 546, 730), (700, 94, 396, 543, 736), (782, 78, 408, 541, 743)]
    R = wide(m, S, n=28, k=11, cap0=False, cap1=False, hemfn=lambda x, z: 5 if z < 0 else 0, paint=zone(lambda x, y, z, n: y < 700 and (abs(x) > 90 or abs(n[0]) > .55), solid(*robe[1:]), P('all', front_bias=1.05, squeeze=side))); lining(m, R[-1], w_skirt, (m.dark, robe[0]), depth=60, k=.95)
    R = wide(m, [(740, 92, 398, 548, 735), (800, 83, 405, 544, 741), (858, 73, 414, 538, 751)], n=30, k=5, folds=1, depth=.05, cap0=False, cap1=False, hemfn=lambda x, z: lerp(abs(x), [0, 60, 130, 170], [-10, 6, 8, -4]), paint=P('all', front_bias=1.05, squeeze=lambda p: p[0] * .95, ymin={k: 792 for k in range(4)})); lining(m, R[-1], w_skirt, (m.dark, robe[0]), depth=50, k=.94)
    tubes(m, [(836, 104, 242, 560, 722), (856, 94, 241, 550, 734), (870, 93, 236, 552, 736), (884, 102, 222, 568, 726), (897, 116, 184, 594, 700), (903, 121, 168, 602, 694), (913, 122, 166, 602, 693)], w_leg, k=8, n=14, front_bias=1.0, ymin={k: 874 for k in range(4)}, inside=(m.dark, robe[0]))
    # tabi e sandálias
    FK = ((0, 0), (-9, -9)), ((9, 18), (-35, -43))
    tubes(m, [(900, 127, 161, 645, 689), (918, 126, 161, 645, 689), (936, 122, 162, 640, 691), (952, 112, 164, 628, 693)], w_leg, k=5, paint=feet(P(ymin={k: 922 for k in range(4)}), 936, 990, *FK))
    shoes(m, 990, (61, 170, 572, 702), [(990, 577, .93), (980, 584, .9), (964, 610, .85), (948, 636, .82)], (934, 122, 162, 640, 691, 0), 1010, sole=solid((112, 82, 58), (140, 106, 78), (164, 128, 98)), upper=feet(P(ymax={0: 984, 1: 986, 2: 982, 3: 986}), 936, 990, *FK))
    # mangas enormes: a boca sobe na frente e desce atrás, e o pano de dentro pende em ponta
    A = [(192, 146, 186, 646, 698), (206, 130, 182, 632, 708), (232, 114, 176, 624, 713), (270, 101, 168, 619, 717), (318, 86, 160, 617, 720), (360, 70, 155, 615, 723), (405, 51, 150, 610, 728), (440, 38, 146, 604, 733), (478, 28, 142, 596, 742)]
    o = dict(k=13, n=16, e=2.4, inside=(m.dark, robe[0]), hemfn=lambda x, z: lerp(z, [-94, -40, 52], [70, 40, 2]) + lerp(x, [104, 218], [26, -10])); q = dict(ymax={0: 466, 1: (-94, 540, 40, 478), 2: 470, 3: (-94, 530, 40, 474)}, ymin={0: 212, 2: 214})
    R = tube(m, 'R', A, w_arm, keep=.9, **q, **o); f = P(front_bias=.95, squeeze=squeeze_to(R, .9, .88), **q); flip = np.array([-1, 1, 1])
    tube(m, 'L', A, w_arm, lambda q, t, n: f(q, [np.array(v, float) * flip for v in t], np.array(n) * flip), **o)   # sem o cordão, que é uma peça à parte
    for k, s in ((1, 'L'), (-1, 'R')):
        flat(m, [(k * 118, 500, 40), (k * 128, 585, 6), (k * 146, 652, -30), (k * 176, 632, -52), (k * 194, 580, -76), (k * 192, 530, -88), (k * 150, 505, -40)], 5, w_arm(s), solid(m.dark, robe[0]), (k, 0, .55))
    arm(m, 'RL', [(440, 82, 116, 626, 666), (480, 78, 114, 622, 658), (506, 76, 112, 618, 652)], 502, 94, 600, 652, k=1.06, paint=solid(*m.skin[:2]))
    # manto de retalhos: um pano na frente e outro nas costas, por cima do quimono
    B0 = [(y, w, a, b) for y, w, a, b in T if y > 240 and y < 390] + [(y, (xb - xa) / 2, a, b) for y, xa, xb, a, b in S]; Y = [r[0] for r in B0]
    def skin_z(x, y, s, g=5):
        rx = lerp(y, Y, [r[1] for r in B0]) + g; zb, zf = Zs(lerp(y, Y, [r[2] for r in B0]), lerp(y, Y, [r[3] for r in B0])); c, rz = (zb + zf) / 2, (zf - zb) / 2 + g; return c + s * rz * max(.0, 1 - min(1, abs(x) / rx) ** 2.4) ** (1 / 2.4)
    def mantle(xs, top, bottom, lo, hi, s):
        """xs: posição de cada coluna na barra; lo/hi: contorno esquerdo e direito por linha."""
        G = []; a, b = xs[0], xs[-1]
        for i, x in enumerate(xs):
            u = (x - a) / (b - a); c = []; X = lambda y: lerp(y, *lo) * (1 - u) + lerp(y, *hi) * u; y0 = lerp(X(330), *top)
            for y in np.linspace(y0, bottom[i], 13): v = X(y); c.append((v, y, skin_z(v, y, s)))
            G.append(c)
        cloth(m, G, W, P('fb'), solid(*tones(sh, (190, 500, 230, 560))[:2]), lambda p: (p[0] * .012, 0, s), 4)
    W = lambda p: w_torso(p) if p[1] < 400 else w_skirt(p)
    mantle([-138, -132, -120, -96, -66, -36, -11, -9, 24, 54, 82, 84, 106, 124, 132], ([-89, 54, 94], [334, 307, 321]), [694, 692, 688, 681, 672, 662, 654, 678, 681, 683, 685, 702, 707, 711, 712], ([330, 400, 700], [-90, -98, -138]), ([330, 400, 700], [94, 90, 132]), 1)
    mantle([-120, -112, -90, -49, -16, 24, 56, 58, 90, 112, 118], ([-86, 10, 80], [350, 336, 344]), [729, 727, 724, 718, 722, 729, 735, 708, 712, 716, 717], ([340, 700], [-87, -120]), ([340, 700], [83, 118]), -1)
    # alça dourada sobre o ombro esquerdo
    C = curve(T, 24); ys = [c[0] for c in C]; w = np.maximum.accumulate([c[1] for c in C])
    def at(x, y, s, l=5):
        rx = lerp(y, ys, w) + l; zb, zf = Zs(lerp(y, ys, [c[2] for c in C]), lerp(y, ys, [c[3] for c in C])); c, r = (zb + zf) / 2, (zf - zb) / 2 + l; return (x, y, c + s * r * max(0, 1 - min(1, abs(x) / rx) ** 2.6) ** (1 / 2.6))
    G = []
    for d in (-12.5, -4, 4, 12.5):
        fx = lambda y: lerp(y, [168, 205, 250, 305], [74, 64, 53, 38]) + d; bx = lambda y: lerp(y, [168, 205, 250, 340], [70, 60, 46, 22]) + d; t = lerp(72 + d, w, ys) - 3
        G.append([at(fx(y), y, 1) for y in t + (304 - t) * np.linspace(1, .04, 14) ** 2] + [at(bx(y), y, -1) for y in t + (342 - t) * np.linspace(.04, 1, 14) ** 2])
    cloth(m, G, W_CHEST, g3, solid(*gold[:2]), lambda p: (0, -1, 0) if abs(p[2] + 6) < 16 else (0, -.3, np.sign(p[2])), 3)
    # nó da alça
    f = P('fb'); z = skin_z(30, 290, 1) + 4
    flat(m, [(x - 246, y, z + dz) for x, y, dz in ((257, 285, 0), (282, 268, 2), (298, 288, 0), (290, 297, 0), (270, 302, 2))], 9, W_CHEST, f, (0, -.2, 1)); flat(m, [(x - 246, y, z - 1) for x, y in ((268, 299), (294, 293), (301, 307), (263, 314))], 7, W_CHEST, f, (0, 0, 1))
    # cordão amarrado no braço esquerdo
    c = np.array([124, 330, -21]); L = w_arm('L'); ring = [(c[0] + 43 * math.sin(t) * (abs(math.sin(t)) ** 2.4 + abs(math.cos(t)) ** 2.4) ** (-1 / 2.4), 331 - 14 * math.cos(t), c[2] + 55 * math.cos(t) * (abs(math.sin(t)) ** 2.4 + abs(math.cos(t)) ** 2.4) ** (-1 / 2.4)) for t in np.linspace(0, 2 * math.pi, 21)]
    rope(m, ring, 4, g3, L, n=6, caps=False); k = (158, 320, 16); cap_(m, k, 7.5, g3, L)
    for ps in ([k, (172, 306, 18), (182, 296, 12)], [k, (172, 350, 14), (184, 385, 6)]): panel(m, ps, [5, 7, 8], 4, L, g3, (.6, 0, .8))
    m.hair_layer = lambda r, g, b: (r < 60) & (b > r + 8) & (r > 18)
    m.erase = ((214, 54, 630, 132), [[(591, 54), (595, 80), (597, 100), (594, 136)], [(599, 54), (602, 80), (602, 100), (601, 120)], [(268, 54), (274, 78), (275, 95), (272, 112), (270, 124)], [(279, 78), (279, 100)]], 14, 215)
    hero_head(m, sh, hair, dy=-4.5, bun=(27, -28), lobe=9, bang=(-5, 6))

def cap_(m, c, r, paint, w):
    rope(m, [(c[0], c[1] - r, c[2]), (c[0], c[1] - r * .4, c[2]), (c[0], c[1] + r * .4, c[2]), (c[0], c[1] + r, c[2])], [r * .5, r, r, r * .5], paint, w, n=7)
