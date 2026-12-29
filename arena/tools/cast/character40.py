"""Cabelo preto comprido com coque e uma mecha solta na testa; túnica escura de gola alta, calça bufante, meias pretas e sandálias."""
from .parts import *
AXES = dict(CX=244., CB=1008., ZL=648., ZR=1393., GROUND=1012, SCALE=.00188, HEAD_C=[244., 655., 1006., 1386.], HEAD_TOP=4, FACE=(144, 4, 200))

def wisp(m, ps, w, th, paint, weight=None, taper=(.55, 1, .95, .75, .45, .04)):
    """Mecha que afina aos poucos, por uma curva suave."""
    A = np.array(ps, float); t = np.linspace(0, 1, len(A)); f = PchipInterpolator(t, A); lock(m, [tuple(f(u)) for u in np.linspace(0, 1, 7)], w, th, paint, weight, taper)
def feet(paint, y0, y1, F, K):
    """Na folha os pés não estão à mesma distância do eixo: lê a tinta ao lado. F e K: deslocamento de cada pé, na frente e nas costas, em y0 e y1."""
    def f(q, t, n):
        k = 0 if (t[0] + t[1] + t[2])[0] < 0 else 1; T = F if n[2] >= 0 else K
        return paint(q, [np.array(v, float) + (lerp(v[1], [y0, y1], [T[k][0], T[k][1]]), 0, 0) for v in t], n)
    return f

def hero_head(m, sh, hair, dy=0, bun=(27, -37), lobe=5, bang=(0, 4.6)):
    """Cabeça, coque, mecha da testa, brincos e o cabelo solto nas costas. dy: quanto a cabeça está abaixo da folha original; bun: linha e z do coque; lobe: z do alargador; bang: deslocamento e largura da mecha."""
    d, h4 = solid(*hair[:2]), solid(*hair); q = lambda y: y + dy
    face(m, sh, q(90), q(150), 37, -20, m.skin, fringe=q(61), neck=None)
    ears(m, 37, q(80), q(114), -8, 13, 10)
    for k in (1, -1):                                          # alargadores
        for r, x, c in ((5.6, 41, ((206, 200, 196), (236, 230, 226))), (3.5, 43.5, ((26, 26, 34), (44, 46, 58)))):
            flat(m, [(k * x, q(113) + r * math.sin(t), lobe + r * math.cos(t)) for t in np.linspace(0, 2 * math.pi, 9)[:-1]], 4, W_HEAD, solid(*c), (k, 0, .25))
    paint = P(head=True, front_bias=1.0, hair=True)
    V = [(q(y), *r) for y, *r in [(23, 14, 625, 662), (28, 26, 609, 670), (36, 35, 595, 678), (48, 41, 583, 684), (62, 43.5, 578, 688), (85, 44, 580, 690), (110, 43, 590, 688), (124, 41, 598, 684)]]
    wig(m, sh, [(a, q(y)) for a, y in [(0, 56), (10, 53), (20, 54), (32, 55), (42, 57), (52, 60), (62, 67), (74, 76), (82, 97), (87, 99), (92, 82), (108, 78), (118, 100), (140, 120), (180, 122)]], V, d, paint, dz=16, tuck=lambda a: lerp(abs(a), [0, 40, 60, 80, 95, 180], [2, 3, 5, 5, 2, 0]))
    # coque: bola, o elástico e as pontas que escapam
    C = (0, *bun); j = lambda v: (v[0], v[1] + bun[0] - 27, v[2] + bun[1] + 37); cap(m, C, (18.5, 15.5, 17.5), paint, rows=7, n=12, low=1.3); loop(m, j((0, 38, -27)), 11, 3, W_HEAD, d, (0, -.75, -.7), n=12)
    for a, b, w in (((8, 38, -44), (30, 27, -52), 4), ((-8, 38, -44), (-27, 30, -56), 4), ((-9, 34, -46), (-14, 12, -20), 3), ((4, 42, -50), (14, 33, -69), 4)): spike(m, j(a), j(b), w, 3, (0, -1, .3), h4, bend=(0, 2, 0))
    # cabelo solto
    M = [(46, 26, 660, 688), (62, 42, 652, 693), (85, 45, 650, 696), (110, 47, 654, 699), (135, 51, 656, 705), (160, 55, 660, 711), (185, 58, 672, 718), (210, 56, 690, 725), (235, 49, 700, 730), (258, 38, 707, 731), (280, 22, 712, 728)]
    mane(m, [(q(y), B.CX - h, B.CX + h, a, b) for y, h, a, b in M], P('all', squeeze=lambda p: p[0] * .9), d, n=20, jag=15)
    for k in (1, -1):
        for ps, w in (([(40, 50, -20), (56, 58, -26), (74, 74, -34)], 6), ([(40, 58, -12), (52, 58, -14), (66, 51, -16)], 5), ([(42, 74, -40), (52, 92, -52), (56, 104, -70)], 6), ([(44, 104, -26), (54, 122, -34), (64, 134, -40)], 7), ([(48, 120, -30), (58, 148, -38), (72, 172, -44)], 9), ([(50, 150, -44), (60, 190, -62), (74, 222, -74)], 11),
                      ([(40, 190, -74), (46, 240, -82), (52, 270, -80)], 10), ([(22, 220, -84), (26, 262, -86), (32, 292, -80)], 10), ([(26, 60, -44), (30, 74, -60), (30, 98, -82)], 7), ([(24, 95, -50), (30, 112, -64), (28, 129, -78)], 7), ([(30, 135, -56), (36, 160, -74), (30, 181, -90)], 8), ([(16, 180, -70), (20, 204, -84), (18, 224, -94)], 9)):
            wisp(m, [(x * k, q(y), z) for x, y, z in ps], w, 4, h4)
    wisp(m, [(0, q(215), -80), (2, q(262), -86), (4, q(306), -78)], 11, 4, h4); wisp(m, [(0, q(140), -58), (-8, q(180), -80), (-4, q(222), -90)], 9, 4, h4)
    # mecha da testa
    g = bang[0]; lock(m, [(19 + g, q(43), 61), (26 + g, q(56), 63), (32 + g, q(76), 59), (35 + g, q(98), 53), (34 + g, q(120), 48)], bang[1], 3, h4, W_HEAD, (.7, 1.1, 1, .8, .1)); lock(m, [(24 + g, q(46), 58), (33 + g, q(64), 54), (37 + g, q(90), 46)], 3, 2.4, h4, W_HEAD, (.7, 1, .8, .1))

def build(m, sh):
    m.skin = tones(sh, (226, 100, 262, 124)); m.skin = ((196, 168, 158), (228, 206, 194), (240, 222, 210)); hair = tones(sh, (980, 60, 1035, 200), 4); cloth = tones(sh, (180, 230, 290, 340)); socks = tones(sh, (140, 915, 172, 935)); m.dark = tuple(int(v * .7) for v in cloth[0])
    m.joints = {'chest': (0, 330, -8), 'neck': (0, 172, -10), 'head': (0, 144, 2), 'upperArmR': (-94, 214, -30), 'lowerArmR': (-126, 366, -28), 'handR': (-147, 502, 14), 'upperLegR': (-50, 508, 6), 'lowerLegR': (-84, 730, -4), 'footR': (-88, 938, -20)}
    nape(m, [(128, 25, 612, 662), (150, 27, 609, 665), (172, 30, 606, 668), (190, 34, 606, 672)], P('fb', squeeze=lambda p: p[0] * .85, ymin={0: 152}, ymax={2: 60}))
    # túnica: a parte de cima e a aba
    blind = lambda x, y, z, n: n[2] < 0 and y < 300 and abs(x) < 64    # a folha mostra o cabelo aqui
    body(m, [(164, 40, 622, 684), (172, 54, 612, 692), (182, 76, 604, 699), (194, 98, 598, 704), (206, 106, 594, 706), (230, 101, 585, 707), (262, 90, 573, 706), (300, 81, 566, 704), (345, 75, 567, 700), (372, 73, 562, 699), (388, 75, 561, 700), (402, 78, 565, 700)], k=14, n=22,
         paint=zone(lambda x, y, z, n: blind(x, y, z, n) or y < 199 and abs(x) > 46, solid(*cloth[1:]), P('fb', ymin={0: 184, 2: 190}, squeeze=lim([164, 190, 210, 260, 300, 400], [48, 84, 98, 84, 74, 68]))))
    R = wide(m, [(392, 170, 320, 562, 702), (406, 162, 328, 556, 706), (430, 156, 334, 555, 708), (462, 148, 341, 551, 711), (494, 140, 348, 546, 714), (527, 133, 354, 542, 719)], n=24, k=8, cap1=False, hemfn=lambda x, z: lerp(abs(x), [0, 110], [2, -4]) + lerp(z, [-70, 100], [8, 0]),
             paint=hip(cloth[1:], P('all', front_bias=1.05, ymin={0: 400, 2: 402}, ymax={0: 522, 2: 530}, squeeze=lim([392, 440, 527], [70, 84, 106], .96)), 540, .62)); lining(m, R[-1], w_skirt, (m.dark, cloth[0]), depth=50, k=.95)
    # botão dourado
    flat(m, [(53 + 7.5 * math.sin(t), 219 + 7.5 * math.cos(t), 47 - 3 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 11)[:-1]], 7, W_CHEST, solid((132, 100, 48), (188, 150, 78), (220, 188, 116)), (.45, 0, 1))
    # calça bufante
    side = lim([480, 540, 590, 640], [88, 100, 114, 220], .97)
    body(m, [(470, 80, 566, 698), (515, 92, 556, 704), (540, 102, 550, 708), (570, 104, 548, 710), (605, 84, 560, 700), (640, 40, 600, 670)], w_torso, hip(cloth[1:], P('fb', ymin={0: 540, 2: 546}, squeeze=side), 670), k=6)
    tubes(m, [(490, 158, 245, 562, 700), (522, 146, 245, 553, 706), (545, 134, 245, 546, 712), (590, 121, 245, 541, 716), (660, 103, 245, 531, 728), (700, 94, 245, 526, 737), (740, 84, 245, 522, 742), (780, 70, 244, 521, 754), (803, 64, 242, 530, 763), (832, 77, 240, 543, 756), (862, 95, 240, 548, 742), (886, 110, 220, 574, 730), (904, 129, 180, 612, 708)], w_leg, k=17, n=14,
          paint=hip(cloth[1:], P(front_bias=.95, side_from=648,  ymin={0: 540, 2: 546}, squeeze=side), 652), inside=(m.dark, cloth[0]))
    # meias e sandálias
    FK = ((0, 0), (15, 17)), ((-16, -11), (-6, -13))
    tubes(m, [(892, 137, 176, 640, 698), (915, 137, 176, 640, 698), (935, 134, 177, 637, 699), (952, 126, 178, 624, 700)], w_leg, paint=feet(P(ymin={k: 918 for k in range(4)}), 938, 990, *FK), k=5)
    shoes(m, 994, (74, 182, 580, 709), [(994, 584, .95), (984, 592, .92), (968, 616, .87), (952, 642, .84)], (938, 133, 178, 637, 699, 0), 1012, sole=solid((134, 112, 86), (158, 134, 104), (176, 152, 120)), upper=feet(P(ymax={0: 984, 1: 990, 2: 984, 3: 990}), 938, 990, *FK))
    # mangas largas e mãos
    tubes(m, [(190, 142, 178, 660, 700), (202, 130, 176, 650, 709), (228, 119, 171, 643, 714), (262, 112, 167, 637, 716), (300, 104, 163, 637, 716), (350, 92, 160, 635, 717), (400, 77, 154, 627, 717), (450, 63, 149, 615, 718), (498, 52, 146, 604, 721)], w_arm, k=13, n=14, e=2.5, keep=.9, inside=(m.dark, cloth[0]), hemfn=lambda x, z: lerp(z, [-72, -30, 44], [44, 42, 2]) + lerp(x, [98, 192], [14, -4]), ymax={0: 490, 1: (-40, 534, -6, 488), 2: 505, 3: (-40, 534, -6, 484)}, ymin={0: 212, 2: 214})
    arm(m, 'RL', [(440, 82, 118, 624, 668), (480, 80, 116, 620, 660), (510, 79, 115, 616, 654)], 506, 96, 600, 652, k=1.06, paint=solid(*m.skin[:2]))
    # gola alta
    B.collar(m, [(184, 44, -34, 43, 9), (170, 42, -31, 46, 9), (153, 41, -28, 48, 9)], P('all', front_bias=1.5, ymin={0: 158, 1: (-28, 146, 48, 172), 3: (-28, 146, 48, 172), 2: 330}, squeeze=lambda p: p[0] * .94), m.dark, cloth[0], depth=20, thick=.9, n=18)
    m.hair_layer = lambda r, g, b: (r < 60) & (g >= r - 1) & (b < r + 14) & (r > 18)
    m.erase = ((214, 58, 632, 136), [[(598, 60), (602, 90), (602, 122)], [(268, 62), (276, 84), (278, 120)]], 13)   # a mecha é uma peça: sai da pintura
    hero_head(m, sh, hair)
