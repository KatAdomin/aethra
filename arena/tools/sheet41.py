#!/usr/bin/env python3
"""Prepara a folha do personagem 41 para build_cast.py: tools/reference/original/character41.png → tools/reference/character41.png.

A folha original tem fundo claro, asas e auréola. As asas e a auréola são peças modeladas (tools/cast/character41.py), então saem da pintura:
aqui o fundo vira preto, as quatro vistas vão para o lugar de sempre e o que as asas cobriam nas costas é pintado com a frente da capa."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage
R = Path(__file__).resolve().parent / 'reference'; K = 987 / 955
a = np.asarray(Image.open(R / 'original' / 'character41.png').convert('RGB')).astype(int); H, W = a.shape[:2]
bg = np.median(a[:40].reshape(-1, 3), 0); near = np.abs(a - bg).max(2) < 14; l, _ = ndimage.label(near); edge = set(np.unique(np.r_[l[0], l[-1], l[:, 0], l[:, -1]])) - {0} | {int(l[700, 243]), int(l[700, 948])}   # e os vãos entre as pernas
fig = ~np.isin(l, list(edge)); fig[:84] = False                       # auréola e o brilho dela
warm = a[..., 0] - a[..., 2] > 9; yy, xx = np.mgrid[:H, :W]
def cut(x0, x1, y0, y1):
    """Tira as asas (cinza, sem cor) de um trecho, com o contorno delas."""
    b = np.zeros_like(fig); b[y0:y1, x0:x1] = True; keep = ndimage.binary_opening(warm & fig & b, iterations=2); s, n = ndimage.label(keep); size = ndimage.sum(keep, s, range(n + 1)); keep = (size > 900)[s] & (s > 0)
    fig[b & ~ndimage.binary_dilation(keep, iterations=2)] = False
f = a.copy()
cut(0, 172, 84, 372); cut(306, 470, 84, 372); cut(0, 187, 234, 262); cut(293, 470, 234, 262); cut(623, 715, 84, 385); cut(1190, 1276, 84, 385)
CF, CB = 239.5, 948.
m = (yy > 222) & (yy < 414) & (np.abs(xx - CB) < 139); w = m & (~warm | (yy > 282)); w = ndimage.binary_dilation(w, iterations=5) & m & (xx > 700)
src = np.clip(np.round(CF + (CB - xx)).astype(int), 0, W - 1); ok = fig[yy, src] & w; f[w] = 0; f[ok] = a[yy, src][ok]; fig[(yy < 414) & (yy > 84) & (xx > 716) & (xx < 1185) & (np.abs(xx - CB) > 76)] = False; fig[w] = ok[w]
f[~ndimage.binary_erosion(fig, iterations=1)] = 0
out = Image.new('RGB', (1536, 1024))
for cx, x0, x1, to in ((CF, 60, 420, 250), (570., 460, 670, 632), (CB, 770, 1125, 990), (1330., 1236, 1435, 1375)):
    c = Image.fromarray(f[84:1052, x0:x1].astype('uint8')); w, h = round((x1 - x0) * K), round(968 * K); out.paste(c.resize((w, h), Image.LANCZOS), (round(to - (cx - x0) * K), round(14 - 6 * K)))
out.save(R / 'character41.png')
