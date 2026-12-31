"""Juiz antigo: juba e barba brancas, toga preta de mangas enormes, peitilho branco de três babados, terno escuro e punhos claros."""
from .heads import *
AXES = dict(CX=240., CB=1023., ZL=656., ZR=1390., GROUND=1010, SCALE=.0019, FACE=(130, 4, 220))
SK = lambda a: (a[..., 0] > 140) & (a[..., 0] - a[..., 2] > 26) & (a[..., 1] > .66 * a[..., 0])
PALE = lambda a: a.min(2) > 92
FIT = dict(tips=0, notch=0, chin=False, clamp=False, marks='front', eyes=(80, 104, 32, 34), skin=SK, tone=WHITE25, dim=128, grow=2, flat=('armLcuff', 'armRcuff'), still=('gearjabot', 'bodyrobe'), 
           rej=dict(armLcuff=lambda a, y, v: ~PALE(a) | SK(a), armRcuff=lambda a, y, v: ~PALE(a) | SK(a), bodyrobe=lambda a, y, v: PALE(a) | SK(a), arm=lambda a, y, v: PALE(a) | SK(a), gearjabot=lambda a, y, v: a.min(2) < 72, gearbeard=lambda a, y, v: (a.min(2) < 118) | SK(a), hand=lambda a, y, v: ~SK(a), face=lambda a, y, v: (y > 104) & (a.min(2) > 160) | (y < 74) & (a.min(2) > 160), leg=lambda a, y, v: PALE(a) | SK(a)),
           far=FAR(2046.0, [(930, 622)] + TOE['25_judge'] + [(1022, 576)]))

def build(m, sh):
    m.skin = ((176, 140, 122), (220, 184, 164), (236, 204, 186)); ink = ((20, 19, 21), (32, 31, 33)); white = ((170, 168, 174), (212, 210, 214), (230, 229, 232)); m.dark = ink[0]
    m.joints = {'hips': (0, 495, -10), 'spine': (0, 425, -10), 'chest': (0, 325, -10), 'neck': (0, 164, -8), 'head': (0, 134, 4), 'upperArmR': (-110, 210, -40), 'lowerArmR': (-138, 366, -34), 'handR': (-146, 530, 14), 'upperLegR': (-54, 520, 0), 'lowerLegR': (-82, 730, 0), 'footR': (-92, 935, -14)}
    neck_(m, [(120, 28, 630, 684), (160, 32, 624, 690)], 'nape')
    T = [(146, 44, 624, 694), (158, 62, 618, 702), (172, 86, 612, 712), (188, 104, 604, 722), (206, 113, 594, 730), (250, 112, 584, 736), (300, 109, 577, 740), (350, 110, 571, 744), (400, 116, 564, 750), (480, 128, 552, 758), (560, 142, 540, 766), (620, 152, 531, 772), (700, 166, 530, 781), (766, 175, 525, 788), (844, 184, 518, 798), (925, 191, 512, 805)]
    coat(m, T, lambda a: float(lerp(abs(a), [0, 18, 30, 90, 180], [908, 912, 926, 912, 920])), None, 'robe', ink, lambda p: w_torso(p) if p[1] < 430 else w_skirt(p), n=56, k=30, pleat=5)
    rp = lambda i: 3.2 * (-1) ** i
    with tag(m, 'gearjabot'):
        for y0, y1, h0, h1, z0, z1 in ((294, 362, 28, 40, 106, 119), (240, 303, 34, 56, 102, 119), (188, 251, 26, 47, 96, 113)):
            cloth(m, [[(lerp(t, [0, 1], [h0, h1]) * u, lerp(t, [0, 1], [y0, y1]) + 3 * abs(u) * t + rp(i) * .5 * t, lerp(t, [0, 1], [z0, z1]) - 11 * u * u + rp(i) * t) for t in (0, .35, .7, 1)] for i, u in enumerate(np.linspace(-1, 1, 13))], W_CHEST, P('fb'), solid(*white[:2]), lambda p: (p[0] * .012, 0, 1), 4)
    ys = [188, 204, 228, 256, 290, 325, 360, 400, 440, 480, 520, 560]; O = [(188, 116), (204, 136), (250, 158), (300, 171), (350, 185), (400, 195), (450, 204), (500, 210), (560, 212)]; I = [(188, 92), (250, 100), (300, 101), (400, 106), (500, 113), (560, 118)]; Zz = [(188, 652, 722), (204, 642, 738), (250, 632, 756), (300, 624, 766), (350, 616, 771), (400, 607, 776), (450, 601, 782), (500, 597, 789), (560, 592, 797)]
    sleeves(m, [(y, B.CX - at(O, y)[0], B.CX - at(I, y)[0], *at(Zz, y)) for y in ys], '', ink, k=17, n=18, drop=0, hemfn=lambda x, z: lerp(z, [-140, -40, 62], [40, 22, -34]) + lerp(x, [118, 212], [6, -8]))
    sleeves(m, [(450, 74, 118, 622, 676), (500, 72, 117, 620, 670), (520, 71, 117, 619, 666)], 'in', ink, k=4, drop=0)
    sleeves(m, [(512, 71, 117, 618, 667), (526, 70, 117, 616, 666), (544, 73, 114, 616, 660)], 'cuff', white[:2], k=3, cap0=False, drop=0)
    pair(m, 542, 94, 610, 662, k=1.14)
    trousers(m, [(780, 118, 186, 630, 700), (860, 118, 185, 628, 702), (910, 118, 184, 626, 705), (948, 120, 183, 622, 710)], k=6)
    footwear(m, sh, 946, 990, 1010, z=(577, 712), ankle=(120, 183, 624, 709), toe=TOE['25_judge'], k=(.98, .95, .89, .82))
    head25(m, sh)
