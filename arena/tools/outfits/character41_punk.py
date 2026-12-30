"""Touca listrada com estrela, cachos, suéter listrado preto e vinho, colares, bolsa, saia longa de pregas e botas plataforma; asas e auréola."""
from .heads import *
AXES = dict(CX=243.5, CB=1014., ZL=606.5, ZR=1399.5, GROUND=999, SCALE=.00191, FACE=(120, 38, 246))
BONES = bones41(74)
def clean(sh): nowings(sh, 395, 66, 14, (34, 28, 34))
STRIPE = lambda a: a.max(2) < 168
FIT = FIT41 | dict(edit=clean, plug=False, grow=2, blob=YEL41, flat=('gearchoker', 'gearstar', 'gearhoop', 'gearchain', 'gearpom', 'gearstrap'), still=('gearchoker', 'gearstar', 'gearhoop', 'gearchain', 'gearpom', 'gearstrap'), targets=('gearhat',), layers=((('bodyhip', 'bodyskirt'), ('bodyknit',)),),
           rej=dict(bodyknit=lambda a, y, v: (a.min(2) > 74) | SK41(a), bodyskirt=lambda a, y, v: (a.max(2) > 78) | (a[..., 0] > a[..., 1] + 24), arm=lambda a, y, v: SK41(a) | (a.min(2) > 74), nape=lambda a, y, v: ~SK41(a), gearhat=lambda a, y, v: YEL41(a) | SK41(a) | (a.min(2) > 80), hair=lambda a, y, v: ~YEL41(a) & (a.max(2) < 150) | (a[..., 0] > a[..., 1] + 62), legLskin=lambda a, y, v: ~SK41(a), legRskin=lambda a, y, v: ~SK41(a), leg=lambda a, y, v: SK41(a), hand=lambda a, y, v: ~SK41(a), face=lambda a, y, v: YEL41(a) | (y < 168) & ((a[..., 0] > a[..., 1] + 62) | (a.max(2) < 70) & (y < 157))))

def build(m, sh):
    m.skin = SKIN41; ink = ((24, 20, 24), (36, 31, 36)); wine = ((86, 24, 42), (118, 34, 58)); m.dark = ink[0]; steel = solid((104, 98, 108), (148, 142, 152), (172, 166, 176)); m.joints = dict(JOINTS41)
    neck_(m, [(200, 18, 590, 628), (228, 19, 588, 628), (246, 24, 584, 634), (262, 36, 578, 642)], 'nape')
    with tag(m, 'gearchoker'):
        body(m, [(226, 20.5, 586, 630), (229, 21.5, 584, 631), (239, 22, 583, 632), (242, 21, 585, 631)], W_NECK, solid((20, 18, 24), (34, 31, 38)), k=4, n=18, cap0=False, cap1=False, tilt=2)
        for a in range(-80, 81, 32): t = math.radians(a); cap(m, (22 * math.sin(t), 236 + 1, 1 + 24 * math.cos(t) - 2), (2.4, 2.4, 2.4), steel, rows=3, n=6, low=1.4)
    trunk(m, [(242, 42, 584, 640), (250, 58, 576, 644), (266, 70, 570, 648), (300, 73, 557, 652), (340, 74, 548, 656), (380, 77, 542, 660), (420, 84, 535, 668), (456, 94, 525, 677), (482, 97, 522, 679), (500, 95, 526, 677), (516, 90, 535, 672)], 'knit', k=14, n=24, inside=ink, tilt=4)
    sleeves(m, arm_rows(sh, [246, 258, 280, 305, 335, 365, 395, 425, 452, 476, 498, 514], [(246, 50), (270, 66), (300, 72), (376, 78), (428, 86), (480, 97), (514, 108)], [(246, 596, 640), (270, 592, 648), (300, 590, 655), (350, 584, 658), (400, 580, 664), (450, 576, 672), (500, 575, 676), (514, 580, 664)]), 'knit', ink, k=15, drop=0)
    sleeves(m, [(508, 82, 137, 582, 654), (514, 83, 136, 583, 650), (536, 88, 131, 586, 643)], 'cuff', ink, k=3, cap0=False)
    pair(m, 534, 109, 590, 635, k=.98)
    trunk(m, [(500, 86, 540, 668), (530, 88, 538, 668), (560, 70, 560, 655)], 'hip', k=3)
    coat(m, [(500, 90, 534, 672), (532, 95, 531, 674), (584, 104, 524, 684), (636, 113, 517, 693), (688, 122, 510, 703), (740, 131, 503, 715), (792, 139, 496, 728), (830, 146, 492, 732)], lambda a: float(lerp(a, [-180, -88, 0, 88, 180], [826, 806, 821, 792, 826])), None, 'skirt', ink, w_skirt, n=60, k=20, pleat=5)
    c = B.CX - 55
    trousers(m, [(560, c - 30, c + 40, 572, 664), (640, c - 24, c + 32, 588, 660), (730, c - 19, c + 21, 598, 650), (800, c - 16, c + 16, 602, 642), (840, c - 15, c + 15, 603, 639), (866, c - 15, c + 15, 604, 639)], 'skin', k=8)
    c -= 2; trousers(m, [(844, c - 23, c + 23, 594, 648), (860, c - 23, c + 23, 594, 650), (872, c - 24, c + 24, 590, 654), (892, c - 24, c + 24, 588, 655), (910, c - 27, c + 27, 580, 658), (932, c - 32, c + 32, 566, 662)], 'boot', ink, k=9, cap0=True)
    with tag(m, 'shoe'): shoes(m, 964, (B.CX - 107, B.CX - 22, 524, 672), [(964, 527, .96), (950, 531, .94), (936, 542, .91), (922, 562, .85)], (912, c - 26, c + 26, 584, 660, 0), 999, split=963)
    # colares, cordões, bolsa
    Z = lambda y: B.ZL - lerp(y, [r for r in range(245, 400, 10)], [side(sh, r)[0] if r > 262 else 578 for r in range(245, 400, 10)]) + 2
    with tag(m, 'gearchain'):
        for k in (1, -1):
            rope(m, [(k * 25, 246, 22), (k * 22, 262, Z(262) - 6), (k * 13, 286, Z(286)), (2, 308, Z(308))], 1.5, steel, W_CHEST, n=5); rope(m, [(k * 40, 246, 16), (k * 46, 262, Z(262) - 20), (k * 49, 300, Z(300) - 12), (k * 51, 340, Z(340) - 12), (k * 52, 376, Z(376) - 13)], 1.5, steel, W_CHEST, n=5)
        rope(m, [(2, 308, Z(308)), (2, 328, Z(328)), (2, 350, Z(350))], 1.6, steel, W_CHEST, n=5); flat(m, [(-1, 346, Z(350) + 1), (5, 346, Z(350) + 1), (5, 383, Z(383) + 2), (-1, 383, Z(383) + 2)], 4, W_CHEST, steel, (0, 0, 1)); flat(m, [(-9, 358, Z(360) + 2), (13, 358, Z(360) + 2), (13, 364, Z(360) + 2), (-9, 364, Z(360) + 2)], 4, W_CHEST, steel, (0, 0, 1))
    with tag(m, 'gearpom'):
        for k in (1, -1): C = np.array((k * 52, 382, Z(382) - 11)); cap(m, C, (7, 7, 7), solid(*wine), rows=5, n=8, low=2.8); fur(m, [C + np.array((math.sin(t), math.cos(t), .4)) * 5 for t in np.linspace(0, 6.283, 8)[:-1]], 6, 6, solid(*wine), W_CHEST, seed=2, out=lambda p, i, C=C: p - C)
    wb = lambda p: {'hips': .8, 'spine': .2}
    with tag(m, 'gearstrap'):
        rope(m, [(-50, 241, 2), (-56, 252, 22), (-62, 285, 40), (-70, 340, 52), (-76, 400, 60), (-84, 468, 66)], 3.4, solid(*ink), w_torso, n=6); rope(m, [(-50, 241, 2), (-56, 252, -26), (-64, 290, -46), (-76, 350, -53), (-86, 420, -56), (-97, 476, -48), (-102, 490, -10), (-98, 482, 36), (-94, 472, 58)], 3.4, solid(*ink), w_torso, n=6)
    with tag(m, 'gearbag'): plane(m, (-90, 506, 70), [(-22, -38), (22, -38), (23, 0), (22, 37), (-22, 37), (-23, 0)], 24, wb, P('all'), (-.45, 0, 1)); plane(m, (-94, 490, 80), [(-22, -20), (22, -20), (21, 8), (0, 13), (-21, 8)], 6, wb, P('all'), (-.45, 0, 1))
    # cabeça, cachos e touca
    face(m, sh, 173, 222, 37, -30, m.skin, fringe=166); ears(m, 37, 162, 194, -16, 0, 8)
    with tag(m, 'gearhoop'):
        for k in (1, -1): loop(m, (k * 44, 210, -5), 10, 2.8, W_HEAD, solid(*GOLD41), (k, 0, .4), n=14)
    V = [(120, 50, 556, 664), (135, 57, 552, 672), (150, 60, 552, 676), (165, 61, 554, 678), (180, 60, 560, 676), (195, 56, 568, 668), (208, 49, 580, 660), (220, 40, 592, 650)]; hr = P(head=True, front_bias=1.0, hair=True)
    wig(m, sh, [(0, 154), (10, 157), (20, 160), (30, 164), (40, 172), (50, 186), (60, 196), (72, 192), (80, 172), (90, 166), (100, 190), (112, 212), (130, 219), (155, 220), (180, 219)], V, solid(*HAIR41[:2]), tuck=lambda a: 2, top=119)
    fringe(m, V, [(a * k, 134, b * k, y, w) for k in (1, -1) for a, b, y, w in ((4, 7, 160, 10), (14, 19, 163, 10), (25, 31, 166, 10), (36, 43, 174, 10), (112, 112, 216, 12), (128, 128, 222, 12), (146, 146, 223, 12), (164, 164, 222, 12))], hr)
    with tag(m, 'hair'):
        for k in (1, -1): cap(m, (k * 55, 194, 14), (23, 24, 20), P('all', head=True), rows=8, n=12, low=math.pi / 2 + 1.5); cap(m, (k * 57, 190, -14), (18, 22, 18), P('all', head=True), rows=7, n=11, low=math.pi / 2 + 1.5)
    with tag(m, 'gearhat'):
        hp = P('all', head=True); R = [oval(y, -h, h, *Zs(a, b), 24, 2.4) for y, h, a, b in ((84, 34, 578, 636), (90, 54, 563, 660), (104, 63.5, 553, 670), (118, 62, 547, 677), (128, 62, 545, 680), (143, 52, 556, 668))]; m.loft(R, W_HEAD, hp, cap0=True, cap1=False)
        d = lambda z, a, b: lerp(z, [-75, 62], [b, a]); F_ = [[(x, d(z, u, v), z) for x, _, z in oval(130, -h, h, *Zs(p, q), 24, 2.4)] for u, v, h, p, q in ((120, 134, 62, 545, 680), (124, 142, 66, 541, 683), (134, 164, 67, 539, 682), (144, 184, 65, 543, 676))]; m.loft(F_, W_HEAD, hp, cap0=False, cap1=False); lining(m, F_[-1], W_HEAD, HAIR41[:2], depth=9, k=.94, down=False)
    with tag(m, 'gearstar'):
        c, o = (56, 131, 34), (.72, 0, .7); S5 = [((16 if i % 2 == 0 else 8.5) * math.sin(i * math.pi / 5), -(16 if i % 2 == 0 else 8.5) * math.cos(i * math.pi / 5)) for i in range(10)]; plane(m, c, S5, 5, W_HEAD, steel, o); plane(m, np.array(c) + np.array(o) * 2, [(x * .42, y * .42) for x, y in S5], 5, W_HEAD, solid(*wine), o)
    angel(m, 74)
