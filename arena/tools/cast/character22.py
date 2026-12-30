"""Cabelo claro reto com presilhas vermelhas; quimono claro com manto preto de um ombro só, saia pregueada e sandálias."""
from .parts import *
AXES = dict(CX=268., CB=988., ZL=638., ZR=1340., GROUND=1003, SCALE=.00180, HEAD_C=[268., 632., 986., 1346.], HEAD_TOP=6, FACE=(168, 3, 200))
V3 = lambda z0, z1: (B.ZL - z1, B.ZL - z0)

def build(m, sh):
    m.skin = tones(sh, (250, 104, 290, 138)); hair = tones(sh, (945, 40, 1025, 130), 4); white = tones(sh, (150, 280, 185, 430)); black = tones(sh, (190, 420, 260, 640)); plum = tones(sh, (170, 770, 380, 860)); red = tones(sh, (620, 58, 637, 72)); m.dark = black[0]
    m.joints = {'chest': (0, 325, -4), 'neck': (0, 165, -4), 'head': (0, 140, 2), 'upperArmR': (-74, 210, -14), 'lowerArmR': (-108, 352, -4), 'handR': (-138, 470, 12), 'upperArmL': (78, 210, -22), 'lowerArmL': (118, 352, -14), 'handL': (142, 476, -8), 'upperLegR': (-42, 500, 0), 'lowerLegR': (-34, 715, -6), 'footR': (-33, 935, -10)}
    nape(m, [(130, 20, 616, 660), (155, 23, 614, 664), (170, 26, 612, 666)])
    body(m, [(150, 28, 612, 668), (160, 40, 603, 676), (174, 58, 594, 686), (190, 74, 584, 694), (206, 82, 575, 699), (245, 86, 564, 705), (290, 83, 557, 707), (330, 80, 555, 707)], k=11, paint=P('fb', ymin={2: 150}, squeeze=lim([150, 180, 220, 330], [30, 56, 74, 70])))
    # manto preto, saia pregueada e barra clara
    def w_skirt(p):                                            # passo curto: a saia vai junto com a perna, que não atravessa o pano
        y = p[1]; leg = .97 * smooth(400, 640, y); l = smooth(-13, 13, p[0]); b = smooth(360, 410, y); q = .75 * smooth(700, 840, y); return {'spine': 1 - b, 'hips': b * (1 - leg)} | {f'{o}Leg{s}': b * leg * j * h for s, j in (('L', l), ('R', 1 - l)) for o, h in (('upper', 1 - q), ('lower', q))}
    W = lambda p: w_torso(p) if p[1] < 400 else w_skirt(p)
    R = wide(m, [(272, 188, 350, 560, 709), (320, 186, 352, 553, 710), (400, 182, 356, 550, 711), (500, 162, 374, 545, 713), (600, 146, 392, 536, 713), (680, 139, 402, 528, 714), (722, 135, 405, 526, 716)], W, zone(lambda x, y, z, n: y < 300 + (6 if x > 0 else 0) and False, solid(*black), hip(black[:2], P('all', front_bias=1.1, side_from=600, ymin={0: 310, 2: 310}, squeeze=lim([272, 400, 520, 620], [70, 74, 92, 200], .96)), 602)), n=24, k=12, topfn=lambda x, z: lerp(x, [-72, 38], [34, -8]), cap0=False, cap1=False,
             hemfn=lambda x, z: lerp(x, [-130, 0, 130], [20, 12, -24]) + lerp(z, [-78, 20, 110], [16, -14, 0])); lining(m, R[-1], w_skirt, (black[0], black[0]), depth=40, k=.95)
    R = wide(m, [(620, 164, 384, 550, 700), (740, 145, 398, 538, 708), (800, 136, 406, 531, 712), (864, 129, 412, 527, 716)], w_skirt, n=30, k=6, folds=1, depth=.06, cap1=False, cap0=False, paint=P('all', front_bias=1.1, squeeze=lambda p: p[0] * .95, ymin={k: 762 for k in range(4)}), hemfn=lambda x, z: lerp(abs(x), [50, 138], [13, -4])); lining(m, R[-1], w_skirt, plum[:2], depth=60, k=.94)
    R = wide(m, [(780, 190, 352, 560, 690), (860, 187, 357, 557, 696), (902, 186, 358, 557, 696)], w_skirt, n=20, k=4, cap0=False, cap1=False, paint=P('all', front_bias=1.1, ymin={k: 884 for k in range(4)}, squeeze=lambda p: p[0] * .94)); lining(m, R[-1], w_skirt, white[:2], depth=60, k=.94)
    tubes(m, [(740, 200, 258, 615, 680), (880, 217, 256, 632, 667), (930, 218, 256, 631, 668), (950, 214, 257, 622, 672)], w_leg, k=4, side_from=0, ymin={k: 908 for k in range(4)}, keep=.85)
    shoes(m, 990, (191, 262, 554, 681), [(990, 558, .93), (976, 564, .9), (962, 590, .86), (950, 612, .83)], (938, 214, 257, 622, 671, 0), 1003, split=988)
    # manga clara (direita) e preta (esquerda), mãos
    H = lambda x, z: lerp(x, [90, 182], [22, -6]) + lerp(z, [-40, 60], [16, -4])
    tube(m, 'R', [(178, 184, 222, *V3(-28, 10)), (196, 174, 216, *V3(-36, 16)), (250, 153, 202, *V3(-38, 21)), (300, 137, 196, *V3(-39, 28)), (350, 121, 191, *V3(-40, 36)), (400, 105, 186, *V3(-40, 47)), (456, 86, 178, *V3(-38, 62))], w_arm, k=10, n=12, e=2.5, keep=.88, inside=(white[0], white[0]), hemfn=H, ymax={0: 462, 3: 478, 2: 462})
    tube(m, 'L', [(172, 320, 356, 636, 692), (190, 319, 370, 624, 700), (230, 320, 386, 611, 706), (280, 322, 401, 597, 708), (335, 330, 420, 585, 710), (400, 338, 431, 572, 712), (456, 344, 440, 566, 712)], w_arm, k=10, n=14, e=2.4, right=True, keep=.88, inside=(black[0], black[0]), ymin={0: 200, 1: 200, 2: 215}, hemfn=lambda x, z: lerp(x, [76, 104, 172], [50, 72, 0]) * lerp(z, [-74, 20, 72], [.6, .75, 1.1]))
    s = solid(*m.skin)
    tube(m, 'R', [(400, 116, 152, *V3(-10, 34)), (478, 118, 146, *V3(0, 32))], w_arm, s, k=3); pair(m, 472, 130, *V3(-8, 38), sides='R')
    tube(m, 'L', [(400, 390, 424, 624, 668), (482, 394, 424, 628, 664)], w_arm, s, k=3, right=True); pair(m, 476, 2 * 268 - 410, 624, 668, sides='L')
    # cabeça
    face(m, sh, 95, 148, 36, -32, m.skin, fringe=88, zf=None)
    m.hair_layer = lambda r, g, b: (b > r) & (r > 150) & (abs(r - g) < 26)
    V = [(16, 14, 614, 650), (22, 32, 597, 667), (34, 45, 584, 680), (50, 52, 576, 688), (72, 55, 573, 691), (110, 56, 573, 692), (143, 56, 574, 692)]
    wig(m, sh, [(0, 84), (9, 86), (18, 84), (28, 86), (37, 88), (40, 104), (42, 139), (55, 142), (72, 141), (90, 142), (112, 141), (135, 142), (158, 141), (180, 142)], V, solid(*hair[:2]), zone(lambda x, y, z, n: y > 74 and (abs(x) > 24 or n[2] < 0), solid(*hair), P(head=True, hair=True)), dz=5, inset=60)
    m.tag = 'pin'
    for k, d in ((1, 0), (-1, 16)): flat(m, [(k * 56, 54, 8 + d), (k * 56, 58, 20 + d), (k * 56, 68, 21 + d), (k * 56, 77, 11 + d), (k * 56, 72, -1 + d), (k * 56, 62, -3 + d)], 8, W_HEAD, solid(*red), (k, 0, 0))
    m.tag = None
