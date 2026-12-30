"""De rua: jaqueta preta acolchoada de gola grande, camiseta estampada, corrente dourada, cinto, jeans rasgado e tênis brancos de cano alto. Fivela e tênis são lisos, sem marca."""
from .heads import *
from PIL import Image
from PIL import ImageDraw
AXES = dict(CX=250., CB=1021., ZL=657., ZR=1379., GROUND=1008, SCALE=.00171, FACE=(138, 8, 226))
ICE = lambda a: (a[..., 2] > a[..., 0] + 8) & (a.max(2) > 96)
WHITE = lambda a: a.min(2) > 118
BRN = lambda a: (a[..., 0] > a[..., 2] + 14) & (a[..., 1] < .82 * a[..., 0])
PANTS = lambda a, y: ndimage.binary_dilation(ndimage.binary_opening(a.max(2) < 64, np.ones((6, 6))), iterations=3)
def clean(sh):
    """Tênis sem desenho de marca: as linhas da lateral somem."""
    im = Image.new('1', sh.mask.shape[::-1]); d = ImageDraw.Draw(im)
    for q in ([(137, 928), (176, 926), (176, 946), (160, 957), (143, 958), (136, 950)], [(324, 926), (362, 928), (364, 950), (357, 958), (340, 957), (324, 946)], [(700, 920), (747, 922), (747, 942), (725, 967), (703, 968)], [(1312, 932), (1345, 934), (1372, 944), (1372, 971), (1345, 971), (1312, 954)], [(874, 938), (905, 942), (952, 924), (952, 941), (905, 965), (876, 965)], [(1091, 924), (1135, 940), (1168, 938), (1171, 965), (1140, 965), (1091, 941)]): d.polygon(q, fill=1)
    M = np.asarray(im) & sh.mask; b = np.stack([ndimage.percentile_filter(sh.a[..., k], 82, size=17) for k in range(3)], -1); sh.a = np.where(M[..., None] & (b.min(2) > 120)[..., None], b, sh.a).astype(np.uint8)
FIT = dict(edit=clean, chin=False, clamp=False, skin=None, tips=0, splay=26, notch=0, marks='front', eyes=(94, 134, 46, 34), hold=('neck', 'face', 'nape', 'cork', 'beam'), far={1: [(640, 612), (700, 640), (760, 652), (830, 660), (890, 668), (915, 664), (940, 645), (958, 614), (980, 600), (1012, 594)], 3: [(640, 1434), (700, 1412), (760, 1402), (830, 1392), (890, 1386), (915, 1390), (940, 1405), (958, 1435), (980, 1456), (1012, 1462)]},
           flat=('gearchain', 'gearbelt', 'gearstripe', 'gearbuckle', 'gearplug', 'cork', 'beam'), still=('gearchain', 'gearbelt', 'gearstripe', 'gearbuckle', 'gearplug', 'collar'), layers=((('bodyhip', 'legL', 'legR'), ('bodycoat',)), (('bodytee',), ('bodycoat',))),
           rej=dict(bodytee=lambda a, y, v: ICE(a) & (y < 215) | BRN(a) & (a.max(2) > 70), bodyhip=lambda a, y, v: BRN(a) & (a.max(2) > 60) | ICE(a), bodycoat=lambda a, y, v: ICE(a) | (a.max(2) > 105), collar=lambda a, y, v: ICE(a) | (a.max(2) > 105), armLcoat=lambda a, y, v: ICE(a), armRcoat=lambda a, y, v: ICE(a), hand=lambda a, y, v: ~ICE(a), legLboot=lambda a, y, v: PANTS(a, y), legRboot=lambda a, y, v: PANTS(a, y), leg=lambda a, y, v: WHITE(a) & (y > 850) | ICE(a) & (y < 640), shoe=lambda a, y, v: PANTS(a, y), nape=lambda a, y, v: ~ICE(a), face=lambda a, y, v: (y > 150) & (a.max(2) < 60) & (v != 0) | BRN(a) & (y > 88) & (v != 0)))

def build(m, sh):
    m.skin = ((112, 122, 142), (150, 160, 180), (168, 178, 198)); ink = ((20, 19, 23), (32, 31, 36)); m.dark = ink[0]; gold = ((120, 84, 32), (178, 134, 58), (206, 164, 84)); clay = ((92, 58, 42), (132, 86, 64), (150, 102, 78))
    m.joints = {'hips': (0, 500, -10), 'spine': (0, 430, -10), 'chest': (0, 330, -14), 'neck': (0, 190, 0), 'head': (0, 160, 8), 'upperArmR': (-124, 236, -60), 'lowerArmR': (-184, 384, -50), 'handR': (-164, 528, -14), 'upperLegR': (-60, 540, -4), 'lowerLegR': (-88, 735, -28), 'footR': (-106, 925, -44)}
    neck_(m, [(150, 34, 606, 664), (175, 36, 604, 668), (205, 44, 600, 676)], 'nape')
    trunk(m, [(186, 52, 606, 690), (206, 72, 598, 706), (240, 84, 586, 720), (290, 88, 574, 726), (340, 90, 562, 728), (390, 92, 550, 726), (430, 80, 542, 716), (460, 78, 544, 712)], 'tee', k=10, n=22, e=2.1)
    T = [(168, 76, 614, 726), (184, 100, 606, 744), (204, 118, 598, 756), (240, 130, 590, 764), (290, 134, 584, 769), (340, 135, 580, 770), (400, 137, 578, 770), (450, 136, 578, 764), (476, 131, 580, 754), (492, 126, 584, 744)]
    coat(m, T, 490, [(168, 46), (200, 46), (260, 43), (380, 44), (490, 50)], 'coat', ink, n=54, k=22)
    side_ = [(-52, 190, 58, -50, 166, 54), (-96, 180, 50, -60, 140, 38), (-130, 165, 30, -68, 122, 12), (-125, 162, -8, -67, 112, -10), (-108, 160, -52, -60, 106, -32), (-72, 160, -88, -42, 101, -48)]; Q = side_ + [(0, 162, -100, 0, 99, -54)] + [(-a, b, c, -d, e, f) for a, b, c, d, e, f in reversed(side_)]
    with tag(m, 'collar'): cloth(m, [[tuple(np.array((d, e, f)) * (1 - t) + np.array((a, b, c)) * t + np.array((np.sign(a) * 9 * abs(a) / 130, -7, 5 * np.sign(c))) * math.sin(math.pi * t)) for t in (0, .33, .66, 1)] for a, b, c, d, e, f in Q], W_CHEST, P('all'), solid(*ink), lambda p: (p[0], -40, p[2]), 9)
    A = arm_rows(sh, [188, 204, 226, 250, 276, 302, 328, 356, 384, 412, 440, 468, 492, 510], [(188, 84), (226, 118), (272, 128), (324, 136), (376, 138), (440, 139), (492, 138), (510, 140)], [(188, 676, 742), (226, 668, 768), (276, 666, 773), (328, 660, 776), (384, 648, 773), (440, 640, 762), (480, 639, 748), (510, 648, 732)])
    sleeves(m, A, 'coat', ink, k=20, n=15, drop=0)
    sleeves(m, [(504, 47, 114, 650, 728), (510, 48, 113, 650, 726), (529, 52, 110, 656, 716)], 'cuff', ink, k=3, cap0=False)
    pair(m, 526, 86, 638, 702, k=1.2)
    # corrente e cinto
    with tag(m, 'gearchain'):
        z = lambda y: B.ZL - lerp(y, [165, 200, 228], [606, 600, 588]) + 5; L = [(46 * math.sin(t), 168 + 56 * math.cos(t) ** 1.4, 0) for t in np.linspace(-1.5, 1.5, 15)]; L = [(x, y, z(y) - 14 * abs(x / 46) ** 3) for x, y, _ in L]
        for a, b in zip(L, L[1:]): a, b = np.array(a), np.array(b); d = b - a; rope(m, [a - d * .1, a + d * .3, a + d * .7, b + d * .1], [2.6, 4.6, 4.6, 2.6], solid(*gold), W_CHEST, n=6)
    with tag(m, 'gearbelt'): body(m, [(454, 68, 540, 712), (458, 70, 538, 714), (482, 71, 539, 715), (486, 69, 542, 712)], W_HIPS, solid((22, 32, 28), (32, 46, 40)), e=2.0, k=4, n=24, cap0=False, cap1=False)
    with tag(m, 'gearstripe'): body(m, [(464, 71.6, 536.4, 716), (476, 72.2, 536.6, 717)], W_HIPS, solid((104, 22, 28), (138, 32, 38)), e=2.0, k=2, n=24, cap0=False, cap1=False)
    with tag(m, 'gearbuckle'):
        g = solid(*gold); zb = B.ZL - 534
        for a, b in (((-19, 457), (19, 457)), ((19, 457), (19, 483)), ((19, 483), (-19, 483)), ((-19, 483), (-19, 457)), ((-4, 470), (17, 470))): rope(m, [(*a, zb), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, zb + 1), (*b, zb)], 3, g, W_HIPS, n=6)
    # calça e tênis
    trunk(m, [(474, 98, 546, 722), (500, 114, 556, 722), (540, 118, 566, 720), (590, 70, 590, 690)], 'hip', k=6)
    trousers(m, leg_rows(sh, [490, 520, 550, 580, 610, 640, 670, 700, 725, 750, 780, 810, 840, 865, 885, 900], z=[(490, 558, 722), (540, 566, 718), (600, 580, 722), (640, 600, 725), (700, 640, 726), (760, 652, 744), (830, 660, 756), (870, 664, 752), (900, 668, 748)], over=[(490, 116, 0), (540, 119, 0), (585, 121, 0)], crotch=590), inside=ink, k=20, n=14)
    trousers(m, [(878, 112, 182, 668, 742), (900, 109, 183, 664, 745), (925, 104, 181, 656, 746), (945, 98, 179, 645, 747), (960, 92, 178, 636, 747)], 'boot', ((120, 118, 120), (170, 166, 168)), k=7, n=14, cap0=True)
    footwear(m, sh, 932, 988, 1008, z=(596, 749), ankle=(102, 181, 652, 747))
    # cabeça de vulcão: a do personagem original na altura desta folha
    dy, dz, dx = -4, -11, -4; m.move = (dx, dy, dz); Z0 = 640.
    H = [(25, 34, 560, 624), (32, 35, 558, 625), (40, 35, 557, 626), (52, 38, 556, 629), (64, 46, 551, 637), (80, 54, 546, 647), (94, 57, 543, 652), (106, 57, 543, 654), (120, 55, 544, 653), (134, 52, 547, 650), (148, 48, 551, 645), (162, 42, 554, 638), (176, 32, 562, 630), (187, 20, 570, 620), (195, 6, 580, 612)]
    head(m, [(y, w0, Z0 - a, Z0 - b, 4 if 96 < y < 180 else 1) for y, w0, a, b in H], m.skin[-1], m.skin[0], ymax={0: 190, 1: 180, 3: 180, 2: 98}, bias=2.0, neck=None, xmax=lambda y: lerp(y, [25, 47, 64, 80, 100, 130, 150, 170, 187, 195], [32, 32, 41, 50, 50, 46, 40, 29, 16, 5]))
    cr = lambda y, r: oval(y, -r, r, 48 - r * .95, 48 + r * .95, 12, 2.2)
    with tag(m, 'cork'): m.loft([cr(24, 33), cr(22, 30), cr(24, 24)], W_HEAD, solid(*clay), cap0=False, cap1=False); m.loft([cr(24, 24), cr(38, 17)], W_HEAD, solid((52, 26, 20), (74, 38, 28)), cap0=False, cap1=False, inward=True); m.loft([cr(37, 18), cr(38, 17)], W_HEAD, solid((214, 84, 32), (255, 150, 60)))
    with tag(m, 'cork'): m.loft([oval(y, -h, h, Z0 - b, Z0 - a, 14, 2.3) for y, h, a, b in ((25, 34.6, 559, 625), (40, 35.8, 556, 627), (52, 39, 555, 630), (64, 47, 550, 638), (72, 51, 548, 642))], W_HEAD, solid((38, 26, 24), (54, 37, 34)), cap0=False, cap1=False)
    with tag(m, 'beam'):
        for i in range(9): a = 2 * math.pi * (i + .5) / 9; s, c = math.sin(a), math.cos(a); spike(m, (s * 33, 26, 48 + c * 32), (s * 44, 66, 47 + c * 41), 7, 5, (s, -.3, c), solid(*clay), mid=.5, mid_w=.95)
    m.move = (0, 0, 0)
    for k in (1, -1):
        with tag(m, 'gearplug'): rope(m, [(k * 46 + dx, 103, 6), (k * 58 + dx, 103, 6), (k * 66 + dx, 103, 6)], [17, 20, 18], solid((148, 146, 150), (196, 194, 198), (214, 212, 216)), W_HEAD, n=10)
        with tag(m, 'cork'): rope(m, [(k * 62 + dx, 103, 6), (k * 70 + dx, 103, 6), (k * 76 + dx, 103, 6)], [13, 14.5, 12], solid((62, 38, 30), (92, 58, 46), (106, 70, 56)), W_HEAD, n=10)
