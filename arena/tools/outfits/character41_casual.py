"""Cardigã rosa de botões, gargantilha de renda, saia branca de babados, meias de babado e sapato plataforma; asas e auréola."""
from .heads import *
AXES = dict(CX=242., CB=1010., ZL=606., ZR=1396., GROUND=997, SCALE=.001915, FACE=(120, 40, 244, 56))
BONES = bones41(76)
PINK = lambda a: a[..., 0] > a[..., 1] + 48
def clean(sh): nowings(sh, 395, 62, 14, (214, 100, 156))
FIT = FIT41 | dict(edit=clean, plug=False, veil=221, swap=dict(fringe=lambda *a, **k: None), flat=('gearlace', 'gearhoop', 'legLband', 'legRband', 'legLsock', 'legRsock'), still=('gearlace', 'gearhoop'), layers=((('bodytier2',), ('bodytier1',)), (('bodytier1', 'bodyhip'), ('bodyknit',))),
           grow=1, rej=dict(bodyknit=lambda a, y, v: ~PINK(a) & ~(SK41(a) & (y < 296) & (v == 0)) & ~((v == 0) & (y > 300) & (y < 462) & (abs(np.arange(a.shape[1])[None] - 249) < 9)), bodytier1=lambda a, y, v: PINK(a) | SK41(a) | (a.max(2) < 120), bodytier2=lambda a, y, v: PINK(a) | SK41(a) | (a.max(2) < 120), arm=lambda a, y, v: ~PINK(a), nape=lambda a, y, v: ~SK41(a) | PINK(a), legLskin=lambda a, y, v: ~SK41(a), legRskin=lambda a, y, v: ~SK41(a), hand=lambda a, y, v: ~SK41(a) | PINK(a), shoe=lambda a, y, v: a.max(2) > 100))
COLS = [(0, 160), (8, 164), (15, 156), (23, 162), (31, 158), (39, 167), (46, 182), (52, 204), (58, 214), (70, 213), (79, 200), (84, 174), (94, 168), (102, 196), (112, 213), (130, 217), (155, 217), (180, 217)]

def build(m, sh):
    m.skin = SKIN41; pink = ((140, 54, 98), (188, 82, 134)); white = ((164, 152, 168), (206, 194, 208), (224, 214, 224)); m.dark = pink[0]; m.joints = dict(JOINTS41); black = ((22, 20, 27), (36, 34, 42)); ws = solid(*white)
    neck_(m, [(200, 18, 590, 628), (228, 19, 588, 628), (246, 23, 584, 632), (258, 32, 582, 638)], 'nape')
    with tag(m, 'gearlace'):
        m.loft([[(x * (1 + .05 * (i % 2)), y, z * (1 + .05 * (i % 2))) for i, (x, _, z) in enumerate(oval(y, -r, r, *Zs(a, b), 26, 2.2, 3))] for y, r, a, b in ((227, 24, 582, 632), (231, 22, 584, 630), (243, 22.5, 583, 631), (248, 25, 580, 634))], W_NECK, ws, cap0=False, cap1=False)
        cap(m, (0, 243, 28), (3, 3, 3), solid((180, 178, 190), (236, 236, 244)), rows=3, n=6, low=1.4)
    with tag(m, 'bodyknit'):
        R = bust(m, [(240, 34, 582, 640), (246, 50, 578, 644), (254, 62, 572, 647), (270, 68, 564, 650), (300, 68, 553, 652), (340, 70, 546, 656), (380, 76, 543, 660), (420, 84, 539, 667), (450, 88, 531, 675), (468, 88, 527, 680), (482, 85, 530, 681)], P('fb'), 8, 2, k=16, n=24); lining(m, R[-1], w_torso, pink, depth=14)
    sleeves(m, arm_rows(sh, [246, 258, 280, 305, 335, 365, 395, 425, 452, 476, 496, 510], [(246, 46), (270, 62), (300, 66), (376, 78), (428, 86), (480, 95), (510, 104)], [(246, 594, 636), (270, 592, 646), (300, 590, 652), (350, 588, 658), (400, 585, 664), (450, 582, 668), (480, 578, 666), (510, 588, 645)]), 'knit', pink, k=15, drop=0)
    sleeves(m, [(504, 92, 142, 588, 642), (510, 93, 141, 589, 640), (530, 95, 137, 591, 637)], 'cuff', pink, k=3, cap0=False)
    pair(m, 528, 112, 590, 634, k=.95)
    trunk(m, [(462, 80, 540, 668), (490, 84, 536, 672), (540, 80, 548, 668)], 'hip', k=3, inside=white)
    h1, h2 = lambda a: float(lerp(a, [-180, -130, -90, -50, 0, 40, 75, 130, 180], [706, 690, 648, 668, 692, 674, 642, 680, 706])), lambda a: float(lerp(a, [-180, -90, -40, 0, 40, 85, 130, 180], [825, 795, 818, 824, 806, 760, 797, 825]))
    coat(m, [(466, 82, 536, 672), (500, 92, 527, 679), (540, 104, 520, 684), (590, 120, 510, 694), (640, 134, 500, 706), (668, 140, 494, 712), (712, 154, 482, 724)], h1, None, 'tier1', white, w_skirt, n=60, k=16, pleat=3)
    coat(m, [(560, 100, 526, 684), (620, 118, 514, 696), (690, 138, 504, 706), (740, 152, 494, 722), (792, 162, 486, 732), (830, 170, 482, 738)], h2, None, 'tier2', white, w_skirt, n=60, k=15, pleat=4)
    c = B.CX - 48
    trousers(m, [(560, c - 34, c + 36, 572, 664), (640, c - 28, c + 30, 588, 660), (720, c - 21, c + 22, 600, 652), (780, c - 20, c + 20, 598, 652), (844, c - 18, c + 18, 604, 644), (872, c - 18, c + 18, 606, 644)], 'skin', k=9)
    for s in 'RL':
        with tag(m, f'leg{s}sock'): tube(m, s, [(858, c - 24, c + 24, 598, 650), (866, c - 22, c + 22, 600, 648), (876, c - 20, c + 20, 602, 646), (900, c - 20, c + 20, 602, 646), (930, c - 21, c + 21, 598, 650), (950, c - 24, c + 24, 580, 652)], w_leg, ws, n=16, k=8)
        with tag(m, f'leg{s}sock'): q = (lambda r: r) if s == 'R' else mirror; m.loft([q([(x * (1 + (.03 if s else 0) * (i % 2)) - (0 if i % 2 else 0), y + 2 * (i % 2), z) for i, (x, _, z) in enumerate(oval(y, c - h - B.CX, c + h - B.CX, *Zs(a, b), 22, 2.3))]) for y, h, a, b in ((857, 23, 599, 649), (862, 26, 596, 652), (872, 24, 598, 650))], w_leg(s), ws, cap0=False, cap1=False)
    for s in 'RL':
        with tag(m, f'leg{s}band'): tube(m, s, [(878, c - 22, c + 22, 600, 649), (888, c - 22, c + 22, 600, 649)], w_leg, solid(*black), n=14, k=2, cap0=False)
    with tag(m, 'shoe'): shoes(m, 964, (147, 225, 530, 662), [(964, 532, .97), (950, 537, .95), (936, 548, .92), (924, 570, .86)], (916, c - 22, c + 22, 592, 658, 0), 997, split=962)
    face(m, sh, 173, 221, 37, -28, m.skin, fringe=162); ears(m, 37, 160, 193, -16, 0, 8)
    with tag(m, 'gearhoop'):
        for k in (1, -1): loop(m, (k * 45, 206, -3), 10.5, 2.8, W_HEAD, solid(*GOLD41), (k, 0, .5), n=14)
    V = [(87, 14, 588, 626), (93, 27, 573, 641), (104, 42, 557, 652), (116, 49, 546, 661), (128, 55.5, 540, 669), (140, 60, 538, 676), (152, 64, 540, 681), (164, 69, 546, 687), (176, 73, 551, 690), (186, 74, 556, 689), (196, 69, 562, 680), (206, 61, 570, 667), (217, 51, 582, 656)]
    wig(m, sh, COLS, V, solid(*HAIR41[:2]), tuck=lambda a: lerp(abs(a), [0, 50, 90, 180], [2, 4, 4, 0]), top=86); angel(m, 76)
