"""Chapéu marrom de aba virada, bandana vermelha, jaqueta escura aberta sobre camisa preta, coldre na perna direita, jeans largo embaixo e botas."""
from .heads import *
AXES = dict(CX=236.5, CB=989., ZL=626., ZR=1377., GROUND=1013, SCALE=.001898, FACE=(136, 2, 204))
RED = lambda a: a[..., 0] > a[..., 1] + 62
BROWN = lambda a: (a[..., 0] > a[..., 2] + 16) & (a[..., 0] > a[..., 1] + 10)
FIT = dict(tips=0, drop=.8, eyes=(114, 144, 36, 26), marks='front', tone=((46, 32, 34), (60, 44, 46)), blob=lambda a: a.max(2) < 95, splay=30, notch=0, targets=('gearhat', 'gearholster'), flat=('gearcord', 'gearknot'), still=('gearcord', 'gearknot'),
           layers=((('bodyhip', 'legL', 'legR'), ('gearbelt',)), (('bodytee',), ('bodycoat',)), (('bodytee', 'bodycoat'), ('gearscarf',))),
           rej=dict(gearscarf=lambda a, y, v: ~RED(a) & (a.min(2) < 120) | ndimage.binary_dilation(ndimage.binary_opening(~RED(a), np.ones((8, 8))), iterations=4), bodycoat=lambda a, y, v: RED(a) | BROWN(a) | (a.max(2) < 34), bodytee=lambda a, y, v: RED(a) | (a.max(2) > 62) & (abs(a[..., 0] - a[..., 2]) > 14), gearbelt=lambda a, y, v: a[..., 2] > a[..., 0], hair=lambda a, y, v: RED(a), gearhat=lambda a, y, v: (y > 86) & (a.max(2) < 30), collar=lambda a, y, v: RED(a) | isdark(a)),
           far={1: [(520, 566), (560, 570), (640, 590), (720, 606), (800, 613), (900, 617), (944, 618), (952, 608), (964, 596), (978, 578), (1015, 566)], 3: [(520, 1449), (560, 1446), (640, 1428), (720, 1412), (800, 1409), (900, 1411), (944, 1413), (952, 1424), (964, 1440), (978, 1456), (1015, 1462)]})
def isdark(a): return a.max(2) < 30

def brim(k, y0, sag, side):
    """Volta da aba: baixa na frente e atrás, virada para cima dos lados."""
    out = []
    for t in np.linspace(0, 2 * math.pi, 29)[:-1]: s, c = math.sin(t), math.cos(t); out.append((101 * k * abs(s) ** .86 * math.copysign(1, s), y0 + sag * abs(c) ** 1.6 - side * abs(s) ** 2.2, 11 + 103 * k * abs(c) ** .9 * math.copysign(1, c)))
    return out
def build(m, sh):
    m.skin = ((180, 138, 128), (216, 180, 168), (232, 202, 190)); coat_ = ((26, 26, 32), (36, 37, 44)); hat = ((38, 24, 24), (54, 35, 34)); red = ((104, 20, 26), (150, 32, 38), (150, 34, 40)); jean = ((52, 54, 56), (74, 74, 72)); m.dark = coat_[0]
    m.joints = {'chest': (0, 335, -4), 'neck': (0, 200, -12), 'head': (0, 176, -6), 'upperArmR': (-90, 242, -14), 'lowerArmR': (-122, 372, -22), 'handR': (-142, 512, 2), 'upperLegR': (-46, 515, 4), 'lowerLegR': (-74, 712, -8), 'footR': (-98, 944, -34)}
    neck_(m, [(150, 27, 598, 650), (180, 28, 598, 654), (206, 34, 594, 662)], 'nape')
    # chapéu: aba, copa vincada, fita com conchas e cordão
    hatp, dk = P('all', front_bias=1.0), solid(*hat); W = W_HEAD; lv = [brim(k, y, sg, sd) for k, y, sg, sd in ((.50, 76, 6, 2), (.68, 82, 8, 14), (.86, 80, 10, 29), (.97, 74, 14, 34), (1.0, 68, 18, 32))]
    with tag(m, 'gearhat'):
        for a, b in zip(lv, lv[1:]):
            for i in range(28):
                j = (i + 1) % 28; m.quad(a[i], a[j], b[j], b[i], W, hatp, (0, -1, 0)); m.quad(*[(x, y + 5, z) for x, y, z in (a[i], a[j], b[j], b[i])], W, dk, (0, 1, 0))
        for i in range(28): j = (i + 1) % 28; m.quad(lv[-1][i], lv[-1][j], (lv[-1][j][0], lv[-1][j][1] + 5, lv[-1][j][2]), (lv[-1][i][0], lv[-1][i][1] + 5, lv[-1][i][2]), W, dk, (lv[-1][i][0], 0, lv[-1][i][2]))
        crown = [oval(y, -h, h, *Zs(a, b), 20, 2.3) for y, h, a, b in ((84, 50, 566, 671), (66, 49, 568, 671), (46, 45, 572, 670), (30, 42, 575, 668), (20, 37, 580, 664))]; m.loft(crown, W, hatp, cap0=False, cap1=False)
        top = [(x * .5, 25 if abs(x) > 12 else 27, (z + 0) * .55) for x, y, z in crown[-1]]; m.loft([crown[-1], top], W, hatp, cap0=False, cap1=True) if False else [m.quad(crown[-1][i], crown[-1][(i + 1) % 20], top[(i + 1) % 20], top[i], W, hatp, (0, -1, 0)) for i in range(20)]; [m.tri((0, 28, 2), top[i], top[(i + 1) % 20], W, dk, (0, -1, 0)) for i in range(20)]
    with tag(m, 'gearband'): m.loft([oval(y, -h, h, *Zs(a, b), 20, 2.3) for y, h, a, b in ((56, 49, 567, 673), (62, 51, 564, 674), (74, 52, 563, 675), (79, 51, 565, 674))], W, P('all'), cap0=False, cap1=False)
    with tag(m, 'gearcord'):
        for k in (1, -1): rope(m, [(k * 50, 92, -6), (k * 55, 116, -8), (k * 52, 142, -6), (k * 40, 164, 0), (k * 24, 184, 14)], 1.5, solid((52, 34, 32), (70, 48, 44)), W, n=5)
    # bandana: volta no pescoço, ponta na frente, nó e pontas atrás
    with tag(m, 'gearscarf'):
        scarf(m, [(172, 36, 596, 666, -2), (182, 44, 588, 672, -4), (196, 47, 582, 672, -5), (212, 44, 580, 664, -8)], P('all'), red[:2])
        G = [[(u * lerp(y, [190, 206, 230, 272], [42, 41, 28, 2]), y, lerp(y, [190, 206, 230, 272], [40, 48, 57, 63]) - (u * lerp(y, [190, 230, 272], [5.4, 4.2, 1])) ** 2) for y in np.linspace(190, 274, 8)] for u in np.linspace(-1, 1, 9)]; cloth(m, G, W_CHEST, P('fb'), solid(*red[:2]), lambda p: (p[0] * .02, 0, 1), 4)
    r3 = solid(*red)
    with tag(m, 'gearknot'):
        cap(m, (0, 180, -47), (9, 9, 8), r3, rows=4, n=8, low=1.2); flat(m, [(-4, 178, -50), (4, 178, -50), (13, 200, -56), (2, 220, -58), (-11, 202, -56)], 4, W_CHEST, r3, (0, 0, -1))
        for k in (1, -1): flat(m, [(k * 6, 174, -46), (k * 6, 184, -48), (k * 34, 188, -52), (k * 58, 180, -54), (k * 52, 170, -56), (k * 28, 170, -52)], 4, W_CHEST, r3, (0, -.2, -1))
    # camisa, jaqueta aberta, cinto e coldre
    trunk(m, [(196, 44, 592, 664), (214, 60, 582, 674), (240, 66, 576, 680), (300, 70, 568, 684), (360, 72, 558, 684), (400, 74, 552, 684), (440, 78, 548, 680), (470, 80, 548, 676)], 'tee', k=9)
    T = [(192, 48, 590, 668), (206, 62, 584, 676), (222, 84, 578, 682), (250, 90, 570, 688), (300, 91, 564, 694), (350, 91, 556, 692), (400, 92, 551, 690), (440, 97, 550, 686), (470, 100, 556, 684)]
    coat(m, T, 473, [(192, 18), (212, 40), (240, 36), (300, 32), (400, 34), (473, 37)], 'coat', coat_, n=44, k=15)
    with tag(m, 'collar'):                                    # gola de camisa deitada
        for k in (1, -1): cloth(m, [[(k * x, y, z) for x, y, z in c] for c in ([(34, 186, -40), (50, 200, -42)], [(46, 186, -14), (64, 206, -14)], [(46, 194, 14), (72, 222, 16)], [(41, 206, 38), (78, 243, 44)], [(38, 216, 44), (58, 236, 54)])], W_CHEST, P('all'), solid(*coat_), lambda p: (p[0], -30, p[2] * .6), 4)
    sleeves(m, arm_rows(sh, [220, 234, 256, 285, 315, 345, 370, 395, 420, 445, 465, 484, 492], [(220, 62), (250, 84), (320, 88), (376, 90), (428, 96), (492, 102)], [(220, 608, 670), (256, 604, 690), (320, 612, 700), (376, 616, 706), (420, 613, 704), (460, 612, 692), (492, 616, 676)]), 'coat', coat_, k=15, drop=0)
    sleeves(m, [(486, 71, 134, 612, 668), (492, 70, 134, 611, 667), (514, 73, 129, 615, 664)], 'cuff', coat_, k=3, cap0=False)
    pair(m, 512, 92, 600, 650, k=1.02)
    with tag(m, 'gearbelt'):
        R = body(m, [(462, 86, 550, 680), (466, 88, 545, 683), (491, 89, 544, 684), (495, 87, 549, 681)], W_HIPS, P('all'), k=4, n=24, cap0=False, cap1=False)
        plane(m, (6, 477, 82), [(-19, -15), (19, -15), (19, 15), (-19, 15)], 5, W_HIPS, P('fb'), (0, 0, 1))
    wh = lambda p: {'hips': .55, 'upperLegR': .45}
    with tag(m, 'gearholster'):
        R = [oval(y, a, b, c, d, 10, 2.6) for y, a, b, c, d in ((498, -107, -88, 6, 66), (520, -112, -92, 12, 62), (548, -115, -94, 14, 56), (580, -115, -96, 12, 48), (612, -114, -97, 8, 40), (631, -112, -99, 8, 34))]; m.loft(R, wh, P('all'))
        rope(m, [(-104, 502, 42), (-106, 514, 46), (-114, 528, 50)], [6, 7, 5], P('all'), wh, n=6)
    trunk(m, [(478, 84, 550, 678), (510, 86, 552, 676), (540, 88, 556, 674), (572, 58, 580, 655)], 'hip', w_torso, k=5)
    L = leg_rows(sh, [500, 530, 560, 590, 620, 655, 690, 712, 735, 760, 790, 825, 860, 895, 925, 936], over=[(500, 86, 0), (530, 89, 0), (560, 92, 0), (630, 100, 10)]); L.append((946, L[-1][1] - 2, L[-1][2] + 1, *L[-1][3:]))
    trousers(m, L, inside=jean, k=17)
    footwear(m, sh, 940, 1000, 1013)
    head11_(m, sh, 3, 0, buns=False)
    hr = solid((38, 26, 28), (54, 39, 41), (66, 48, 50))
    for k in (1, -1):                                          # pontas soltas saindo por baixo da aba
        for a, b, w in (((44, 92, 24), (55, 128, 26), 11), ((48, 90, 2), (62, 112, -2), 12), ((50, 92, -18), (64, 104, -30), 13), ((46, 96, -30), (58, 128, -44), 13), ((40, 104, -40), (48, 142, -50), 13), ((26, 110, -50), (32, 160, -52), 13), ((10, 112, -54), (13, 166, -52), 13), ((30, 84, 50), (27, 116, 62), 9), ((14, 84, 58), (12, 110, 64), 8)): spike(m, (a[0] * k, *a[1:]), (b[0] * k, *b[1:]), w, 5, (k * .6, 0, np.sign(a[2]) * .6), hr, bend=(k * 4, 0, 0), mid=.4, mid_w=1.05)
