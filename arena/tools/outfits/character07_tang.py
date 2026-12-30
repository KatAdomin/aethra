"""Jaqueta chinesa amarela de gola alta e fechos pretos, punhos brancos, calça preta presa no tornozelo e sapatilhas."""
from .heads import *
AXES = dict(CX=226., CB=990., ZL=624., ZR=1372., GROUND=1000, SCALE=.001918, FACE=(126, 10, 200))
YEL = lambda a: (a[..., 0] > a[..., 2] + 50)
FIT = dict(tips=126, eyes=(118, 140, 42, 28), tone=TONE7, splay=30, notch=0, dim=118, blob=lambda a: (a[..., 0] < 200) & (abs(a[..., 0] - a[..., 2]) < 42) & (a[..., 0] > 125) & (a[..., 0] > a[..., 2] + 6), targets=('legLsock', 'legRsock'), flat=('gearknot', 'legLslip', 'legRslip'), still=('gearknot', 'legLslip', 'legRslip'), layers=((('bodyhip', 'legL', 'legR'), ('bodycoat',)), (('face',), ('collar',))),
           rej=dict(bodycoat=lambda a, y, v: ~YEL(a) & (a.min(2) > 60), collar=lambda a, y, v: (a[..., 0] - a[..., 2] < 62), legLsock=lambda a, y, v: a.max(2) < 120, legRsock=lambda a, y, v: a.max(2) < 120, legLcuff=lambda a, y, v: a.max(2) > 90, legRcuff=lambda a, y, v: a.max(2) > 90, hair=lambda a, y, v: YEL(a), nape=lambda a, y, v: YEL(a)),
           far={1: [(640, 584), (700, 600), (800, 616), (870, 624), (915, 628), (940, 622), (958, 600), (972, 584), (1010, 576)], 3: [(640, 1432), (700, 1412), (800, 1392), (870, 1380), (915, 1378), (940, 1392), (958, 1416), (972, 1450), (1010, 1462)]})

def hem_(a):
    a = abs(a); return float(lerp(a, [0, 14, 90, 158, 180], [567, 567, 524, 577, 489]))
def build(m, sh):
    m.skin = ((196, 150, 138), (226, 188, 174), (242, 212, 200)); ink = ((18, 17, 22), (28, 26, 33)); yel = ((112, 78, 34), (160, 112, 48)); white = ((150, 148, 156), (196, 194, 200)); m.dark = yel[0]
    m.joints = {'chest': (0, 330, -4), 'neck': (0, 196, -12), 'head': (0, 170, -10), 'upperArmR': (-84, 236, -16), 'lowerArmR': (-112, 366, -20), 'handR': (-132, 498, -2), 'upperLegR': (-46, 510, 4), 'lowerLegR': (-74, 710, -14), 'footR': (-96, 925, -36)}
    neck_(m, [(148, 26, 602, 656), (176, 27, 600, 660), (200, 30, 598, 662)], 'nape')
    with tag(m, 'collar'): R = body(m, [(158, 60, 564, 676), (172, 59, 563, 674), (186, 57, 566, 670), (198, 58, 568, 668), (212, 62, 572, 672)], W_COLLAR, P('all'), k=5, n=22, cap0=False, cap1=False); lining(m, R[0], W_COLLAR, ink, depth=34, k=.9, down=False)
    T = [(208, 62, 575, 672), (222, 88, 572, 676), (246, 86, 565, 679), (290, 78, 555, 678), (340, 71, 553, 674), (380, 71, 551, 674), (420, 78, 546, 676), (470, 88, 540, 678), (520, 98, 533, 684), (580, 104, 526, 692)]
    coat(m, T, hem_, [(208, .6), (428, .6), (470, 9), (567, 30)], 'coat', yel, lambda p: w_torso(p) if p[1] < 440 else w_skirt(p), n=60, k=16)
    with tag(m, 'gearknot'):
        rope(m, [(p[0] * 1.01, p[1] - 1, p[2] * 1.01) for p in [*R[0], R[0][0]]], 2.6, solid(*ink), W_COLLAR, n=5, caps=False); rope(m, [(0, y, B.ZL - z) for y, z in ((158, 563), (172, 561), (190, 564), (206, 570))], 2.4, solid(*ink), W_COLLAR, n=5)
        rope(m, [(0, y, B.ZL - at(T, y)[1] - 1.5) for y in range(208, 434, 18)], 2.2, solid(*ink), w_torso, n=5)
        for y in (228, 267, 310, 354, 396): zf = B.ZL - lerp(y, [r[0] for r in T], [r[2] for r in T]); rope(m, [(-26, y, zf - 6), (-14, y, zf + .5), (2, y, zf + 3), (16, y, zf + .5), (28, y, zf - 6)], 4.6, solid(*ink), w_torso, n=6)
    sleeves(m, arm_rows(sh, [214, 228, 250, 280, 310, 335, 352, 372, 400, 425, 442], [(214, 58), (250, 70), (300, 72), (360, 72), (400, 78), (442, 86)], [(214, 604, 662), (250, 602, 678), (300, 602, 680), (350, 598, 676), (400, 594, 676), (442, 586, 674)]), 'coat', yel, k=14, drop=0)
    sleeves(m, [(436, 65, 140, 581, 674), (440, 63, 141, 580, 676), (486, 59, 139, 577, 675)], 'cuff', white, k=4, cap0=False, hemfn=lambda x, z: lerp(x, [86, 167], [4, -10]))
    sleeves(m, [(470, 76, 118, 604, 652), (496, 77, 114, 606, 648)], 'inner', ink, k=3)
    pair(m, 494, 92, 596, 643)
    trunk(m, [(428, 74, 556, 668), (470, 82, 552, 672), (520, 92, 552, 674), (556, 60, 575, 650)], 'hip', k=5)
    trousers(m, leg_rows(sh, [450, 480, 510, 540, 570, 600, 640, 680, 695, 720, 760, 800, 840, 858, 876, 890], over=[(450, 80, 0), (510, 92, 0), (545, 94, 0)]), inside=ink, k=16)
    trousers(m, [(886, 100, 147, 618, 698), (892, 98, 148, 618, 700), (916, 102, 143, 622, 694)], 'cuff', ink, k=4, cap0=False)
    trousers(m, [(900, 104, 140, 628, 690), (925, 101, 139, 630, 694), (945, 95, 139, 616, 698), (962, 89, 141, 602, 700), (978, 86, 142, 594, 700), (990, 86, 142, 592, 700)], 'sock', k=8, cap0=False)
    slipper(m, (62, 146, 582, 708), 1000, 992, 954, 966, .62)
    head7(m, sh, LOCK7)
