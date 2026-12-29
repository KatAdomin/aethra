"""Topete alto, jaqueta preta aberta com gola e punhos de pelo, plaqueta no peito e cinto com fivela de estrela."""
from .parts import *
AXES = dict(CX=255., CB=1021., ZL=668., ZR=1362., GROUND=985, SCALE=.00200, HEAD_C=[256., 638., 1018., 1392.], HEAD_AT=([256., 638., 1018., 1387.], 6), HEAD_TOP=6, FACE=(156, 3, 200))

def build(m, sh):
    m.skin = tones(sh, (225, 225, 285, 260)); hair = tones(sh, (985, 30, 1055, 65), 4); cloth = tones(sh, (180, 210, 215, 280)); jean = tones(sh, (170, 560, 230, 640)); white = (*tones(sh, (960, 100, 1080, 165)), (240, 238, 232)); belt = tones(sh, (185, 396, 225, 408)); m.dark = cloth[0]
    m.joints = {'chest': (0, 320, -4), 'neck': (0, 165, -4), 'head': (0, 132, 6), 'upperArmR': (-104, 210, -30), 'lowerArmR': (-128, 350, -40), 'handR': (-142, 484, -4), 'upperLegR': (-46, 490, 30), 'lowerLegR': (-60, 700, -8), 'footR': (-78, 905, -36)}
    nape(m, [(128, 24, 630, 674), (155, 27, 632, 682), (180, 34, 622, 690), (196, 40, 612, 694)], split(P('fb', squeeze=lambda p: p[0] * .8, ymin={0: 148}), solid(*m.skin[:2])))
    # tronco: jaqueta e peito
    B1 = [(168, 44, 644, 724), (178, 66, 632, 732), (190, 88, 618, 738), (208, 94, 606, 741), (240, 90, 592, 742), (270, 84, 590, 740), (305, 72, 590, 728), (345, 62, 590, 712), (392, 64, 588, 700)]
    body(m, B1, k=14, paint=zone(lambda x, y, z, n: y > 300 and (n[2] < .1 or abs(x) > 58), solid(*m.skin[:2]), P('fb', squeeze=lim([168, 200, 250, 390], [46, 80, 78, 56]), ymax={2: 340})))
    G = []
    for a in np.linspace(38, 322, 23):
        t = math.radians(a); s, c = math.sin(t), math.cos(t); col = []
        for y in (222, 250, 280, 310, 338, 356):
            rx, zf, zb = lerp(y, [222, 250, 300, 356], [94, 90, 86, 88]), lerp(y, [222, 260, 356], [70, 76, 62]), lerp(y, [222, 300, 356], [-74, -74, -66]); q = (abs(s) ** 2.5 + abs(c) ** 2.5) ** (-1 / 2.5); col.append((rx * s * q * 1.02, y, (zf if c > 0 else -zb) * c * q * 1.03 + (0 if c > 0 else 0)))
        G.append(col)
    jacket(m, G, P('fb', squeeze=lim([222, 356], [84, 78]), ymax={0: 338, 2: 345}), solid(cloth[0]))
    fur(m, [np.array(c[-1]) + (0, -2, 0) for c in G], 17, 8, solid(*white[:3]), w_torso, 5, lambda p, i: (p[0] * .003, 1, p[2] * .003))
    for k in (1, -1): strand(m, [(k * 38, 222, 72), (k * 52, 290, 66), (k * 68, 354, 52)], [2.4] * 3, [2.4] * 3, solid((196, 198, 204), (226, 228, 232)), w_torso)
    # gola de pelo
    ring = [(s * lerp(c, [-1, 0, .9], [74, 98, 40]), lerp(c, [-1, -.3, .4, .94], [122, 128, 150, 192]), lerp(c, [-1, 0, .94], [-74, -24, 58])) for s, c in ((math.sin(t), math.cos(t)) for t in np.radians(np.linspace(20, 340, 27)))]
    rope(m, ring, [15 + 9 * math.sin(math.pi * i / 26) for i in range(27)], solid(*white), W_CHEST, n=7)
    C0 = np.array([0, 150, -14]); 
    for j, (dy, ln, th) in enumerate(((-9, 40, 12), (6, 42, 13), (-20, 30, 11), (-2, 40, 14), (-14, 36, 13))): fur(m, [np.array(p) + (0, dy, 0) for p in ring], ln, th, solid(*white), W_CHEST, 7 + j, lambda p, i, up=(-.75, .3, -1.3, -.2, -.45)[j]: np.array([p[0], 0, p[2] + 14]) / 90 + (0, up, 0), th=6)
    # cinto, fivela, plaqueta
    body(m, [(386, 72, 584, 694), (391, 74, 580, 697), (411, 77, 578, 699), (416, 76, 580, 698)], lambda p: {'spine': .4, 'hips': .6}, P('fb', ymin={0: 395, 2: 396}, ymax={0: 408, 2: 412}, squeeze=side_in(60, .8)), k=4)
    flat(m, [(-22, 390, 91), (22, 390, 91), (22, 416, 92), (-22, 416, 92)], 8, W_HIPS, P('fb'), (0, 0, 1)); star(m, 0, 403, 95, 13, 11, W_HIPS, solid((150, 128, 60), (206, 184, 96)), 3)
    flat(m, [(-7, 197, 72), (8, 197, 72), (8, 222, 76), (-7, 222, 76)], 5, W_CHEST, P('fb'), (0, 0, 1))
    for k in (1, -1): strand(m, [(k * 22, 172, 48), (k * 12, 188, 62), (0, 198, 72)], [1.3] * 3, [1.3] * 3, solid((120, 122, 130)), W_CHEST)
    # calça e bota
    side = lim([412, 470, 560, 600], [70, 80, 88, 200], .95)
    body(m, [(408, 76, 577, 699), (440, 84, 572, 703), (480, 89, 573, 703), (515, 84, 578, 700), (548, 40, 600, 680)], w_torso, hip(jean[1:], P('fb', ymin={0: 422, 2: 424}, squeeze=side), 580), k=6)
    tubes(m, [(440, 172, 254, 573, 703), (500, 164, 253, 578, 702), (550, 162, 245, 586, 699), (600, 163, 236, 596, 698), (650, 164, 226, 612, 703), (690, 162, 223, 630, 714), (740, 167, 226, 646, 729), (800, 165, 215, 663, 730), (850, 160, 206, 668, 729), (876, 151, 204, 669, 734), (898, 151, 201, 671, 735)], w_leg, k=15, n=12, paint=hip(jean[1:], P(front_bias=.95, side_from=580, squeeze=side), 584), inside=(jean[0], jean[0]))
    shoes(m, 970, (71, 203, 600, 738), [(970, 603, .98), (956, 610, .95), (938, 638, .91), (922, 658, .88)], (890, 154, 199, 674, 733, 0), 985, split=966)
    # braços
    arm(m, 'RL', [(180, 142, 182, 668, 716), (194, 124, 178, 658, 732), (225, 117, 176, 655, 742), (260, 118, 173, 662, 742), (300, 112, 172, 670, 740), (345, 101, 164, 675, 740), (380, 98, 156, 672, 734), (420, 98, 148, 666, 722), (450, 99, 142, 662, 712)], 476, 113, 646, 702, keep=.84, k=1.08, skinny=False)
    tubes(m, [(446, 97, 142, 656, 706), (484, 96, 134, 652, 704)], w_arm, k=2, paint=solid(*m.skin))
    for s in 'RL':
        k = -1 if s == 'R' else 1; c = np.array([k * 141, 456, B.ZL - 688]); pts = [c + (math.sin(t) * 24, 0, math.cos(t) * 28) for t in np.linspace(0, 2 * math.pi, 13)[:-1]]
        rope(m, [c + (0, -13, 0), c, c + (0, 13, 0)], [24, 29, 23], solid(*white), rigid('lowerArm' + s), n=9)
        for j, (dy, up) in enumerate(((-6, -.9), (4, .1), (8, .9))): fur(m, [p + (0, dy, 0) for p in pts], 23, 9, solid(*white), rigid('lowerArm' + s), 30 + j, lambda p, i, up=up, c=c: np.array([p[0] - c[0], 0, p[2] - c[2]]) / 28 + (0, up, 0), th=5)
    # cabeça
    face(m, sh, 90, 145, 37, -13, m.skin, fringe=70)
    ears(m, 37, 74, 104, -8, 10, 8)
    m.hair_layer = lambda r, g, b: (b > r + 6) & (r < 90) & (r > 28)
    d, h4 = solid(*hair[:2]), solid(*hair)
    V = [(14, 15, 622, 668), (20, 32, 604, 682), (32, 42, 592, 690), (46, 46, 587, 693), (60, 45, 589, 692), (80, 39, 600, 690), (104, 35, 622, 682)]
    wig(m, sh, [(0, 66), (12, 70), (24, 66), (34, 74), (44, 70), (52, 80), (58, 96), (63, 100), (68, 78), (84, 74), (98, 80), (112, 98), (140, 104), (180, 106)], V, d, tuck=lambda a: lerp(abs(a), [0, 45, 60, 90, 180], [2, 6, 8, 6, 0]))
    rnd = np.random.RandomState(4)
    for el, az in golden(30, 2, 88):                             # cachos do topete
        if el < 22 and abs(az) > 95: continue
        e, a = math.radians(el), math.radians(az); dd = np.array([math.cos(e) * math.sin(a), -math.sin(e), math.cos(e) * math.cos(a)]); K0 = np.array([43., 42, 50]); p = np.array([0, 57, 28]) + dd * K0; t = np.cross(dd, (0, 1, .3)); t /= np.linalg.norm(t); t = t * rnd.choice([-1, 1]); spike(m, p - t * 14 - dd * 6, p + t * 15 - dd * 3, 12, 6, dd, h4, bend=dd * 6, mid=.5, mid_w=1.1)

from .parts import cloth as _cloth
def jacket(m, G, paint, inner): _cloth(m, G, w_torso, paint, inner, lambda p: (p[0], 0, p[2] + 2), 5)
