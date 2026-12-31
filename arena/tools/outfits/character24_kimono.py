"""Quimono azul-marinho com ondas do lado esquerdo, faixa larga, peito à mostra, sandálias de madeira e cigarro; cabelo solto."""
from .heads import *
AXES = dict(CX=238., CB=1022., ZL=657., ZR=1388.5, GROUND=1008, SCALE=.00195, FACE=(134, 4, 208))
SK = lambda a: (a[..., 0] > 125) & (a[..., 0] - a[..., 2] > 20) & (a[..., 1] > .62 * a[..., 0])
FIT = dict(tips=0, notch=0, chin=False, clamp=False, marks='front', eyes=(80, 104, 34, 30), skin=SK, tone=HAIR24, level=False, flat=('gearcig', 'gearfoot', 'legLslab', 'legRslab', 'legLstrap', 'legRstrap'), still=('gearcig', 'legLslab', 'legRslab', 'legLstrap', 'legRstrap', 'gearfoot'),
           layers=((('bodyrobe', 'bodyskirt'), ('gearobi',)), (('nape',), ('bodyrobe',))), grow=1, edit=lambda sh: nocig(sh),
           rej=dict(armLin=lambda a, y, v: ~SK(a), armRin=lambda a, y, v: ~SK(a), hair=lambda a, y, v: ndimage.binary_dilation((a[..., 0] > a[..., 2] + 4) & (a.max(2) > 50), iterations=2), bodyrobe=lambda a, y, v: SK(a) | (a[..., 2] < a[..., 0] + 8), bodyskirt=lambda a, y, v: SK(a) | (a[..., 2] < a[..., 0] + 8), gearobi=lambda a, y, v: SK(a), arm=lambda a, y, v: SK(a) | (a[..., 2] < a[..., 0] + 8), nape=lambda a, y, v: ~SK(a), hand=lambda a, y, v: ~SK(a), leg=lambda a, y, v: ~SK(a)),
           far=FAR(2045.5, [(921, 660), (940, 650), (955, 634), (972, 604), (986, 580), (1014, 578)]))

def nocig(sh):
    """O cigarro tem peça própria: sai do rosto pintado."""
    from PIL import Image, ImageDraw
    im = Image.fromarray(sh.a); d = ImageDraw.Draw(im); d.polygon([(206, 146), (214, 150), (228, 133), (229, 126), (222, 123)], fill=(222, 182, 160)); s = 2045.5
    for q in ((lambda x: x), (lambda x: s - x)): d.polygon([(q(x), y) for x, y in ((582, 143), (590, 145), (601, 127), (597, 122), (586, 130))], fill=(0, 0, 0)); d.polygon([(q(x), y) for x, y in ((599, 121), (607, 121), (607, 128), (600, 130))], fill=(222, 182, 160))
    sh.a = np.asarray(im).copy(); sh.mask = sh.mask & (sh.a.max(2) > 0)

def build(m, sh):
    m.skin = ((170, 130, 112), (212, 172, 150), (228, 192, 172)); navy = ((26, 28, 68), (38, 40, 92)); m.dark = navy[0]; hem_ = lambda x, z: lerp(x, [104, 140, 196], [40, 24, -22]) + lerp(z, [-112, -30, 34], [6, 8, -12])
    m.joints = {'hips': (0, 495, 0), 'spine': (0, 425, 0), 'chest': (0, 325, -4), 'neck': (0, 166, -10), 'head': (0, 134, 2), 'upperArmR': (-112, 212, -38), 'lowerArmR': (-136, 366, -34), 'handR': (-146, 498, -4), 'upperLegR': (-52, 520, 6), 'lowerLegR': (-70, 720, -4), 'footR': (-84, 930, -30)}
    neck_(m, [(112, 27, 632, 680), (138, 30, 630, 684), (160, 38, 625, 690), (185, 50, 616, 698), (222, 52, 598, 700), (268, 34, 584, 690)], 'nape')
    T = [(126, 33, 634, 692), (140, 43, 628, 697), (156, 62, 621, 706), (172, 84, 614, 716), (186, 99, 608, 722), (206, 107, 598, 728), (250, 106, 581, 728), (300, 100, 568, 722), (350, 96, 570, 712), (400, 94, 570, 704), (442, 96, 568, 700)]
    coat(m, T, lambda a: 442, [(126, 31), (150, 33), (180, 27), (210, 19), (240, 9), (262, 1.5), (300, .8), (442, .8)], 'robe', navy, w_torso, n=48, k=20)
    with tag(m, 'gearobi'): body(m, [(376, 93, 570, 704), (381, 96, 567, 707), (436, 97, 565, 707), (441, 94, 568, 704)], w_torso, P('all'), k=5, n=26, cap0=False, cap1=False)
    S = [(428, 94, 568, 700), (470, 98, 558, 701), (506, 101, 552, 699), (540, 102, 551, 698), (600, 105, 555, 701), (660, 108, 561, 709), (720, 112, 567, 722), (780, 115, 572, 729), (840, 118, 576, 732), (919, 123, 583, 736)]
    coat(m, S, lambda a: float(lerp(abs(a), [0, 90, 180], [918, 912, 922])), None, 'skirt', navy, w_skirt, n=44, k=20)
    z = [(180, 664, 714), (200, 658, 731), (250, 654, 738), (300, 650, 744), (350, 642, 750), (400, 634, 757), (440, 627, 764), (490, 618, 768)]
    A = arm_rows(sh, [186, 200, 222, 250, 280, 312, 344, 376, 408, 440, 462, 490], [(186, 88), (240, 100), (300, 102), (376, 103), (440, 104), (490, 106)], z); A = [(y, min(a, 45) if y > 455 else a, *r) for y, a, *r in A]
    sleeves(m, A, '', navy, k=17, n=17, drop=0, hemfn=hem_)
    sleeves(m, [(430, 80, 118, 640, 694), (470, 77, 115, 634, 690), (506, 75, 112, 632, 686)], 'in', k=4, cap0=False, drop=0)
    pair(m, 504, 93, 630, 688, k=1.16)
    trousers(m, [(860, 135, 173, 658, 706), (905, 136, 172, 660, 708), (930, 134, 171, 660, 709), (950, 126, 172, 652, 712)], 'skin', k=5)
    with tag(m, 'gearfoot'): shoes(m, 992, (84, 173, 588, 716), [(992, 590, .97), (982, 596, .95), (970, 614, .9), (954, 640, .86)], (928, 132, 172, 658, 710, 0), 993, sole=solid(*m.skin), upper=solid(*m.skin))
    sandal(m, (79, 178, 582, 722), 990, 1008, [[(120, 980, 604), (104, 971, 620), (88, 975, 648), (82, 988, 668)], [(120, 980, 604), (138, 963, 622), (162, 965, 650), (175, 987, 672)]], sole=((62, 44, 40), (94, 68, 60), (116, 88, 78)), strap=((26, 26, 34), (42, 42, 52)))
    head24(m, sh)
    with tag(m, 'gearcig'): rope(m, [(-9, 126, 52), (-16, 132, 61), (-23, 139, 70)], [2.4, 2.4, 2.4], solid((176, 174, 170), (226, 224, 218)), W_HEAD, n=7); rope(m, [(-23, 139, 70), (-25, 141, 72.5)], [2.5, 1.9], solid((190, 72, 34), (240, 130, 60)), W_HEAD, n=7)
