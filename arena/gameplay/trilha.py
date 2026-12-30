#!/usr/bin/env python3
"""Música e som do vídeo de gameplay: os instrumentos do trailer, uma partitura própria e o áudio gravado do jogo. Uso: python3 trilha.py -> dist/gameplay/trilha.wav"""
import json, os, re, sys
G = os.path.dirname(os.path.abspath(__file__)); SRC = open(os.path.join(G, '../trailer/trilha.py')).read(); __file__ = os.path.join(G, '../trailer/trilha.py')
pega = lambda a, b: SRC[SRC.index(a):SRC.index(b, SRC.index(a))]
exec(SRC[:SRC.index('# ---------- composição')].replace("os.path.join(HERE, 'corte.json')", "os.path.join(G, 'corte.json')").replace('../dist/trailer', '../dist/gameplay'))
START, b = {}, 0
for e in C['corte']: START[e[0]] = b * BEAT; b += e[1]
DUR = b * BEAT; N = int((DUR + 3) * SR); at = lambda n, d=0: START[n] + d; bt = lambda n: START[n] / BEAT; CORTES = [START[e[0]] for e in C['corte']]
trem, stac, low, vio = Part(44, 96, 54), Part(48, 108, 50), Part(43, 112, 78), Part(48, 104, 44); horn, bone, tuba, tpt = Part(60, 112, 50), Part(57, 112, 78), Part(58, 112, 66), Part(56, 88, 56); cho, choh = Part(52, 116, 58), Part(52, 104, 70); koto, sham, shaku, harp = Part(107, 118, 46), Part(106, 118, 76), Part(77, 118, 60), Part(46, 100, 80)
exec(pega('THEME = [', 'c1, c2, mz = '))
dr, sub, fx, dry = Bus(), Bus(), Bus(), Bus()
exec(pega('def ens(', 'for b, g in ((2, .3)')); exec(pega('def beat(', 'beat(D0'))
def bate(b, ch, l=.9, v=114): bone.n(b, l, ch, v, 0); tuba.n(b, l, ch[0], v, 0); horn.n(b, l, [p(q) + 12 for q in ch[1:]], v - 8, 0); low.n(b, l, ch[0], v, 0)
def cama(b, l, r, ch, v=92, hi=True): low.n(b, l * .97, r, v); cho.n(b, l * .97, ch, v); choh.n(b, l * .97, [p(ch[1]) + 12, p(ch[2]) + 12], v - 10) if hi else None
for x in (cho, choh, horn, low): x.cc(0, 11, 112)
# 1. abertura no meio da luta: pulso, tambores que apertam, e o corte
for i, b in enumerate(np.arange(0, 4.6, 1 / 3)): stac.n(b, .2, ['D3', 'Eb3', 'D3', 'A3', 'Bb3', 'A3'][i % 6], 86 + i * 2); vio.n(b, .18, ['D4', 'Eb4', 'A4'][i % 3], 80 + i * 2); ens(b, .4 + i * .06, i % 3 == 0, 58)
trem.n(0, 4.7, ['D5', 'Eb5'], 84); low.n(0, 4.7, ['D2'], 104); cho.swell(0, 4.7, 50, 127); cho.n(0, 4.7, ['D3', 'Eb3', 'A3'], 96); horn.n(3.6, 1.1, ['A3', 'D4', 'Eb4'], 108)
# 2. o nome
o = bt('logo'); cho.cc(o, 11, 122); bate(o, ['D2', 'A2', 'D3', 'F3'], 2.4, 118); cama(o, 3.6, 'D2', ['D3', 'A3', 'F4'], 112); tpt.n(o, 2.2, ['A4', 'D5'], 98); horn.n(o + 2, 1.9, ['D4', 'A3'], 100)
for i, b in enumerate(np.arange(o + 2, o + 4, 1 / 3)): stac.n(b, .2, 'D3', 78 + i * 6); ens(b, .3 + i * .1, i % 3 == 0, 66)
# 3. quatro partidas, quatro tons
a = bt('gojo'); groove(a, 4, 0, False); beat(a, 4, .9); groove(a + 4, 8, 0, True, start=4); beat(a + 4, 8, 1.05)
a = bt('itadori'); groove(a, 16, 3, True, start=4); beat(a, 16, 1.05)
a = bt('kashimo'); groove(a, 4, 5, False, sh=True); beat(a, 4, .8); groove(a + 4, 10, 5, True, start=4); beat(a + 4, 10, 1.08)
# 4. o monge: metade do passo, coro e flauta
a = bt('geto')
for i, (r, ch) in enumerate((('D2', ['D3', 'A3', 'F4']), ('Bb1', ['D3', 'Bb3', 'F4']), ('Eb2', ['Eb3', 'Bb3', 'G4']))): cama(a + i * 4, 4, r, ch, 96 + i * 6); [ens(a + i * 4 + q, g, q in (0, 2.667), 48) for q, g in ((0, 1.1), (1.333, .4), (2.667, .8), (3.333, .4))]; sub.add(B(a + i * 4), boom(2.6, 100, 30), .6)
for b, d, k in ((0, 1.6, 'A5'), (1.6, .4, 'Bb5'), (2, 1.8, 'G5'), (4, 1.4, 'F5'), (5.4, .6, 'G5'), (6, 1.8, 'A5'), (8, 1, 'Bb5'), (9, 1, 'A5'), (10, 1.8, 'D6')): shaku.n(a + b, d, k, 88)
for i, b in enumerate(np.arange(0, 12, 1 / 3)): koto.n(a + b, .5, ['D4', 'A4', 'Eb5', 'D5', 'A4', 'G4'][i % 6], 66 + i * .8); (stac.n(a + b, .2, ['D3', 'A3', 'Eb3'][i % 3], 60 + i * 1.4) if b >= 4 else None)
# 5. sequência: uma pancada por corte
a = bt('m.maki')
for i, (r, ch) in enumerate((('Bb1', ['D3', 'Bb3', 'F4']), ('C2', ['E3', 'G3', 'C4']), ('D2', ['F3', 'A3', 'D4']), ('E2', ['E3', 'A3', 'C#4']))): b = a + i * 2; cama(b, 2, r, ch, 104 + i * 5); bate(b, [r, p(ch[0]) - 12, p(ch[1]) - 12], .9, 112); tpt.n(b, 1.8, p(ch[2]) + 12, 86 + i * 8)
for i, k in enumerate(('F4', 'G4', 'A4', 'C#5')): b = a + 8 + i; bate(b, ['A1', 'E2', 'A2'], .6, 116); tpt.n(b, .8, [p(k), p(k) + 12], 104); cama(b, 1, 'A1', ['A3', 'C#4', 'E4'], 112)
for i, b in enumerate(np.arange(a, a + 12, 1 / 3)): stac.n(b, .2, ['D3', 'A3', 'D4', 'F4', 'D4', 'A3'][i % 6], 88 + i); vio.n(b, .2, ['A4', 'D5', 'F5', 'A5', 'F5', 'D5'][i % 6], 82 + i); ens(b, .45 + i * .02, i % 3 == 0, 60 if i % 3 == 0 else 86)
# 6. a última luta: começa no osso e abre inteira até o trigésimo abate
a = bt('fim1'); FIM = bt('fim2') + 6.65 / BEAT
for i, b in enumerate(np.arange(a, a + 8, 1 / 3)): stac.n(b, .2, ['D3', 'D3', 'A3', 'D3', 'Bb3', 'A3'][i % 6], 84 + i * 1.4); vio.n(b, .2, ['D4', 'Eb4', 'A4'][i % 3], 70 + i * 2)
low.n(a, 3.9, 'D2', 112); low.n(a + 4, 3.9, 'Bb1', 112); cho.swell(a, a + 8, 60, 124); cho.n(a, 7.9, ['D3', 'A3', 'D4'], 96); beat(a, 8, .85); horn.n(a + 4, 3.9, ['D3', 'Bb3'], 100)
a = bt('fim2'); L = int((FIM - a) * 3) / 3; groove(a, L, 2, True); beat(a, L, 1.12)
b = bt('mvp'); trem.n(FIM + .4, b - FIM - .5, ['D5', 'A5'], 64); cho.n(FIM + 1.4, b - FIM - 1.5, ['D3', 'A3', 'D4'], 90); cho.swell(FIM + 1.4, b, 20, 124); shaku.n(FIM + .8, 2, 'A5', 80)
for q in (.2, .9, 1.6): sub.add(at('fim2', 6.65) + q, heart(), 1.5)
# 7. o melhor da partida
o = bt('mvp')
for x in (cho, choh, horn): x.cc(o, 11, 122)
for r, ch, q, l in (('D2', ['D3', 'A3', 'D4', 'F4'], 0, 3), ('Bb1', ['D3', 'Bb3', 'F4'], 3, 2), ('G1', ['D3', 'Bb3', 'G4'], 5, 2), ('A1', ['E3', 'A3', 'C#4'], 7, 3)): cama(o + q, l, r, ch, 114); tuba.n(o + q, l * .95, r, 106); bone.n(o + q, l * .9, [p(ch[0]) - 12, p(ch[0]), p(ch[1])], 110); ens(o + q, 1.2, True, 46); sub.add(B(o + q), boom(2.6, 110, 30), .6)
for b, l, k in ((0, 1.5, 'D4'), (1.5, .5, 'A4'), (2, 1, 'A4'), (3, 1, 'Bb4'), (4, 1, 'D5'), (5, 1, 'C5'), (6, 1, 'Bb4'), (7, 1.5, 'A4'), (8.5, .5, 'Bb4'), (9, .95, 'C#5')): horn.n(o + b, l * .96, [k, p(k) - 12], 116); tpt.n(o + b, l * .96, p(k) + 12, 100)
for i, b in enumerate(np.arange(o + 4, o + 10, 1 / 3)): stac.n(b, .2, ['D3', 'A3', 'D4'][i % 3], 80 + i * 2); ens(b, .25 + i * .035, i % 3 == 0, 70)
# 8. a marca
o = bt('marca'); bate(o, ['D2', 'A2', 'D3', 'F#3'], 3, 120); cama(o, 6, 'D2', ['D3', 'A3', 'F#4'], 114); tpt.n(o, 2.6, ['A4', 'D5'], 104)
for x in (cho, choh, horn, low): x.swell(o + 3.5, o + 6.5, 118, 16)
for b, k in ((2, 'D5'), (2.667, 'A5'), (3, 'Bb5'), (3.333, 'A5'), (4, 'D6')): koto.n(o + b, 3, k, 84)
orq = [render('cordas', [trem, stac, low, vio], gain=.8), render('metais', [horn, bone, tuba, tpt], gain=.8), render('coro', [cho, choh], gain=.9), render('japao', [koto, sham, shaku, harp], SF2, .9)]

# ---------- efeitos da montagem: lâmina em cada corte, grave em cada abate ----------
R = {c['id']: c for c in json.load(open(os.path.join(G, 'roteiro.json')))['cenas']}
for n, t in list(START.items())[2:]:
    curto = n.startswith('m.') and n != 'm.maki'
    if n in ('mvp', 'marca'): continue
    fx.add(t - (.18 if curto else .4), whoosh(.24 if curto else .5, 400, 6000, .8), .34 if curto else .5); dry.add(t, slash(.7, 2700), .2 if curto else .34, .6, -.6); sub.add(t, boom(1.4, 100, 34), .4)
ABATE = [('abre', 2.25, 1), ('gojo', 3.75, 1), ('itadori', 3.8, .6), ('itadori', 9, 1), ('kashimo', 2.05, .6), ('kashimo', 7.7, 1), ('geto', 1.35, .6), ('fim1', 1.8, .8), ('fim2', 2.5, .7), ('fim2', 8.77, 1.9)]
for n, d, g in ABATE: sub.add(at(n, d), boom(2.4, 130, 28), .7 * g); fx.add(at(n, d), hit(.6), .5 * g); dry.add(at(n, d), slash(1.1, 1900), .22 * g, -.5, .5)
fx.add(at('logo') - 1.3, riser(1.3), .7); L = at('logo'); dry.add(L - .1, slash(1.6, 2500), .7, .7, -.7); sub.add(L, boom(5, 160, 25, 3.6), 1.3); fx.add(L, hit(1), 1.3); fx.add(L, braam(36.7, 3, 1.5), .6)
fx.add(at('m.maki') - 1.6, riser(1.6), .6); fx.add(at('fim1') - .9, whoosh(.9, 200, 7000, .97), .6); fx.add(at('mvp') - 1.2, riser(1.2), .6)
L = at('marca'); dry.add(L - .1, slash(1.6, 2500), .7, .7, -.7); sub.add(L, boom(5, 160, 25, 3.6), 1.4); fx.add(L, hit(1), 1.4); fx.add(L, braam(36.7, 4, 1.4), .6)
for i in range(6): dry.add(L + .12 + i * .06, clack(.25, 760), .28, -.6 + i * .2)

# ---------- som gravado do jogo ----------
jogo = np.zeros((N, 2), np.float32); GAN = json.load(open(os.path.join(G, 'corte.json'))).get('ganho', {})
for e in C['corte']:
    f = os.path.join(OUT, 'cenas', e[0], 'som.raw')
    if not os.path.exists(f): continue
    a = np.fromfile(f, '<i2').reshape(-1, 2).astype(np.float32) / 32768; n = min(len(a), int((e[1] * BEAT + .12) * SR)); a = a[:n].copy(); a[:240] *= np.linspace(0, 1, 240)[:, None]; k = int(.14 * SR); a[-k:] *= np.linspace(1, 0, k)[:, None]
    i = int(START[e[0]] * SR); z = np.sqrt((a ** 2).mean()); print(f'{e[0]:12s} jogo rms {20 * np.log10(z + 1e-9):6.1f} pico {np.abs(a).max():.2f}'); jogo[i:i + n] += a * min(3, .11 / max(z, .02)) * GAN.get(e[0], 1)

exec(pega('hall, room = ', 'br = br + np.tanh')); exec(pega('def ducker(', 'mix = ('))
br = br + np.tanh(br * 3) * .12; st, br, co = st * 2.4, br * .74, co * 1.75; mus = hp(st, 38) + hp(br, 45) + co + jp * 1.6; mr = rev(st * .34 + br * .32 + co * .5 + jp * .5, hall) * .5
drm = dr.a * .8 + rev(dr.a, hall) * .18; sfx = fx.a * .6 + rev(fx.a, hall) * .17 + dry.a * .62 + rev(dry.a, hall) * .13; low_ = lp(sub.a, 180) * .5 + sub.a * .15; jg = jogo + rev(jogo, room) * .06
base = ((mus + mr) * .62 + drm * .7) * ducker(jg, .5) * ducker(low_ + sfx * .5, .4)
# o último abate cala a música: sobra o golpe
f0 = at('fim2', 6.65); base *= np.interp(np.arange(N) / SR, [f0 - .02, f0 + .08, f0 + 2.05, f0 + 2.15, f0 + 2.9], [1, .1, .3, .06, 1])[:, None]
mix = base + sfx + low_ + jg * 1.15; mix = hp(mix, 24); mix /= np.percentile(np.abs(mix), 99.5) * 1.5
exec(pega('def limit(', 'mix = limit('))
mix = limit(np.where(np.abs(mix) > .7, np.sign(mix) * (.7 + np.tanh((np.abs(mix) - .7) / .6) * .6), mix)); mix = np.clip(mix, -.9, .9); e = int(DUR * SR); f = int(.4 * SR); mix = mix[:e]; mix[-f:] *= np.linspace(1, 0, f)[:, None]
wavfile.write(os.path.join(OUT, 'trilha.wav'), SR, (mix * 32767).astype(np.int16)); db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
for n, t in START.items(): i = int(t * SR); q = slice(i, i + int(.625 * SR * [e[1] for e in C['corte'] if e[0] == n][0])); print(f'{t:5.1f}s {n:11s} total {db(mix[q]):6.1f}  musica {db(base[q]):6.1f}  jogo {db(jg[q]):6.1f}  efeitos {db((sfx + low_)[q]):6.1f}')
