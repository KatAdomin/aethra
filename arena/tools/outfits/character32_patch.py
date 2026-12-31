"""Boneco de pano: pele de feltro com costuras, olhos de botão, jaqueta e calça de retalhos com zíper."""
from .heads import *
AXES = dict(CX=244., CB=1016.5, ZL=638.5, ZR=1399., GROUND=1013, SCALE=.00196, FACE=(142, 4, 206))
PALE = lambda a: (a.max(2) > 96) & (a[..., 1] > a[..., 2] + 6)
FIT = dict(lift=.62, tips=0, chin=False, clamp=False, skin=None, noeye=False, splay=26, notch=0, fist=True, eyes=(76, 116, 36, 28), tone=((50, 40, 38), (70, 57, 53)), ears=lambda s, a, v: ~PALE(a), flat=('gearbutton',), still=('gearbutton', 'gearside'), layers=((('bodyhip', 'legL', 'legR'), ('bodycoat',)), (('bodycoat',), ('collar',))),
           rej=dict(hand=lambda a, y, v: ~ndimage.binary_opening(PALE(a), np.ones((4, 4))), nape=lambda a, y, v: ~PALE(a), hair=lambda a, y, v: PALE(a) | (a[..., 0] < a[..., 2] + 3), gearside=lambda a, y, v: PALE(a) | (a[..., 0] > a[..., 2] + 10), leg=lambda a, y, v: ndimage.binary_dilation(ndimage.binary_opening(PALE(a), np.ones((7, 7))), iterations=4), arm=lambda a, y, v: ndimage.binary_dilation(ndimage.binary_opening(PALE(a), np.ones((7, 7))), iterations=4), bodycoat=lambda a, y, v: ndimage.binary_dilation(ndimage.binary_opening(PALE(a), np.ones((9, 9))), iterations=4)),
           far=FAR(2037.5, [(880, 630), (925, 628)] + TOE['32_patch'] + [(1022, 592)]))

def build(m, sh):
    m.skin = ((92, 92, 78), (122, 122, 104), (138, 138, 118)); cloth_ = ((30, 34, 40), (44, 50, 56)); m.dark = cloth_[0]
    m.joints = {'hips': (0, 495, 0), 'spine': (0, 425, 0), 'chest': (0, 325, -4), 'neck': (0, 160, -10), 'head': (0, 134, -4), 'upperArmR': (-114, 212, -40), 'lowerArmR': (-142, 366, -36), 'handR': (-148, 506, 2), 'upperLegR': (-52, 512, 6), 'lowerLegR': (-72, 725, -16), 'footR': (-96, 935, -40)}
    neck_(m, [(112, 28, 618, 670), (138, 31, 616, 674), (160, 33, 614, 678)], 'nape')
    with tag(m, 'collar'): R = body(m, [(148, 42, 604, 678), (164, 44, 601, 688), (178, 48, 602, 694), (190, 56, 602, 698)], W_NECK, P('fb'), k=5, n=20, tilt=12, cap0=False, cap1=False); lining(m, R[0], W_NECK, cloth_, depth=22, k=.9, down=False)
    T = [(170, 54, 607, 696), (182, 84, 602, 703), (196, 102, 598, 709), (214, 106, 590, 714), (250, 102, 574, 714), (290, 96, 564, 709), (324, 91, 566, 705), (350, 86, 566, 704), (376, 86, 567, 702), (402, 87, 565, 700), (430, 93, 562, 700), (470, 98, 560, 702), (512, 101, 556, 705)]
    R = trunk(m, T, 'coat', k=20, n=26, cap1=False)
    with tag(m, 'bodyhem'): lining(m, R[-1], w_torso, cloth_, depth=50, k=.94)
    z = [(186, 654, 700), (205, 646, 711), (250, 643, 717), (300, 645, 714), (350, 640, 711), (402, 633, 706), (430, 626, 703), (480, 620, 703), (512, 617, 701)]
    sleeves(m, arm_rows(sh, [188, 202, 222, 250, 280, 312, 344, 376, 408, 440, 472, 510], [(188, 86), (240, 100), (300, 100), (324, 102), (350, 108), (376, 112), (402, 116), (428, 119), (454, 124), (480, 126), (512, 128)], z), '', cloth_, k=16, n=14, drop=0)
    pair(m, 508, 95, 606, 662, k=1.14)
    trunk(m, [(486, 95, 560, 702), (515, 99, 562, 698), (550, 58, 577, 685)], 'hip', k=4)
    trousers(m, leg_rows(sh, [490, 520, 550, 580, 615, 650, 685, 720, 755, 790, 825, 855, 880, 905, 932], z=[(490, 560, 700), (532, 567, 694), (558, 571, 693), (610, 579, 694), (662, 587, 697), (714, 597, 704), (766, 611, 714), (818, 622, 723), (870, 630, 726), (905, 628, 731), (932, 624, 731)], over=[(490, 97, 0), (520, 101, 0), (540, 102, 0)], crotch=535), inside=cloth_, k=18, n=14)
    footwear(m, sh, 930, 984, 1013, z=(595, 733), ankle=(104, 173, 626, 731), toe=TOE['32_patch'], k=(.98, .95, .89, .82))
    head32(m, sh)
