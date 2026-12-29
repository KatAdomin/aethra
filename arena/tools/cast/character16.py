"""Cabeça em forma de vulcão com um olho só, orelhas de rolha, gola de pelo, capa manchada e calça larga."""
from .parts import *
AXES = dict(CX=255., CB=981., ZL=640., ZR=1335., GROUND=978, SCALE=.00178, HEAD_C=[252., 590., 981., 1385.], HEAD_AT=([252., 590., 981., 1369.], 8), HEAD_TOP=8, FACE=(143, 6, 226))

def build(m, sh):
    m.skin = tones(sh, (640, 450, 660, 560)); fur_ = tones(sh, (905, 105, 1050, 160)); cloth = tones(sh, (170, 520, 230, 700)); cork = tones(sh, (180, 108, 198, 134)); rock = tones(sh, (215, 70, 290, 90)); clay = tones(sh, (225, 40, 280, 58)); m.dark = cloth[0]
    m.joints = {'hips': (0, 500, 0), 'spine': (0, 430, 0), 'chest': (0, 330, 0), 'neck': (0, 195, 8), 'head': (0, 165, 20), 'upperArmR': (-88, 230, -20), 'lowerArmR': (-124, 390, -24), 'handR': (-150, 530, -2), 'upperLegR': (-56, 540, 6), 'lowerLegR': (-88, 730, 2), 'footR': (-90, 910, -4)}
    # capa e forro
    hemf = lambda x, z: lerp(abs(x), [0, 60, 120, 172], [28, 22, 0, -30]) * lerp(z, [-108, 0, 95], [.95, .85, 1.2])
    capa = [(140, 205, 306, 628, 702), (158, 158, 354, 616, 718), (180, 139, 372, 604, 730), (210, 128, 384, 592, 740), (250, 119, 395, 577, 743), (300, 109, 409, 565, 745), (385, 92, 432, 549, 748)]
    w = lambda p: {'chest': 1 - .35 * smooth(300, 400, p[1]) - (a := .5 * smooth(60, 150, abs(p[0])) * smooth(180, 260, p[1])), 'spine': .35 * smooth(300, 400, p[1]), 'upperArmL' if p[0] > 0 else 'upperArmR': a}
    wide(m, [(y + 26, xa + 5, xb - 5, a + 5, b - 5) for y, xa, xb, a, b in capa[3:]], w, solid(cloth[0], cloth[1]), n=28, k=5, hemfn=hemf, cap0=False)
    yel = tones(sh, (330, 300, 345, 340)); R = wide(m, capa, w, zone(lambda x, y, z, n: y < 205 and n[2] < .2, solid(*yel), P('all', front_bias=1.05, squeeze=lambda p: p[0] * .96, ymin={0: 150})), n=28, k=11, hemfn=hemf, cap1=False); lining(m, R[-1], w, (cloth[0], cloth[0]), depth=30, k=.96)
    # gola de pelo: anel grosso facetado, mais alto atrás
    f = solid(*fur_, (246, 244, 236)); ring = []
    for i in range(17):
        a = 2 * math.pi * i / 16; s, c = math.sin(a), math.cos(a); up = (1 - c) / 2; ring.append((s * lerp(up, [0, .5, 1], [70, 88, 72]), 200 - 74 * up ** .8, lerp(c, [-1, 0, 1], [-44, 0, 64])))
    rope(m, ring, [27 + 13 * ((1 - math.cos(2 * math.pi * i / 16)) / 2) + (3 if i % 2 else -2) for i in range(17)], f, W_CHEST, n=9, caps=False)
    for y in (192, 202, 212, 222): torus(m, (-1, y, 86 - (y - 192) * .1), 7, 5, W_CHEST, solid((38, 37, 42), (58, 57, 64)), n=8, k=5)
    # cabeça
    H = [(21, 34, 560, 624), (30, 35, 558, 625), (38, 34, 559, 624), (50, 36, 559, 626), (62, 44, 553, 634), (78, 53, 546, 645), (92, 56, 543, 650), (104, 55, 543, 652), (118, 53, 545, 652), (132, 50, 549, 650), (146, 47, 552, 645), (160, 41, 554, 638), (174, 31, 562, 630), (185, 19, 570, 620), (193, 6, 580, 612)]
    head(m, [(y, w0, B.ZL - a, B.ZL - b, 4 if 96 < y < 180 else 1) for y, w0, a, b in H], m.skin[-1], m.skin[0], ymax={0: 188, 1: 178, 3: 178, 2: 92}, bias=2.0, neck=None, xmax=lambda y: lerp(y, [21, 45, 62, 80, 100, 130, 150, 170, 185, 193], [32, 31, 40, 49, 49, 45, 39, 28, 15, 5]))
    cr = lambda y, r: oval(y, -r, r, 48 - r * .95, 48 + r * .95, 12, 2.2); lava = solid((214, 84, 32), (255, 150, 60)); m.loft([cr(20, 33), cr(18, 30), cr(20, 24)], W_HEAD, solid(*clay), cap0=False, cap1=False); m.loft([cr(20, 24), cr(34, 17)], W_HEAD, solid((52, 26, 20), (74, 38, 28)), cap0=False, cap1=False, inward=True); m.loft([cr(33, 18), cr(34, 17)], W_HEAD, lava)
    for i in range(9):                                           # vigas de barro da cratera
        a = 2 * math.pi * (i + .5) / 9; s, c = math.sin(a), math.cos(a); spike(m, (s * 33, 24, 48 + c * 32), (s * 45, 72, 47 + c * 41), 7, 5, (s, -.3, c), solid(*clay), mid=.5, mid_w=.95)
    for k in (1, -1):
        rope(m, [(k * 44, 121, 26), (k * 60, 121, 24), (k * 77, 121, 22)], [15, 18, 17], solid(*cork), W_HEAD, n=8)
    # quadril, calça, canela e bota
    body(m, [(400, 94, 566, 700), (440, 94, 562, 700), (500, 100, 556, 705), (560, 108, 548, 710), (610, 104, 548, 706), (680, 40, 600, 670)], w_torso, hip(cloth[:2], P('fb', ymin={0: 432, 2: 436}, squeeze=lim([430, 500, 560], [78, 82, 96])), 645), k=7)
    tubes(m, [(470, 158, 255, 559, 702), (540, 141, 255, 550, 709), (600, 122, 253, 541, 714), (670, 104, 250, 527, 722), (735, 90, 234, 528, 724), (775, 108, 214, 541, 721), (803, 130, 208, 570, 690), (824, 148, 203, 610, 680)], w_leg, k=12, n=14, e=2.5, paint=hip(cloth[:2], P(front_bias=.95, side_from=640, squeeze=lim([430, 500, 560, 640], [78, 82, 96, 170], .97)), 645), inside=(cloth[0], cloth[0]))
    tubes(m, [(812, 152, 187, 626, 666), (860, 154, 186, 627, 664), (888, 154, 186, 628, 663), (906, 149, 189, 625, 668)], w_leg, k=5, side_from=0, ymin={k: 832 for k in range(4)}, keep=.9)
    shoes(m, 963, (92, 190, 555, 670), [(963, 557, .97), (950, 568, .94), (936, 594, .9), (920, 618, .87)], (898, 149, 189, 624, 669, 0), 978, split=958)
    # braços
    arm(m, 'RL', [(330, 128, 170, 640, 690), (400, 119, 157, 642, 687), (450, 108, 144, 637, 675), (500, 94, 130, 630, 664), (532, 89, 120, 624, 662)], 528, 104, 616, 664, ymin={0: 425, 1: 430, 2: 440, 3: 430}, k=1.05, keep=.8)
