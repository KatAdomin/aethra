"""Cabelo loiro comprido e cavanhaque; roupa feita de tiras de papel em camadas, com algumas tiras verde-água, e pés descalços."""
from .parts import *
AXES = dict(CX=254., CB=1008., ZL=640., ZR=1366., GROUND=997, SCALE=.00194, HEAD_C=[254., 626., 1008., 1380.], HEAD_AT=([248., 626., 1003., 1373.], 8), HEAD_TOP=8, FACE=(148, 6, 200))

def build(m, sh):
    m.skin = tones(sh, (165, 740, 215, 860)); hair = tones(sh, (970, 60, 1035, 160), 4); paper = tones(sh, (190, 370, 330, 480)); mint = ((160, 196, 184), (184, 216, 206), (204, 230, 222)); m.dark = paper[0]
    m.joints = {'chest': (0, 330, 0), 'neck': (0, 160, -6), 'head': (0, 136, 2), 'upperArmR': (-104, 220, -8), 'lowerArmR': (-138, 380, 0), 'handR': (-156, 510, 16), 'upperLegR': (-56, 510, 8), 'lowerLegR': (-66, 700, -26), 'footR': (-74, 915, -42)}
    nape(m, [(124, 25, 618, 668), (172, 30, 616, 676)])
    white = (*paper, tuple(min(255, int(v * 1.05)) for v in paper[-1])); w4 = solid(*white); rnd = np.random.RandomState(38)
    def strips(rows, weight, seed, n, ln, wd, tilt=.35, front=None):
        """Volta de tiras de papel presas em cima e soltas embaixo. rows: (linha, x esq., x dir., pf, pb)."""
        for y, xa, xb, a, b in rows:
            for i in range(n):
                t = 2 * math.pi * (i + rnd.uniform(-.3, .3)) / n; s, c = math.sin(t), math.cos(t); q = (abs(s) ** 2.4 + abs(c) ** 2.4) ** (-1 / 2.4); z0, z1 = Zs(a, b); p = np.array([(xa + xb) / 2 - B.CX + (xb - xa) / 2 * s * q, y + rnd.uniform(-6, 6), (z0 + z1) / 2 + (z1 - z0) / 2 * c * q]); o = np.array([s, 0, c]); u = np.array([c, rnd.uniform(-.12, .12), -s]); L = ln * rnd.uniform(.8, 1.25); k = wd * rnd.uniform(.8, 1.25)
                d = np.array([0, 1, 0]) + o * tilt * rnd.uniform(.5, 1.4) + u * rnd.uniform(-.18, .18); d /= np.linalg.norm(d); e = p + d * L; m.tag = 'strip'; flat(m, [p - u * k * .8, p + u * k * .8, e + u * k, e - u * k * .9 + d * rnd.uniform(-5, 5)], 2.4, weight, solid(*mint) if rnd.rand() < .09 else w4, o + np.array([0, -.3, 0])); m.tag = None
    # túnica
    tun = [(300, 160, 350, 558, 706), (350, 152, 356, 546, 706), (420, 146, 364, 540, 700), (480, 138, 372, 535, 706), (540, 126, 384, 530, 716), (590, 124, 386, 532, 712)]
    R = wide(m, tun, lambda p: w_torso(p) if p[1] < 440 else w_skirt(p), zone(lambda x, y, z, n: abs(n[0]) > .6 or n[2] < 0, w4, P('fb', squeeze=lim([300, 400, 590], [80, 84, 110]))), n=24, k=9, cap0=False, cap1=False); lining(m, R[-1], w_skirt, (paper[0], paper[0]), depth=60, k=.94)
    C = curve(tun, at=(345, 392, 438, 484, 530, 572)); wt = lambda p: w_torso(p) if p[1] < 440 else w_skirt(p)
    strips([(y, a + 3, b - 3, c + 3, d - 3) for y, a, b, c, d in C], wt, 1, 26, 44, 12, .4)
    # capa
    wc = lambda p: (lambda a: {'chest': 1 - a, 'upperArmL' if p[0] > 0 else 'upperArmR': a})(.75 * smooth(60, 130, abs(p[0])) * smooth(170, 240, p[1]))
    capa = [(146, 208, 300, 612, 694), (158, 176, 332, 598, 712), (174, 142, 366, 584, 728), (196, 112, 396, 571, 738), (225, 92, 416, 556, 748), (262, 82, 426, 545, 752), (300, 80, 428, 542, 748)]
    R = wide(m, capa, wc, zone(lambda x, y, z, n: abs(n[0]) > .7 or n[2] < 0 and y > 200, w4, P('fb', ymin={0: 160, 2: 176}, squeeze=lambda p: p[0] * .9)), n=26, k=9, cap0=True, cap1=False); lining(m, R[-1], wc, (paper[0], paper[0]), depth=60, k=.93)
    C = curve(capa, at=(150, 172, 200, 234, 270)); strips([(y, a + 2, b - 2, c + 2, d - 2) for y, a, b, c, d in C[:2]], wc, 2, 20, 34, 11, .85); strips([(y, a + 2, b - 2, c + 2, d - 2) for y, a, b, c, d in C[2:]], wc, 3, 32, 44, 12, .42)
    # braços, pernas e pés
    s3 = solid(*m.skin); arm(m, 'RL', [(240, 118, 166, 614, 672), (320, 100, 148, 612, 668), (376, 92, 143, 612, 666), (402, 85, 138, 608, 662), (428, 81, 134, 604, 658), (454, 82, 126, 602, 652), (480, 82, 119, 602, 645), (512, 82, 114, 602, 640)], 508, 99, 598, 642, k=1.08, paint=s3)
    tubes(m, [(540, 160, 240, 582, 696), (600, 157, 236, 580, 690), (636, 156, 228, 583, 684), (662, 161, 222, 592, 685), (688, 163, 217, 614, 694), (714, 158, 220, 630, 704), (740, 154, 224, 641, 710), (766, 156, 222, 646, 708), (792, 160, 214, 652, 704), (818, 163, 208, 656, 701), (844, 165, 204, 659, 699), (896, 164, 201, 662, 699), (932, 156, 204, 654, 704)], w_leg, k=14, n=12, side_from=0, ymin={k: 640 for k in range(4)}, keep=.88)
    shoes(m, 985, (103, 205, 594, 708), [(985, 598, .97), (974, 608, .94), (958, 634, .88), (942, 656, .84)], (920, 158, 203, 656, 704, 0), 997, sole=solid(*m.skin[:2]), split=984)
    # cabeça
    face(m, sh, 84, 147, 35, -14, m.skin, fringe=58)
    ears(m, 35, 72, 106, -6, 9, 8)
    m.hair_layer = lambda r, g, b: (r > b + 44) & (g > b + 34) & (r > 120)
    d, h4 = solid(*hair[:2]), solid(*hair)
    V = [(16, 12, 606, 640), (28, 33, 582, 657), (40, 41, 573, 665), (52, 45, 570, 670), (76, 47, 573, 676), (100, 49, 580, 686), (125, 55, 592, 703), (150, 61, 604, 714), (184, 58, 620, 712)]
    wig(m, sh, [(0, 44), (8, 46), (16, 50), (26, 58), (36, 74), (42, 104), (47, 142), (54, 160), (64, 158), (70, 100), (76, 74), (90, 74), (96, 110), (104, 162), (120, 178), (150, 186), (180, 188)], V, d, zone(lambda x, y, z, n: y > 80 and n[2] > -.2, h4, P(head=True, hair=True)), tuck=lambda a: lerp(abs(a), [0, 45, 90, 180], [2, 6, 4, 0]), inset=60)
    for k in (1, -1): lock(m, [(k * 40, 62, 30), (k * 46, 100, 26), (k * 54, 134, 20), (k * 58, 162, 14)], 7, 5, h4, W_HEAD)
    fringe(m, V, [(8, 24, -20, 60, 12), (10, 24, 26, 62, 12), (4, 26, -36, 80, 12), (18, 28, 40, 84, 11)], P(head=True, front_bias=1.0, hair=True), out=1.03)
    rp = [(math.sin(t) * lerp(math.cos(t), [-1, 1], [44, 38]), 160 + 6 * math.cos(t), math.cos(t) * 40 - 14) for t in np.linspace(0, 2 * math.pi, 25)]; rope(m, rp, 8, w4, W_CHEST, n=6, caps=False)
