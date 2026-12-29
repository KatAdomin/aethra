"""Cabelo loiro na altura do queixo, argolas; gola alta, capa curta e suéter de tricô, meia-calça escura e botas. As asas e a auréola são peças próprias, com ossos próprios.

A pintura vem de tools/reference/character41.png, que tools/sheet41.py tira da folha original."""
from PIL import Image, ImageFilter
from .parts import *
AXES = dict(CX=250., CB=990., ZL=632., ZR=1375., GROUND=1001, SCALE=.00176, HEAD_C=[250., 644., 990., 1363.], HEAD_TOP=6)
# Ossos a mais (nome, pai, lugar na folha): o ritmo das asas e da auréola está em client/src/animations/character41.js
BONES = [(f'{n}{s}', p + (s if p != 'chest' else ''), (x * k, y, z)) for s, k in (('L', 1), ('R', -1)) for n, p, x, y, z in (('wing', 'chest', 27, 214, -52), ('tip', 'wing', 100, 112, -88))] + [('halo', 'head', (0, -14, -6))]

def feather(m, a, b, wd, weight, light, dark, n, th=3.2, fat=.6):
    """Pena: lâmina de quatro trechos com nervura no meio. O lado de baixo é mais escuro. n: para onde a face olha."""
    a, b, n = (np.array(v, float) for v in (a, b, n)); d = b - a; L = np.linalg.norm(d); d /= L; n -= d * np.dot(n, d); n /= np.linalg.norm(n); s = np.cross(n, d); s *= -1 if s[1] > 0 else 1   # s aponta para cima (linha menor)
    U = [(0, .55), (.3, .92), (fat, 1), (.84, .72), (1, 0)]; up, mid, low = [], [], []
    for u, w in U: c = a + d * L * u + s * wd * .16 * math.sin(math.pi * u); mid.append(c); up.append(c + s * wd * .46 * w); low.append(c - s * wd * .54 * w)
    for k in (1, -1):
        r = [c + n * k * th * (1 - .85 * q[0]) for c, q in zip(mid, U)]
        for i in range(4):
            m.quad(up[i], up[i + 1], r[i + 1], r[i], weight, light, n * k + s * .3); m.quad(r[i], r[i + 1], low[i + 1], low[i], weight, dark, n * k - s * .3)

def wing(m, k):
    """Uma asa. Medidas da vista de costas: ponta de cada pena, raiz dela no braço da asa e largura."""
    s = 'L' if k > 0 else 'R'; W1, W2 = rigid('wing' + s), rigid('tip' + s); P3 = lambda x, y, z: (x * k, y, z); both_ = lambda t: lambda p: {'wing' + s: 1 - t, 'tip' + s: t}
    white, pale, mid, deep = ((226, 225, 233), (240, 239, 245), (250, 250, 253)), ((208, 206, 216), (222, 220, 229), (234, 233, 240)), ((176, 173, 184), (192, 189, 200), (204, 201, 212)), ((146, 142, 154), (162, 158, 170), (174, 170, 182))
    out = np.array([.38 * k, 0, 1.]); w, p, g, d = (solid(*c) for c in (white, pale, mid, deep))
    T = [((84, 132, -80), (224, 11, -132), 30, W2, w, p), ((92, 124, -84), (235, 47, -138), 33, W2, p, g), ((88, 136, -84), (230, 95, -138), 35, W2, p, g), ((80, 150, -80), (214, 143, -132), 36, both_(.65), p, g), ((70, 164, -76), (195, 185, -126), 35, both_(.3), p, g),
         ((60, 178, -72), (169, 221, -118), 34, W1, p, g), ((50, 190, -68), (139, 250, -108), 33, W1, g, d), ((40, 200, -64), (106, 275, -96), 31, W1, g, d), ((32, 208, -60), (76, 287, -84), 28, W1, g, d)]
    for i, (a, b, wd, wt, l, dk) in enumerate(T): q = np.array([0, 0, -2.2 * (i % 2)]); feather(m, np.array(P3(*a)) + q, np.array(P3(*b)) + q, wd, wt, l, dk, out)
    for i, (a, b) in enumerate((((92, 122, -80), (168, 66, -106)), ((88, 130, -78), (172, 92, -110)), ((78, 146, -74), (158, 128, -106)), ((66, 162, -70), (142, 160, -100)), ((54, 178, -66), (122, 192, -94)), ((44, 194, -62), (98, 220, -86)))):   # penas de cobertura, na frente e atrás
        for z in (3.4, -5.4): feather(m, np.array(P3(*a)) + (0, 0, z), np.array(P3(*b)) + (0, 0, z), 26, both_(1 if i < 2 else .65 if i == 2 else .3 if i == 3 else 0), w if i < 3 else p, p if i < 3 else g, out, th=2.6)
    # braço da asa: da raiz ao cotovelo e do cotovelo à ponta
    def bone(path, R, wts):
        for (a, ra, wa), (b, rb, wb) in zip(zip(path, R, wts), list(zip(path, R, wts))[1:]):
            a, b = np.array(P3(*a), float), np.array(P3(*b), float); e = b - a; e /= np.linalg.norm(e); u = np.cross(e, out); u /= np.linalg.norm(u); u *= -1 if u[1] > 0 else 1; o = out / np.linalg.norm(out)
            ring = lambda c, r: [c + u * r, c + o * r * .55, c - u * r, c - o * r * .55]; A, C = ring(a, ra), ring(b, rb); t = lambda q: {**{'wing' + s: 1 - lerp(np.linalg.norm(np.array(q) - a) / np.linalg.norm(b - a), [0, 1], [wa, wb])}, **{'tip' + s: float(lerp(np.linalg.norm(np.array(q) - a) / np.linalg.norm(b - a), [0, 1], [wa, wb]))}}
            for i in range(4): j = (i + 1) % 4; m.quad(A[i], A[j], C[j], C[i], t, w if i in (0, 3) else p, (A[i] + A[j] + C[i] + C[j]) / 4 - (a + b) / 2)
    bone([(27, 216, -50), (60, 168, -66), (100, 108, -84), (160, 62, -106), (212, 22, -126)], [15, 14, 14, 9, 2], [0, 0, .6, 1, 1])

def build(m, sh):
    m.skin = tones(sh, (232, 118, 268, 126)); hair = tones(sh, (945, 40, 1035, 110), 4); knit = tones(sh, (190, 370, 310, 440)); rib = tones(sh, (170, 482, 330, 508)); tights = tones(sh, (190, 560, 230, 640)); boot = tones(sh, (200, 850, 235, 880)); m.dark = tuple(int(v * .62) for v in knit[0]); shade = tuple(int(v * .78) for v in knit[0])
    m.joints = {'hips': (0, 480, 0), 'spine': (0, 420, 0), 'chest': (0, 330, -4), 'neck': (0, 180, -8), 'head': (0, 148, -2), 'upperArmR': (-74, 214, -8), 'lowerArmR': (-116, 372, -8), 'handR': (-134, 484, -2), 'upperLegR': (-42, 506, 4), 'lowerLegR': (-37, 668, -2), 'footR': (-32, 930, -10)}
    nape(m, [(130, 18, 616, 656), (160, 18.5, 614, 658), (186, 20, 612, 660)])
    # suéter: corpo e barra canelada
    side = lim([330, 345, 400, 450, 470, 515], [70, 72, 86, 104, 98, 90], .95)
    body(m, [(205, 52, 596, 676), (240, 66, 584, 684), (300, 70, 570, 690), (345, 76, 554, 694), (376, 84, 548, 699), (412, 95, 540, 710), (436, 105, 534, 716), (449, 110, 531, 721), (460, 106, 535, 716), (472, 97, 545, 706)], k=14, n=22, paint=hip(knit[1:], P('fb', ymin={0: 350, 2: 352}, squeeze=side), 470, .72))
    R = body(m, [(470, 95, 546, 703), (474, 96, 545, 704), (492, 95, 548, 701), (513, 92.5, 550, 697)], w_torso, hip(rib, P('fb', ymin={0: 480, 2: 480}, squeeze=side), 520, .72), k=4, n=22, cap0=False, cap1=False); lining(m, R[-1], w_torso, (m.dark, shade), depth=26, k=.95)
    # capa curta, com a barra mais baixa na frente e nas costas
    w = lambda p: (lambda t: {'chest': 1 - t, ('upperArmR' if p[0] < 0 else 'upperArmL'): t})(smooth(58, 120, abs(p[0])) * .5 * smooth(200, 260, p[1]))
    R = wide(m, [(184, 190, 310, 588, 684), (196, 169, 331, 587, 687), (212, 157, 343, 584, 690), (232, 146, 354, 572, 693), (256, 135, 365, 560, 697), (280, 122, 378, 551, 701), (304, 110, 390, 543, 706), (316, 109, 391, 539, 709)], w, P('all', front_bias=1.05, ymin={0: 200, 1: 205, 2: 200, 3: 205}, ymax={1: 318, 3: 318}, squeeze=lim([184, 212, 256, 304, 345], [56, 88, 110, 134, 134], .97)), n=30, k=11, cap1=False, hemfn=lambda x, z: lerp(abs(x), [0, 60, 110, 141], [29, 20, 0, -13])); lining(m, R[-1], w, (m.dark, shade), k=.9, down=False, depth=10)
    # mangas bufantes, punhos e mãos
    tubes(m, [(228, 166, 192, 622, 656), (270, 146, 182, 616, 666), (300, 131, 176, 610, 674), (320, 121, 174, 604, 680), (340, 110, 171, 595, 687), (362, 99, 166, 591, 690), (388, 83, 162, 589, 690), (400, 86, 158, 592, 688), (412, 92, 152, 599, 682), (424, 86, 151, 594, 685), (436, 80, 148, 591, 687), (448, 88, 144, 597, 674), (460, 97, 137, 607, 660)], w_arm, k=17, n=12, keep=.9, inner=solid(*knit[:2]), ymin={0: 330, 1: 318, 2: 330, 3: 318})
    tubes(m, [(456, 95, 138, 607, 660), (460, 92, 140, 605, 661), (474, 93, 138, 606, 660), (488, 99, 135, 609, 657)], w_arm, k=4, n=12, keep=.86, cap1=False, inside=(m.dark, shade), ymin={k: 468 for k in range(4)}, ymax={k: 484 for k in range(4)})
    pair(m, 490, 116, 612, 656, k=.98)
    # quadril, pernas e botas
    dark = solid(*tights[:2]); body(m, [(480, 84, 560, 692), (512, 80, 566, 686), (532, 40, 590, 666)], w_torso, dark, k=3)
    tubes(m, [(500, 164, 246, 568, 684), (520, 167, 245.5, 573, 681), (544, 171, 245, 576, 678), (580, 178, 243, 585, 669), (616, 185, 241, 593, 663), (652, 191, 241, 600, 659), (676, 190, 237.5, 607, 666), (700, 185, 235.5, 612, 675), (724, 182, 238.5, 613, 682), (748, 184, 238.5, 615, 680), (784, 190, 234, 620, 676), (820, 196, 232, 622, 668), (850, 198, 231, 624, 666)], w_leg, k=16, n=12, keep=.9, side_from=545, ymin={0: 522, 2: 522, 1: 560, 3: 560}, ymax={k: 822 for k in range(4)})
    tubes(m, [(836, 178, 247, 601, 685), (842, 178, 247.5, 602, 684), (862, 185, 245.5, 607.5, 677), (880, 190, 242, 612, 673), (892, 193, 241.5, 612, 676), (904, 190, 247, 607, 679), (912, 193, 243, 611, 674), (924, 196, 242, 613, 669), (940, 196, 242, 603, 672)], w_leg, k=11, n=12, keep=.88, side_from=0, cap0=False, ymin={k: 852 for k in range(4)})
    for s, mir in (('R', lambda r: r), ('L', B.mirror)): r = mir(oval(838, 180 - B.CX, 246 - B.CX, *Zs(603, 683), 12, 2.7)); lining(m, r, w_leg(s), (tuple(int(v * .45) for v in boot[0]), tuple(int(v * .6) for v in boot[0])), k=.84, depth=22, down=False)
    shoes(m, 988, (186, 245, 545, 674), [(988, 547, .98), (976, 553, .96), (964, 573, .92), (950, 594, .87)], (936, 196, 242, 605, 672, 0), 1001, split=986)
    # gola alta
    B.collar(m, [(207, 62, -52, 46, 10), (196, 58, -52, 45, 9), (180, 56, -53, 45, 9), (164, 58, -54, 47, 8), (153, 60, -54, 48, 8)], P('all', front_bias=1.4, ymin={0: 166, 1: (-54, 154, 47, 170), 3: (-54, 154, 47, 170), 2: 154}, ymax={0: 198, 1: 184, 2: 196, 3: 184}, squeeze=lambda p: p[0] * .9), m.dark, knit[2], depth=26, thick=.86, n=22)
    # cabeça
    face(m, sh, 103, 151, 37, -34, m.skin, fringe=92)
    ears(m, 37, 90, 122, -20, -5, 8)
    gold = solid((150, 104, 28), (206, 154, 52), (240, 196, 92))
    for k in (1, -1): loop(m, (k * 45, 135, -9), 9.5, 2.6, W_HEAD, gold, (k, 0, .55), n=14)
    m.hair_layer = lambda r, g, b: (r > 150) & (r > b + 52) & (g > b + 34) & (g > 118)
    d, h4 = solid(tuple(int(v * .72) for v in hair[0]), hair[0]), solid(*hair)
    V = [(15, 12, 621, 655), (22, 25, 602, 668), (30, 36, 589, 680), (40, 45, 579, 689), (52, 51, 571, 696), (64, 55.5, 568, 702), (76, 58.5, 569, 708), (88, 63, 573, 715), (100, 68, 577, 720), (112, 72.5, 582, 717), (124, 68, 590, 707), (136, 60, 602, 694), (147, 51, 612, 684)]
    wig(m, sh, [(0, 90), (8, 94), (15, 86), (23, 92), (31, 88), (39, 97), (46, 112), (52, 134), (58, 144), (70, 143), (79, 130), (84, 104), (94, 98), (102, 126), (112, 143), (130, 147), (155, 147), (180, 147)], V, d, tuck=lambda a: lerp(abs(a), [0, 50, 90, 180], [2, 4, 4, 0]), top=14)
    fringe(m, V, [(3, 46, 5, 100, 10), (-6, 46, -9, 95, 10), (13, 46, 17, 94, 10), (-16, 46, -21, 96, 10), (24, 48, 29, 99, 10), (-26, 48, -32, 98, 10), (37, 52, 42, 108, 10), (-37, 52, -42, 108, 10), (52, 60, 57, 146, 11), (-52, 60, -57, 146, 11), (68, 66, 70, 146, 11), (-68, 66, -70, 146, 11), (112, 74, 112, 146, 12), (-112, 74, -112, 146, 12), (136, 78, 135, 149, 13), (-136, 78, -135, 149, 13), (160, 80, 160, 149, 13), (-160, 80, -160, 149, 13), (180, 80, 180, 149, 13)], P(head=True, front_bias=1.0, hair=True), out=1.03)
    for k in (1, -1): wing(m, k)
    # auréola
    ring = solid((255, 206, 84), (255, 222, 116), (255, 240, 178)); W_HALO = rigid('halo')
    rope(m, [(51 * math.cos(t), -14, -6 + 51 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 29)], 4.6, ring, W_HALO, n=6, caps=False)

def portrait(out):
    """Retrato tirado da folha original: a de pintura não tem as asas nem a auréola."""
    a = Image.open(B.REF / 'original' / 'character41.png').convert('RGB'); x, y, w = 122, 38, 236; v = np.asarray(a).astype(int); bg = np.median(v[:40].reshape(-1, 3), 0)
    from scipy import ndimage
    near = np.abs(v - bg).max(2) < 12; l, _ = ndimage.label(near); mask = l != l[2, 2]; mask[46:84, 186:296] = (v[46:84, 186:296, 0] - v[46:84, 186:296, 2]) > 40; mask = ndimage.binary_erosion(ndimage.binary_opening(mask, iterations=1), iterations=1)
    m = Image.fromarray((mask * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8)); a.putalpha(m); a.crop((x, y, x + w, y + w)).resize((320, 320), Image.LANCZOS).save(out, quality=90)
