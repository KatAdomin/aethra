"""Roça: chapéu de palha desfiado com os coques para fora, camisa clara de mangas dobradas, jardineira azul, corda na cintura e botas."""
from .heads import *
AXES = dict(CX=239.5, CB=1006., ZL=628., ZR=1397., GROUND=1012, SCALE=.00186, FACE=(110, 14, 260))
SK = lambda a: (a[..., 0] > 150) & (a[..., 0] - a[..., 2] > 24) & (a[..., 1] < .92 * a[..., 0])
BLUE = lambda a: (a[..., 2] > a[..., 0] + 10)
STRAW = lambda a: (a[..., 0] > a[..., 2] + 34)
FIT = dict(tips=0, clamp=False, notch=0, marks='front', eyes=(106, 136, 38, 26), skin=SK, tone=BLUE31, splay=26, fist=False, flat=('gearstrap', 'gearrope', 'gearbuck', 'gearhatin'), still=('hair', 'gearrope', 'gearbuck', 'gearhat', 'gearhatin', 'gearstrap', 'bodyhip', 'legL', 'legR', 'hairtop', 'hairbun'), layers=((('bodyhip',), ('gearbelt',)), (('bodyshirt',), ('gearbib',))),
           rej=dict(armLskin=lambda a, y, v: ~SK(a), armRskin=lambda a, y, v: ~SK(a), legLshin=lambda a, y, v: ~SK(a), legRshin=lambda a, y, v: ~SK(a), hair=lambda a, y, v: ~BLUE(a), gearhat=lambda a, y, v: ~STRAW(a) | (a.max(2) < 150) | SK(a) & (a[..., 0] - a[..., 2] < 56), arm=lambda a, y, v: BLUE(a) | SK(a) & (y > 440), hand=lambda a, y, v: ~SK(a), nape=lambda a, y, v: ~SK(a), bodyshirt=lambda a, y, v: BLUE(a) | (a.max(2) < 110), gearbib=lambda a, y, v: ~BLUE(a), leg=lambda a, y, v: ~BLUE(a) & (a.max(2) > 80), bodyhip=lambda a, y, v: ~BLUE(a) & (a.max(2) > 80), gearbelt=lambda a, y, v: ~STRAW(a), shoe=lambda a, y, v: BLUE(a) | SK(a), collar=lambda a, y, v: BLUE(a) | SK(a), face=lambda a, y, v: BLUE(a) & (y < 100) | STRAW(a) & (a.max(2) < 165) & (y < 96)),
           far=FAR(2025., [(600, 568), (650, 582), (700, 597), (760, 611), (810, 622), (850, 626), (880, 634), (886, 654)] + TOE['31_farm'] + [(1020, 584)]))

def build(m, sh):
    m.skin = ((206, 164, 146), (240, 210, 196), (250, 226, 214)); cream = ((168, 154, 138), (212, 200, 184)); den = ((52, 60, 88), (78, 88, 122)); m.dark = den[0]; straw = ((168, 134, 88), (212, 178, 124), (230, 202, 152)); tan = solid((132, 108, 76), (184, 158, 118), (208, 186, 148)); gold = solid((116, 96, 66), (172, 148, 108))
    m.joints = {'hips': (0, 480, 0), 'spine': (0, 410, 0), 'chest': (0, 320, -4), 'neck': (0, 196, -8), 'head': (0, 166, 0), 'upperArmR': (-104, 236, -34), 'lowerArmR': (-126, 400, -38), 'handR': (-140, 550, 2), 'upperLegR': (-56, 520, 0), 'lowerLegR': (-86, 720, -34), 'footR': (-104, 920, -46)}
    neck_(m, [(158, 25, 616, 664), (182, 26, 612, 670), (204, 31, 604, 674), (230, 34, 592, 674), (258, 20, 584, 664)], 'nape')
    trunk(m, [(196, 42, 608, 676), (208, 66, 602, 682), (222, 90, 592, 688), (250, 94, 582, 692), (290, 90, 572, 694), (324, 85, 567, 694), (360, 79, 563, 690), (400, 78, 561, 684), (432, 78, 562, 678)], 'shirt', k=18, n=26)
    with tag(m, 'gearbib'):
        zf = lambda y: lerp(y, [280, 320, 360, 400, 428], [67, 73, 76, 77, 74]); dz = lambda y: lerp(y, [280, 350, 400, 428], [38, 46, 66, 84]); hw = lambda y: lerp(y, [280, 340, 380, 428], [65, 68, 76, 83])
        for s, o, k in ((1, 0, 1), (-1, -14, .94)): cloth(m, [[(u * hw(y) * k, y, s * (zf(y) - dz(y) * abs(u) ** 2.6) + o) for y in (281, 310, 345, 380, 405, 428)] for u in np.linspace(-1, 1, 13)], w_torso, P('all'), solid(*den), lambda p, s=s: (p[0] * .02, 0, s), 5)
    with tag(m, 'gearstrap'):
        for k in (1, -1): cloth(m, [[(k * x + u * 8.5, y, z) for x, y, z in ((55, 292, 67), (55, 276, 63), (56, 258, 56), (57, 240, 48), (58, 222, 36), (58, 208, 18), (57, 202, -6), (56, 204, -28), (55, 214, -48), (54, 234, -61), (54, 262, -68), (54, 284, -70))] for u in (-1, 0, 1)], W_CHEST, solid((58, 68, 98), (84, 95, 130)), solid(*den), lambda p: (0, p[1] - 300, p[2] + 8), 4)
    with tag(m, 'gearbuck'):
        for k in (1, -1): buckle(m, (k * 55, 262, 63), 15, 12, 2, gold, W_CHEST, (k * .45, 0, 1), pin=False); cap(m, (k * 55, 289, 66), (6, 6, 4), gold, rows=3, n=9, low=1.3)
    with tag(m, 'collar'):
        C = [([(0, 182, -46), (0, 190, -52), (0, 213, -52)]), ([(24, 184, -42), (32, 193, -46), (46, 216, -46)]), ([(33, 188, -18), (46, 200, -20), (62, 222, -18)]), ([(33, 198, 6), (47, 210, 12), (62, 232, 18)]), ([(28, 212, 22), (40, 222, 30), (50, 242, 38)]), ([(10, 240, 40), (22, 240, 42), (30, 250, 45)])]
        for k in (1, -1): cloth(m, [[(k * x, y, z) for x, y, z in c] for c in C], W_CHEST, P('all'), solid(*cream), lambda p: (p[0], -26, p[2] * .6), 5)
    z = [(206, 634, 684), (222, 630, 692), (260, 626, 697), (300, 625, 700), (350, 627, 704), (376, 625, 706), (402, 622, 703), (446, 622, 688)]
    A = arm_rows(sh, [212, 224, 244, 270, 300, 330, 360, 390, 416, 434, 448], [(212, 84), (250, 96), (300, 92), (350, 84), (376, 86), (402, 88), (428, 91), (448, 106)], z)
    sleeves(m, A, '', cream, k=16, n=14, drop=0)
    sleeves(m, [(432, 88, 136, 631, 684), (460, 88, 131, 632, 676), (500, 87, 118, 624, 667), (530, 86, 113, 612, 657), (552, 84, 112, 604, 653)], 'skin', k=6, cap0=False, drop=0)
    pair(m, 548, 98, 602, 652, k=1.1)
    trunk(m, [(424, 81, 559, 681), (450, 87, 557, 681), (480, 92, 555, 681), (510, 98, 553, 682), (550, 106, 553, 682), (590, 56, 568, 676)], 'hip', k=8, n=24)
    with tag(m, 'gearbelt'): body(m, [(419, 82, 557, 682), (424, 86, 553, 686), (437, 86, 553, 686), (442, 83, 557, 682)], W_HIPS, P('all'), k=4, n=26, cap0=False, cap1=False)
    with tag(m, 'gearrope'):
        cap(m, (40, 430, 76), (15, 14, 10), tan, rows=4, n=9, low=1.3); rope(m, [(26, 424, 78), (40, 438, 86), (54, 426, 74)], [5, 6, 5], tan, W_HIPS, n=7)
        for x0, x1, y in ((34, 27, 536), (46, 55, 561)): rope(m, [(x0, 434, 82), ((x0 * 2 + x1) / 3, 468, 86), ((x0 + 2 * x1) / 3, 502, 87), (x1, y - 8, 85), (x1, y, 85)], [4.2, 4.4, 4.4, 4.6, 6], tan, W_HIPS, n=7)
    trousers(m, leg_rows(sh, [500, 540, 580, 615, 650, 685, 715, 745, 775, 800, 822, 846], z=[(500, 553, 682), (580, 562, 686), (615, 572, 691), (662, 586, 698), (714, 601, 708), (740, 608, 720), (792, 619, 725), (822, 624, 729), (846, 628, 722)], over=[(500, 97, 0), (540, 104, 0), (575, 108, 0), (580, 108.5, 4), (615, 114, 14)], crotch=575), inside=den, k=18, n=15)
    trousers(m, [(842, 97, 189, 632, 720), (847, 93, 193, 627, 724), (870, 97, 190, 627, 723), (876, 101, 187, 631, 720)], 'fold', ((98, 108, 138), (128, 138, 166)), k=4, cap0=True)
    trousers(m, [(860, 121, 171, 656, 702), (884, 119, 168, 655, 701), (912, 117, 164, 655, 702)], 'shin', k=3)
    footwear(m, sh, 902, 988, 1012, z=(585, 720), ankle=(113, 162, 651, 706), toe=TOE['31_farm'], k=(.98, .95, .9, .86))
    head31(m, sh, BLUE31, eye=120, chin=187, fw=38, dz=-5, ear=(106, 146), spiky=False, bun=(51, 35, 0), brow=104, zf=51)
    h4 = solid(*BLUE31)
    with tag(m, 'hairtop'): cap(m, (0, 72, -5), (45, 46, 46), P(head=True, hair=True, front_bias=1.), rows=6, n=18, low=.3)
    tufts(m, [(138, 172, 62, 9, 15, 70), (146, 186, 46, 7, 14, 110)], h4, 5, z0=-14, rx=42, rz=38)
    rnd = np.random.RandomState(4); R = rings_([(49, 47, -55, 45, 53, 70), (54, 53, -61, 58, 66, 86), (100, 98, -92, 65, 85, 108), (126, 122, -110, 71, 95, 120), (143, 138, -123, 77, 103, 130)], 40); jag = [1 + rnd.uniform(-.035, .02) for _ in R[-1]]; R[-1] = [(x * j, y, z * j) for (x, y, z), j in zip(R[-1], jag)]
    with tag(m, 'gearhat'): m.loft(R, W_HEAD, P('all', head=True), cap0=False, cap1=False)
    dn = lambda r, d, k=1.: [(x * k, y + d, z * k) for x, y, z in r]
    with tag(m, 'gearhatin'): m.loft([dn(R[-1], .5), dn(R[-1], 5), dn(R[3], 7), dn(R[2], 7), dn(R[1], 7, .97), dn(R[0], 3, .96), dn(R[0], 0)], W_HEAD, solid((112, 88, 58), (146, 116, 78), (168, 138, 96)), cap0=False, cap1=False)
