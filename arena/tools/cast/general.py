"""O General da roda dourada, invocado pelo personagem 03: corpo facetado cor de osso, chifres no lugar dos olhos, cauda que sai da nuca e roda de seis esferas.

Não é um personagem de escolher: usa o mesmo esqueleto dos outros (com cauda e roda a mais) e é aumentado na partida."""
from .parts import *
clip = lambda v, a, b: max(a, min(b, v))
AXES = dict(CX=246., CB=994.5, ZL=586., ZR=1386., GROUND=992, HEAD_C=[247., 586., 993., 1386.], HEAD_TOP=12)
BONES = [('tail1', 'head', (0, 146, -50)), ('tail2', 'tail1', (0, 160, -124)), ('tail3', 'tail2', (0, 200, -170)), ('wheel', 'head', (0, 57, -28))]
W_TAIL = lambda p: (lambda a, b, c: {'head': 1 - a, 'tail1': a * (1 - b), 'tail2': b * (1 - c), 'tail3': c})(smooth(30, 70, -p[2]), smooth(105, 145, -p[2]), smooth(190, 212, p[1]) if p[2] < -110 else 0)
def w_leg2(s):
    def f(p): y = p[1]; h = .6 * (1 - smooth(500, 570, y)); lo = smooth(716, 766, y); return {'hips': h, f'upperLeg{s}': (1 - h) * (1 - lo), f'lowerLeg{s}': (1 - h) * lo}
    return f
one = lambda p: lambda q, t, n: p(q, t, np.array([abs(n[0]), n[1], n[2]]))   # os dois lados usam a segunda vista: na última a lâmina cobre a roupa e a perna
def soft(m, i):
    """Pele com luz contínua: os planos do músculo já estão na pintura."""
    d = {}
    for k in range(i, len(m.P)): d.setdefault(tuple(np.round(m.P[k], 4)), []).append(k)
    for g in d.values():
        n = np.sum([m.N[k] for k in g], 0); L = np.linalg.norm(n)
        if L > .3:
            for k in g: m.N[k] = n / L
def ball(m, c, r, w, paint, n=8, k=5):
    R = [[(c[0] + r * math.sin(a) * math.sin(t), c[1] - r * math.cos(a), c[2] + r * math.sin(a) * math.cos(t)) for t in (2 * math.pi * (j + .5) / n for j in range(n))] for a in np.linspace(.32, math.pi - .32, k)]; m.loft(R, w, paint)

def build(m, sh):
    m.skin = tones(sh, (180, 262, 300, 300)); s0, s1, s2 = m.skin; low = tuple(int(v * .78) for v in s0); band = tones(sh, (70, 405, 118, 490)); ink = tones(sh, (232, 403, 262, 424)); robe = tones(sh, (270, 560, 340, 700)); white = tones(sh, (170, 420, 330, 465)); gold = tones(sh, (232, 26, 262, 88))
    m.dark = robe[0]; bone = solid(low, s0, s1, s2); iron = solid(*ink)
    m.joints = {'hips': (0, 470, 0), 'spine': (0, 405, 0), 'chest': (0, 318, 0), 'neck': (0, 208, -6), 'head': (0, 178, 14), 'upperArmR': (-112, 248, -14), 'lowerArmR': (-143, 384, -22), 'handR': (-162, 508, -4), 'upperLegR': (-48, 500, 4), 'lowerLegR': (-76, 740, -8), 'footR': (-88, 912, -18)}
    # pescoço em leque e tronco
    i = 0; neckw = lambda p: (lambda t: {'head': .5 * (1 - t), 'neck': .5 * (1 - t), 'chest': t})(smooth(160, 206, p[1]))
    body(m, [(150, 40, 552, 622), (166, 46, 548, 630), (180, 53, 545, 634), (196, 70, 542, 638), (208, 88, 540, 642), (217, 106, 537, 646)], neckw, P('all', front_bias=.7, ymin={0: 172, 2: 150}, squeeze=lambda p: p[0] * .93), n=20, k=7, cap0=False, cap1=False)
    side = lim([216, 240, 262, 300, 340, 380, 420], [92, 90, 90, 86, 80, 60, 64], .94)
    body(m, [(212, 96, 540, 644), (222, 107, 533, 649), (240, 110, 519, 655), (262, 108, 506, 658), (282, 104, 502, 657), (300, 99, 503, 655), (322, 92, 509, 652), (342, 84, 513, 650), (362, 71, 515, 644), (382, 65, 517, 640), (402, 68, 514, 640), (424, 74, 512, 642)], paint=P('fb', squeeze=side), n=24, k=16, e=2.5, cap0=False, cap1=False)
    soft(m, i)
    # faixa, nó e pontas
    body(m, [(402, 72, 508, 644), (412, 78, 499, 645), (436, 85, 493, 647), (458, 90, 492, 649), (472, 91, 497, 648), (480, 82, 506, 640)], w_torso, P('fb', ymin={0: 410, 2: 411}, ymax={0: 468, 2: 468}, squeeze=lambda p: p[0] * .97), n=22, k=7)
    flat(m, [(-31, 428, 92), (-31, 416, 90), (-19, 404, 86), (22, 404, 86), (35, 416, 90), (35, 428, 92)], 12, W_HIPS, iron, (0, 0, 1)); flat(m, [(-34, 422, -63), (-34, 414, -62), (-22, 405, -60), (22, 405, -60), (34, 414, -62), (34, 422, -63)], 10, W_HIPS, iron, (0, 0, -1))
    ball(m, (-3, 447, 88), 25, W_HIPS, P('fb', ymin={0: 428}, ymax={0: 468}, squeeze=lambda p: lerp(p[0], [-28, 22], [-24, 20])), n=8, k=5)
    hang = lambda p: (lambda t: {'hips': 1 - t, 'upperLegL': t * .5, 'upperLegR': t * .5})(smooth(470, 640, p[1]) * .8)
    fz = lambda y: lerp(y, [440, 500, 580, 664], [92, 93, 91, 88])
    cloth(m, [[(lerp(y, [440, 520, 640], [-12, -20, -26]) + u * lerp(y, [440, 520, 640], [34, 50, 66]), min(y, 648 + 14 * u), fz(y) + 4 * math.sin(u * 6.3)) for y in np.linspace(440, 664, 9)] for u in np.linspace(0, 1, 6)], hang, P('fb'), solid(*white), lambda p: (0, 0, 1), 5)
    # hakama: pernas largas por baixo, saia aberta dos lados por cima
    both(lambda s, mir: m.loft([mir(oval(y, xa - B.CX, xb - B.CX, *Zs(a, b), 16, 2.5)) for y, xa, xb, a, b in curve([(520, 150, 249, 512, 640), (580, 132, 248, 510, 644), (640, 120, 245, 508, 650), (700, 114, 244, 505, 654), (760, 113, 242, 503, 656)], 7)], w_leg2(s), one(P('all', front_bias=.8, squeeze=lambda p: p[0] * .97, ymin={1: 625})), cap0=False, cap1=False))
    for s, mir in (('R', lambda r: r), ('L', mirror)): lining(m, mir(oval(760, 113 - B.CX, 242 - B.CX, *Zs(503, 656), 16, 2.5)), w_leg2(s), (tuple(int(v * .5) for v in robe[0]), robe[0]), k=.92, depth=60)
    over = lambda x, z: lerp(abs(x), [0, 50, 100, 130, 150], [-36, -10, 0, 6, 0]) + (8 if z < -30 else 0)
    wide(m, [(464, 158, 334, 499, 646), (500, 146, 346, 500, 649), (560, 132, 358, 501, 656), (620, 116, 371, 502, 664), (680, 100, 388, 503, 671), (706, 94, 394, 503, 676)], n=30, k=9, hemfn=over, folds=1, depth=.022, paint=one(P('all', front_bias=1.1, ymin={0: 470, 2: 474, 1: 625}, ymax={0: 750, 2: 750}, squeeze=lambda p: p[0] * .965)), cap0=False, cap1=False)
    # pernas, tornozeleiras e pés descalços
    i = len(m.P); tubes(m, [(728, 138, 226, 560, 640), (764, 134, 226, 557, 643), (790, 131, 205, 557, 643), (812, 134, 200, 561, 639), (834, 140, 190, 568, 631), (858, 142, 184, 572.5, 626), (882, 141, 181, 575, 624), (908, 138, 183, 574, 626), (930, 134, 187, 569, 632)], w_leg2, n=12, k=9, paint=one(P(front_bias=.95, ymin={k: 772 for k in range(4)}, squeeze=lambda p: math.copysign(clip(abs(p[0]), 62, 100), p[0]))), cap0=False); soft(m, i)
    for k in (1, -1): torus(m, (k * -86, 897, -13), 27, 6.5, rigid('lowerLeg' + ('R' if k > 0 else 'L')), iron, n=14, k=6, ez=1.05)
    i = len(m.P); shoes(m, 988, (99, 191, 500, 643), [(988, 502, .97), (982, 500, .99), (972, 508, .97), (960, 524, .94), (946, 548, .9), (934, 560, .88)], (920, 131, 187, 568, 633, 0), 992, sole=bone, split=991); soft(m, i)
    # braços, punhos e mãos
    arm_ = lambda s: (lambda p: (lambda c, lo: {'chest': c, f'upperArm{s}': (1 - c) * (1 - lo), f'lowerArm{s}': (1 - c) * lo})(.62 * (1 - smooth(222, 270, p[1])) * smooth(-128, -88, -abs(p[0])), smooth(362, 408, p[1])))
    A = [(214, 134, 168, 574, 632), (222, 121, 170, 562, 640), (238, 106, 168, 554, 648), (262, 97, 166, 552, 650), (284, 98, 163, 556, 648), (300, 95, 156, 568, 650), (322, 86, 151, 573, 653), (342, 85, 151, 576, 651), (362, 80, 143, 582, 646), (384, 69, 131, 585, 645), (404, 63, 133, 584, 649), (424, 62, 132, 580, 644), (444, 64, 124, 577, 637), (464, 64, 114, 573, 630), (484, 64, 107, 569, 622), (506, 66, 106, 568, 616)]
    i = len(m.P); tubes(m, A, arm_, n=12, k=20, e=2.4, side_from=0, front_bias=.75, keep=.9, drop=0); soft(m, i)
    for k in (1, -1): torus(m, (k * -160.5, 506, -6), 25, 6.5, rigid('lowerArm' + ('R' if k > 0 else 'L')), iron, n=14, k=6, ez=1.02)
    pair(m, 512, 84, 560, 612, k=1.18, sides='L'); pair(m, 512, 84, 560, 612, k=1.18, sides='R', skin=band)
    blade = lambda y, w, t: [(-180 - w, y, 0), (-180, y, t), (-180 + w, y, 0), (-180, y, -t)]; m.loft([blade(562, 6, 6), blade(600, 6.5, 5), blade(700, 5, 4), blade(790, 2.6, 2.4), blade(826, .5, .5)], rigid('handR'), iron)
    # colar: elos, ganchos e a plaqueta do meio
    zc = lambda x, y: lerp(y, [225, 245, 265, 285], [54, 66, 80, 86]) * (1 - (abs(x) / 118) ** 2.6) + 4; L = [(-53, 235), (-26, 246), (-10, 257), (10, 257), (26, 246), (53, 235)]
    rope(m, [(x, y, zc(x, y)) for x, y in L], 2.8, iron, W_CHEST, n=5); rope(m, [(x, y + 6, zc(x, y + 6)) for x, y in L[1:5]], 2.4, iron, W_CHEST, n=5)
    for x, y in (L[0], L[1], L[4], L[5]): loop(m, (x, y, zc(x, y) + 2), 5, 2.4, W_CHEST, iron, n=10); rope(m, [(x, y + 5, zc(x, y) + 2), (x, y + 24, zc(x, y + 24) + 3)], 2.9, iron, W_CHEST, n=5)
    flat(m, [(-4, 257, 82), (4, 257, 82), (8, 277, 90), (-8, 277, 90)], 6, W_CHEST, iron, (0, -.2, 1))
    # cabeça: a testa sobe em cúpula e o sorriso é da própria folha
    i = len(m.P); H = [(94, 10, 548, 586), (100, 23, 535, 602), (110, 33, 524, 616), (122, 39, 517, 624), (134, 41, 513, 626), (146, 41, 509, 624), (152, 40, 512, 622), (160, 39, 514, 618), (170, 36, 515, 612), (179, 31, 516, 602), (186, 23, 518, 588), (190, 14, 524, 574)]
    body(m, H, W_HEAD, P(head=True, front_bias=1.5, ymin={0: 98, 2: 104}, ymax={0: 186}, squeeze=lim([94, 122, 146, 170, 190], [20, 35, 36, 32, 14], .95)), n=20, k=12, e=2.3); soft(m, i)
    # chifres: dois sobem, dois abrem para os lados
    hn = solid(s0, s1, s2, tuple(min(255, int(v * 1.06)) for v in s2))
    for k in (1, -1):
        horn = lambda Q, w, t: strand(m, [(k * x, y, z) for x, y, z in Q], w, t, hn, W_HEAD)
        horn([(14, 130, 66), (24, 122, 70), (44, 107, 66), (62, 92, 58), (78, 76, 47), (91, 60, 36), (94, 46, 28), (90, 31, 20)], [6, 8, 9, 10.5, 12, 11, 7.5, .5], [6, 7, 6.5, 6, 5.5, 4.5, 3, .5])
        horn([(13, 146, 66), (24, 144, 72), (46, 140, 68), (70, 136, 58), (90, 128, 46), (106, 120, 36), (119, 114, 26)], [5, 7, 8, 9.5, 9, 6, .5], [5, 6, 5.5, 5, 4.5, 3, .5])
        ball(m, (k * 15, 137, 62), 14, W_HEAD, hn, n=7, k=4)
    # cauda: gomos que afinam, o anzol e o fio da ponta
    i = len(m.P); tail = [(0, 138, -4), (0, 142, -30), (0, 145, -56), (0, 149, -80), (0, 156, -104), (0, 165, -126), (0, 177, -146), (0, 191, -162), (0, 203, -172)]
    rope(m, tail, [39, 40, 39, 36, 31, 25, 19, 13, 9], P('all', front_bias=.75, ymin={k: 114 for k in range(4)}, squeeze=lambda p: p[0] * .9), W_TAIL, n=12); soft(m, i)
    whip = lambda Q, r: rope(m, [(0, y, z) for y, z in Q], r, hn, rigid('tail3'), n=6)
    whip([(196, -170), (212, -176), (228, -174), (243, -168), (256, -156), (268, -144), (282, -134), (296, -127), (306, -124)], [7.5, 6.5, 5.8, 5.2, 4.6, 4, 3.2, 2.2, .6])
    whip([(206, -174), (218, -165), (223, -152), (219, -141), (209, -139), (201, -146), (202, -156)], [6, 5.4, 5, 4.6, 4.2, 3.4, 1.4])
    # roda: aro, raios e seis esferas
    W, g, C, r = rigid('wheel'), solid(*gold), (0, 57, -28), 60
    torus(m, C, r, 4, W, g, n=30, k=6); torus(m, C, 13, 3, W, g, n=12, k=5)
    for i in range(6):
        a = math.pi * i / 3; d = (math.sin(a), math.cos(a)); ball(m, (r * 1.08 * d[0], 57, C[2] + r * 1.08 * d[1]), 12.5, W, g); rope(m, [(12 * d[0], 57, C[2] + 12 * d[1]), (r * d[0], 57, C[2] + r * d[1])], 2.6, g, W, n=5, caps=False)
