"""Quimono lilás xadrez, faixa cinza com leque, haori roxo-escuro de mangas largas, meias brancas e sandálias."""
from .heads import *
AXES = dict(CX=254.5, CB=1021., ZL=642., ZR=1375., GROUND=1013, SCALE=.0019, FACE=(158, 2, 200))
LILAC = lambda a: (a.max(2) > 88) & (a[..., 2] > a[..., 1] + 14)
SKIN = lambda a: (a[..., 0] > 120) & (a[..., 0] - a[..., 2] > 22) & (a[..., 1] > .62 * a[..., 0])
PLUM = lambda a: (a.max(2) < 72)
FIT = dict(tips=0, notch=0, bare=True, marks='front', eyes=(75, 137, 40, 32), tone=((24, 22, 34), (36, 33, 48)), flat=('gearfan', 'gearfoot', 'legLslab', 'legRslab', 'legLstrap', 'legRstrap', 'armLin', 'armRin'), still=('gearfan', 'legLslab', 'legRslab', 'legLstrap', 'legRstrap', 'gearfoot'), level=False,
           layers=((('bodyrobe', 'bodyskirt', 'gearobi'), ('bodycoat',)), (('bodyrobe', 'bodyskirt'), ('gearobi',))), clamp=False,
           grow=2, rej=dict(bodyrobe=lambda a, y, v: PLUM(a) & ndimage.binary_opening(PLUM(a), np.ones((5, 5))) | SKIN(a) & ((y > 246) | (v != 0)) | (a[..., 0] > a[..., 2] + 25) & (y > 370), bodyskirt=lambda a, y, v: ndimage.binary_dilation(ndimage.binary_opening(~LILAC(a), np.ones((5, 5))), iterations=2), bodycoat=lambda a, y, v: LILAC(a) | SKIN(a) | (a.max(2) > 110), gearobi=lambda a, y, v: (abs(a[..., 0] - a[..., 2]) > 14), arm=lambda a, y, v: LILAC(a) | SKIN(a) | (a.max(2) > 110), nape=lambda a, y, v: ~SKIN(a)),
           far={1: [(905, 652), (930, 648), (945, 626), (962, 596), (978, 573), (1018, 568)], 3: [(905, 1374), (930, 1380), (945, 1400), (962, 1430), (978, 1456), (1018, 1462)]})

def build(m, sh):
    m.skin = SKIN12; plum = ((26, 18, 32), (40, 28, 48)); lil = ((92, 74, 104), (126, 104, 140)); m.dark = plum[0]; m.joints = dict(JOINTS12); m.joints.update(handR=(-157, 512, -2), lowerArmR=(-140, 372, -34))
    neck_(m, [(132, 27, 626, 664), (150, 32, 616, 670), (166, 35, 608, 678), (185, 42, 602, 688), (210, 44, 594, 690), (246, 34, 584, 684)], 'nape')
    with tag(m, 'bodyrobe'): bust(m, [(182, 42, 604, 690), (198, 58, 594, 698), (215, 68, 584, 704), (250, 80, 572, 710), (300, 84, 562, 710), (350, 84, 554, 706), (395, 82, 546, 700), (416, 80, 542, 696), (436, 76, 550, 692)], P('fb'), 14, 18, k=15, n=24)
    with tag(m, 'gearobi'): body(m, [(422, 74, 552, 694), (428, 77, 549, 697), (466, 79, 549, 698), (473, 77, 552, 695)], w_torso, P('all'), k=4, n=24)
    S = [(462, 78, 551, 698), (500, 92, 548, 706), (560, 108, 546, 712), (620, 117, 546, 712), (690, 114, 551, 710), (760, 116, 555, 714), (830, 119, 559, 718), (906, 121, 566, 720)]
    coat(m, S, lambda a: lerp(abs(a), [0, 180], [904, 908]), None, 'skirt', lil, w_skirt, n=40, k=20)
    T = [(168, 46, 612, 694), (180, 62, 604, 706), (194, 82, 596, 716), (212, 98, 588, 726), (240, 107, 578, 732), (290, 111, 568, 734), (350, 114, 558, 732), (420, 118, 550, 728), (500, 125, 548, 728), (580, 130, 548, 730), (680, 136, 550, 733)]
    coat(m, T, lambda a: lerp(abs(a), [0, 40, 90, 180], [648, 640, 664, 679]), [(168, 34), (190, 46), (250, 52), (300, 58), (420, 63), (560, 67), (680, 74)], 'coat', plum, lambda p: w_torso(p) if p[1] < 430 else w_skirt(p), n=54, k=24)
    rows = [200, 214, 235, 260, 290, 320, 350, 380, 410, 440, 464, 488]; A = arm_rows(sh, rows, [(200, 70), (235, 96), (272, 108), (376, 112), (440, 116), (488, 120)], [(200, 654, 716), (235, 646, 730), (272, 642, 736), (324, 640, 742), (376, 634, 750), (440, 628, 757), (488, 628, 757)]); A = [(y, min(a, lerp(y, [428, 464, 488], [36, 26, 26])) if y > 420 else a, *r) for y, a, *r in A]
    sleeves(m, A, 'coat', plum, k=17, n=16, drop=0, hemfn=lambda x, z: lerp(x, [110, 150, 230], [38, 26, -24]) + lerp(z, [-115, -20, 14], [8, 6, -6]))
    sleeves(m, [(420, 84, 130, 634, 700), (470, 72, 124, 628, 694), (494, 70, 122, 627, 690)], 'in', lil, k=4)
    for s in 'RL':
        with tag(m, 'hand' + s): tube(m, s, [(470, 82, 118, 632, 678), (500, 80, 117, 628, 676), (516, 79, 117, 624, 674)], w_arm, n=11, k=3, cap0=False)
    pair(m, 514, 98, 617, 673, k=1.12)
    with tag(m, 'gearfan'): plane(m, (58, 406, 58), [(-10, -23), (-1, -24), (10, 20), (0, 24)], 8, W_HIPS, solid((82, 34, 24), (122, 56, 38), (160, 104, 66)), (.5, 0, 1))
    trousers(m, [(840, 152, 200, 646, 692), (900, 154, 195, 652, 690), (930, 152, 194, 646, 692)], 'sock', k=4)
    F = (92, 194, 572, 704)
    with tag(m, 'gearfoot'): shoes(m, 996, (96, 191, 578, 700), [(996, 580, .97), (984, 586, .95), (972, 604, .9), (956, 628, .86)], (920, 152, 194, 648, 692, 0), 997, sole=solid((176, 172, 180), (212, 208, 216)), upper=solid((176, 172, 180), (212, 208, 216), (228, 224, 230)))
    sandal(m, F, 994, 1013, [[(134, 982, 596), (118, 974, 612), (102, 978, 640), (96, 992, 660)], [(134, 982, 596), (152, 966, 614), (176, 968, 642), (190, 990, 664)]])
    head12_(m, sh, 3, 1)
