// content/kits.js — estilo de luta PRÓPRIO de cada arma (Atualização "Arsenal Vivo").
// Dados puros, importados pelo cliente (combat.js / player.js) e pelo servidor (via rules.js).
//
// Cada arma aponta para um kit (ITEMS[id].kit). Um kit tem:
//   combo: [golpe, ...]  — ataque leve em sequência
//   heavy: golpe         — segurar e soltar o ataque (gasta energia)
//   magic: true          — dano escala com Inteligência (cajados)
// Campos de cada golpe que DECIDEM DANO (usados também pelo servidor):
//   m    — multiplicador por acerto          hits — acertos máximos por inimigo neste golpe
//   gap  — intervalo mínimo antes deste golpe (s, antes da velocidade de ataque)
//   st   — estados garantidos ao acertar ({ slow: 2 } = 2 s de lentidão)
//   win  — por quanto tempo o golpe ainda pode acertar (campos, bumerangues) — calculado abaixo
// Campos só VISUAIS / de jogabilidade (cliente):
//   anim, dur, windup, strike, lunge, lf/lt (janela do avanço), force (avanço mesmo andando),
//   move (multiplicador de deslocamento durante o golpe), lift (salto), fx: [eventos]
// Eventos fx (at = fração da animação):
//   melee  — corte em arco (range, arc)            wave  — onda cortante que atravessa
//   proj   — projéteis (n, spread, pierce, aoe, bounce, homing, shape)
//   nova   — explosão em volta (r, center)         field — área que pulsa (ticks, dur, follow, pull)
//   beam   — raio em linha (len, w)                spikes — erupções em sequência (n, step)
//   dash   — atravessa inimigos no avanço          chain — relâmpago que salta entre alvos
//   meteor — impactos vindos do céu/chão (n, delay)  boom — arma arremessada que volta
//   flurry — vários cortes rápidos seguidos (n)

import { ELEM_KITS, SECRET_SKILLS, INK_MOVE } from './elemental.js';
import { ARSENAL_KITS } from './arsenal5.js';

const M = (at, range, arc, o = {}) => ({ t: 'melee', at, range, arc, ...o });

export const KITS = {
  // =============================================================== CLÁSSICOS (inalterados)
  sword: {
    name: 'Esgrima Clássica', desc: 'Dois cortes e uma estocada. Segure para um golpe por cima.',
    combo: [
      { m: 1.0, gap: 0.24, anim: 'slashR', dur: 0.42, lunge: 3.5, fx: [M(0.42, 2.9, 2.3, { slash: 1 })] },
      { m: 1.1, gap: 0.24, anim: 'slashL', dur: 0.42, lunge: 3.5, fx: [M(0.42, 2.9, 2.3, { slash: 1, rev: 1 })] },
      { m: 1.6, gap: 0.3, anim: 'thrust', dur: 0.55, lunge: 7, fx: [M(0.45, 3.5, 1.1, { knock: 3.5 })] },
    ],
    heavy: { m: 2.4, hits: 1, cost: 12, anim: 'overhead', dur: 0.75, windup: 0.42, strike: 0.58, lunge: 3, fx: [M(0.5, 3.5, 1.9, { knock: 6, slash: 1, tilt: 1.3 })] },
  },
  axe: {
    name: 'Lenhador', desc: 'Golpes lentos e pesados. Segure para girar com o machado.',
    combo: [
      { m: 1.0, gap: 0.36, anim: 'axeR', dur: 0.68, windup: 0.4, strike: 0.6, lunge: 2.5, fx: [M(0.48, 3.3, 2.7, { knock: 2.5, slash: 1 })] },
      { m: 1.75, gap: 0.45, anim: 'overhead', dur: 0.85, windup: 0.42, strike: 0.58, lunge: 2.5, fx: [M(0.52, 3.5, 1.8, { knock: 5, slash: 1, tilt: 1.3 })] },
    ],
    heavy: { m: 1.25, hits: 3, cost: 15, anim: 'spin', dur: 1.0, windup: 0.3, fx: [0.42, 0.6, 0.78].map((at) => M(at, 3.9, 7, { knock: 5, ring: 1 })) },
  },
  staff: {
    name: 'Orbes Arcanos', desc: 'Dispara orbes que perseguem o alvo. Segure para um orbe gigante.', magic: true,
    combo: [
      { m: 1.0, gap: 0.24, anim: 'cast', dur: 0.45, fx: [{ t: 'proj', at: 0.42 }] },
      { m: 1.0, gap: 0.24, anim: 'cast', dur: 0.45, fx: [{ t: 'proj', at: 0.42 }] },
      { m: 0.85, gap: 0.3, anim: 'bigcast', dur: 0.62, fx: [{ t: 'proj', at: 0.5, n: 3, spread: 0.18 }] },
    ],
    heavy: { m: 2.6, hits: 1, cost: 15, anim: 'bigcast', dur: 0.8, fx: [{ t: 'proj', at: 0.5, size: 2.2, aoe: 3.2, knock: 4 }] },
  },
  none: {
    name: 'Punhos', desc: 'Sem arma.',
    combo: [{ m: 1.0, gap: 0.2, anim: 'thrust', dur: 0.38, lunge: 3, fx: [M(0.45, 2.3, 1.6)] }],
    heavy: { m: 2.0, hits: 1, cost: 10, anim: 'overhead', dur: 0.7, fx: [M(0.5, 2.6, 1.6, { knock: 4 })] },
  },

  // =============================================================== ESPADAS
  guardiao: {
    name: 'Guarda de Ferro', desc: 'Cortes firmes que terminam num corte ascendente que atordoa. Pesado: rasteira giratória que deixa lento.',
    combo: [
      { m: 1.0, gap: 0.24, anim: 'slashR', dur: 0.42, lunge: 3.5, fx: [M(0.42, 2.9, 2.3, { slash: 1 })] },
      { m: 1.05, gap: 0.24, anim: 'slashL', dur: 0.42, lunge: 3.5, fx: [M(0.42, 2.9, 2.3, { slash: 1, rev: 1 })] },
      { m: 1.5, gap: 0.32, st: { stun: 0.5 }, anim: 'uppercut', dur: 0.58, lunge: 4, fx: [M(0.45, 3.1, 1.6, { knock: 2, slash: 1, tilt: -1.4, lift: 1 })] },
    ],
    heavy: { m: 1.9, hits: 1, cost: 12, st: { slow: 2.5 }, anim: 'sweep', dur: 0.7, windup: 0.3, fx: [M(0.45, 3.4, 7, { knock: 3, ring: 1, low: 1 })] },
  },
  aurora: {
    name: 'Luz da Aurora', desc: 'Cada corte solta uma onda de luz que atravessa inimigos. Pesado: salto que explode em luz.',
    combo: [
      { m: 1.0, gap: 0.26, anim: 'slashR', dur: 0.46, lunge: 3, fx: [M(0.42, 2.9, 2.3, { slash: 1, color: 0xffd36b }), { t: 'wave', at: 0.45, len: 11, color: 0xffe08a, m: 0.45 }] },
      { m: 1.05, gap: 0.26, anim: 'slashL', dur: 0.46, lunge: 3, fx: [M(0.42, 2.9, 2.3, { slash: 1, rev: 1, color: 0xffd36b }), { t: 'wave', at: 0.45, len: 11, color: 0xffe08a, rev: 1, m: 0.45 }] },
      { m: 1.5, gap: 0.32, anim: 'uppercut', dur: 0.6, fx: [{ t: 'nova', at: 0.45, center: 'front', dist: 2.2, r: 2.4, fx: 'light', color: 0xffe08a }] },
    ],
    heavy: { m: 2.6, hits: 1, cost: 14, anim: 'leap', dur: 0.9, windup: 0.25, strike: 0.7, lunge: 9, lf: 0.25, lt: 0.7, force: 1, lift: 2.2, fx: [{ t: 'nova', at: 0.72, r: 4, fx: 'light', color: 0xffe08a, knock: 5 }] },
  },
  florete: {
    name: 'Esgrima do Vento', desc: 'Quatro estocadas velozes; a última avança longe. Pesado: Mil Estocadas (7 golpes seguidos).',
    combo: [
      { m: 0.75, gap: 0.15, anim: 'stab', dur: 0.26, lunge: 4, fx: [M(0.5, 3.0, 1.0, { pierce: 1 })] },
      { m: 0.75, gap: 0.15, anim: 'stab2', dur: 0.26, lunge: 4, fx: [M(0.5, 3.0, 1.0, { pierce: 1 })] },
      { m: 0.85, gap: 0.17, anim: 'stab', dur: 0.3, lunge: 4, fx: [M(0.5, 3.0, 1.0, { pierce: 1 })] },
      { m: 1.25, gap: 0.26, anim: 'thrust', dur: 0.46, lunge: 11, lf: 0.15, lt: 0.5, force: 1, fx: [M(0.42, 3.6, 1.0, { knock: 3, pierce: 1, wind: 1 })] },
    ],
    heavy: { m: 0.55, hits: 7, cost: 14, anim: 'flurry', dur: 0.95, windup: 0.12, move: 0.3, fx: [{ t: 'flurry', at: 0.15, to: 0.85, n: 7, range: 3.2, arc: 1.2, color: 0xd9f2ff }] },
  },
  montante: {
    name: 'Montante', desc: 'Varridas largas e lentas de duas mãos; o terceiro golpe abre uma onda de choque. Pesado: salto esmagador.',
    combo: [
      { m: 1.5, gap: 0.45, anim: 'sweepR', dur: 0.75, windup: 0.35, strike: 0.6, lunge: 2.5, fx: [M(0.5, 3.6, 3.2, { slash: 1, knock: 3 })] },
      { m: 1.6, gap: 0.45, anim: 'sweepL', dur: 0.75, windup: 0.35, strike: 0.6, lunge: 2.5, fx: [M(0.5, 3.6, 3.2, { slash: 1, rev: 1, knock: 3 })] },
      { m: 1.5, hits: 2, gap: 0.5, anim: 'slam', dur: 0.9, windup: 0.42, strike: 0.58, fx: [M(0.52, 3.6, 1.6, { knock: 4 }), { t: 'nova', at: 0.55, center: 'front', dist: 2.4, r: 3, fx: 'quake', color: 0xbfd8d8, m: 0.6 }] },
    ],
    heavy: { m: 3.0, hits: 1, cost: 16, st: { stun: 1 }, anim: 'leap', dur: 1.05, windup: 0.25, strike: 0.72, lunge: 8, lf: 0.25, lt: 0.72, force: 1, lift: 2.6, fx: [{ t: 'nova', at: 0.74, r: 4.5, fx: 'quake', color: 0xcfe3e3, knock: 6 }] },
  },
  runica: {
    name: 'Runas Arcanas', desc: 'O terceiro golpe crava a espada e explode as runas em volta. Pesado: três espadas espectrais perseguem o alvo.',
    combo: [
      { m: 1.0, gap: 0.24, anim: 'slashR', dur: 0.42, lunge: 3.5, fx: [M(0.42, 2.9, 2.3, { slash: 1, color: 0xb9a8ff })] },
      { m: 1.05, gap: 0.24, anim: 'slashL', dur: 0.42, lunge: 3.5, fx: [M(0.42, 2.9, 2.3, { slash: 1, rev: 1, color: 0xb9a8ff })] },
      { m: 1.5, gap: 0.32, anim: 'plant', dur: 0.62, fx: [{ t: 'nova', at: 0.5, r: 3.6, fx: 'arcane', color: 0x8f7bff, knock: 3 }] },
    ],
    heavy: { m: 0.95, hits: 3, cost: 15, anim: 'summon', dur: 0.85, fx: [0.35, 0.5, 0.65].map((at, i) => ({ t: 'proj', at, shape: 'blade', homing: 1, speed: 20, size: 1.2, color: 0xb9a8ff, off: (i - 1) * 0.5, rise: 1 })) },
  },
  obsidiana: {
    name: 'Vidro Vulcânico', desc: 'Golpes por cima abrem uma trilha de lava à frente. Pesado: crava a espada e o chão entra em erupção.',
    combo: [
      { m: 1.2, hits: 2, gap: 0.45, st: { burn: 3 }, anim: 'overhead', dur: 0.8, windup: 0.42, strike: 0.58, lunge: 2, fx: [M(0.52, 3.5, 1.8, { slash: 1, tilt: 1.3, color: 0xff8a3d }), { t: 'spikes', at: 0.55, n: 4, step: 1.8, start: 2.4, r: 1.3, every: 0.07, fx: 'lava' }] },
      { m: 1.7, gap: 0.45, st: { burn: 3 }, anim: 'sweepR', dur: 0.8, windup: 0.35, strike: 0.6, lunge: 2, fx: [M(0.5, 3.6, 3.0, { slash: 1, color: 0xff6a2a, fire: 1 })] },
    ],
    heavy: { m: 1.0, hits: 4, cost: 16, st: { burn: 4 }, anim: 'plant', dur: 0.85, fx: [{ t: 'nova', at: 0.5, r: 4.5, fx: 'fire', color: 0xff6a2a, knock: 4, m: 2.2 }, { t: 'field', at: 0.55, r: 4, dur: 2.6, ticks: 3, fx: 'fire', color: 0xff5a1f, m: 0.4 }] },
  },
  ignarok: {
    name: 'Presas de Magma', desc: 'Duas lâminas de magma: cinco cortes muito rápidos, o último explode em lava. Pesado: tornado de magma que atravessa os inimigos.',
    combo: [
      { m: 0.6, gap: 0.12, anim: 'twinR', dur: 0.22, lunge: 3, fx: [M(0.5, 2.6, 2.0, { slash: 1, color: 0xff7a2a, fire: 1, short: 1 })] },
      { m: 0.6, gap: 0.12, anim: 'twinL', dur: 0.22, lunge: 3, fx: [M(0.5, 2.6, 2.0, { slash: 1, rev: 1, color: 0xff7a2a, fire: 1, short: 1 })] },
      { m: 0.6, gap: 0.12, anim: 'twinR', dur: 0.22, lunge: 3, fx: [M(0.5, 2.6, 2.0, { slash: 1, color: 0xffb347, fire: 1, short: 1 })] },
      { m: 0.65, gap: 0.12, anim: 'twinL', dur: 0.22, lunge: 3, fx: [M(0.5, 2.6, 2.0, { slash: 1, rev: 1, color: 0xffb347, fire: 1, short: 1 })] },
      { m: 1.1, gap: 0.2, st: { burn: 3 }, anim: 'twinX', dur: 0.42, lunge: 4, fx: [M(0.45, 2.8, 2.4, { slash: 1, color: 0xff5a1f }), { t: 'nova', at: 0.5, center: 'front', dist: 1.6, r: 2.2, fx: 'fire', color: 0xff5a1f, fxOnly: 1 }] },
    ],
    heavy: { m: 0.8, hits: 5, cost: 16, st: { burn: 4 }, anim: 'whirl', dur: 0.95, windup: 0.1, lunge: 12, lf: 0.1, lt: 0.85, force: 1, turns: 3, fx: [{ t: 'dash', at: 0.1, to: 0.85, r: 2.2, hits: 3, every: 0.18, color: 0xff6a2a }, { t: 'field', at: 0.85, center: 'trail', r: 1.6, dur: 1.6, ticks: 2, fx: 'fire', color: 0xff5a1f, m: 0.35 }] },
  },
  eryndor: {
    name: 'Passo Relâmpago', desc: 'Duas estocadas e um avanço-relâmpago que atravessa o alvo (invulnerável no trajeto). Pesado: corte em X que voa.',
    combo: [
      { m: 0.8, gap: 0.16, anim: 'stab', dur: 0.28, lunge: 4, fx: [M(0.5, 3.0, 1.0, { pierce: 1 })] },
      { m: 0.85, gap: 0.16, anim: 'stab2', dur: 0.28, lunge: 4, fx: [M(0.5, 3.0, 1.0, { pierce: 1 })] },
      { m: 1.3, gap: 0.24, anim: 'blink', dur: 0.4, lunge: 26, lf: 0.15, lt: 0.55, force: 1, iframe: 0.25, fx: [{ t: 'dash', at: 0.15, to: 0.6, r: 1.6, hits: 1, color: 0xe8f4ff, delayed: 0.18 }] },
    ],
    heavy: { m: 1.3, hits: 2, cost: 13, anim: 'cross', dur: 0.7, windup: 0.4, strike: 0.6, fx: [{ t: 'wave', at: 0.55, len: 14, color: 0xe8f4ff, tilt: 0.7, size: 1.3 }, { t: 'wave', at: 0.55, len: 14, color: 0xe8f4ff, tilt: -0.7, size: 1.3 }] },
  },
  prisma: {
    name: 'Prisma Gélido', desc: 'Os cortes criam fragmentos de gelo que giram em volta; o terceiro golpe os dispara. Pesado: raio prismático que congela.',
    combo: [
      { m: 1.0, gap: 0.24, anim: 'slashR', dur: 0.42, lunge: 3, fx: [M(0.42, 2.9, 2.3, { slash: 1, color: 0xbfe6ff }), { t: 'orbit', at: 0.45, add: 1 }] },
      { m: 1.0, gap: 0.24, anim: 'slashL', dur: 0.42, lunge: 3, fx: [M(0.42, 2.9, 2.3, { slash: 1, rev: 1, color: 0xbfe6ff }), { t: 'orbit', at: 0.45, add: 1 }] },
      { m: 0.6, hits: 4, gap: 0.3, st: { slow: 2.5 }, anim: 'thrust', dur: 0.55, lunge: 5, fx: [M(0.42, 3.4, 1.1, { knock: 2 }), { t: 'orbit', at: 0.5, fire: 1, n: 3, shape: 'shard', color: 0xbfe6ff, m: 0.45 }] },
    ],
    heavy: { m: 2.4, hits: 1, cost: 15, st: { freeze: 1.2 }, anim: 'channel', dur: 0.85, windup: 0.35, strike: 0.5, fx: [{ t: 'beam', at: 0.45, len: 16, w: 1.2, color: 0xbfe6ff, prism: 1 }] },
  },
  alvorada: {
    name: 'Juízo Solar', desc: 'Varridas de duas mãos; o terceiro golpe lança um crescente de sol. Pesado: crava a espada e pulsos de luz castigam tudo em volta.',
    combo: [
      { m: 1.5, gap: 0.42, anim: 'sweepR', dur: 0.7, windup: 0.35, strike: 0.6, lunge: 2.5, fx: [M(0.5, 3.7, 3.2, { slash: 1, color: 0xffd36b, knock: 3 })] },
      { m: 1.6, gap: 0.42, anim: 'sweepL', dur: 0.7, windup: 0.35, strike: 0.6, lunge: 2.5, fx: [M(0.5, 3.7, 3.2, { slash: 1, rev: 1, color: 0xffd36b, knock: 3 })] },
      { m: 1.9, gap: 0.5, anim: 'overhead', dur: 0.85, windup: 0.42, strike: 0.58, fx: [{ t: 'wave', at: 0.55, len: 15, color: 0xffd36b, size: 1.8, tilt: 1.3 }] },
    ],
    heavy: { m: 0.75, hits: 4, cost: 18, anim: 'plant', dur: 0.9, fx: [{ t: 'field', at: 0.5, r: 5, dur: 2.2, ticks: 4, fx: 'sun', color: 0xffd36b, knock: 2 }] },
  },
  adagas: {
    name: 'Adagas Gêmeas', desc: 'Uma adaga em cada mão: cortes rapidíssimos alternados. Pesado: salta para trás e arremessa um leque de facas.',
    combo: [
      { m: 0.6, gap: 0.12, anim: 'twinR', dur: 0.22, lunge: 3, fx: [M(0.5, 2.5, 2.0, { slash: 1, short: 1 })] },
      { m: 0.6, gap: 0.12, anim: 'twinL', dur: 0.22, lunge: 3, fx: [M(0.5, 2.5, 2.0, { slash: 1, rev: 1, short: 1 })] },
      { m: 1.0, gap: 0.2, anim: 'twinX', dur: 0.38, lunge: 4, fx: [M(0.45, 2.7, 2.4, { slash: 1, knock: 2 })] },
    ],
    heavy: { m: 0.9, hits: 2, cost: 12, anim: 'throw2', dur: 0.6, lunge: -9, lf: 0.0, lt: 0.35, force: 1, fx: [{ t: 'proj', at: 0.4, n: 5, spread: 0.16, shape: 'knife', speed: 30, color: 0xdfe6ee, pierce: 1, cap: 2 }] },
  },
  lanca: {
    name: 'Lança das Marés', desc: 'Estocadas de longo alcance e um giro da haste em volta. Pesado: Salto do Dragão, que cai cravando a lança.',
    combo: [
      { m: 1.2, gap: 0.3, anim: 'spear', dur: 0.5, lunge: 3, fx: [M(0.45, 4.6, 0.8, { pierce: 1, wind: 1, color: 0x9fe8ff })] },
      { m: 1.2, gap: 0.3, anim: 'spear', dur: 0.5, lunge: 3, fx: [M(0.45, 4.6, 0.8, { pierce: 1, wind: 1, color: 0x9fe8ff })] },
      { m: 1.3, gap: 0.34, anim: 'spin', dur: 0.62, windup: 0.2, fx: [M(0.55, 4.2, 7, { knock: 4, ring: 1, color: 0x9fe8ff })] },
    ],
    heavy: { m: 2.6, hits: 1, cost: 15, anim: 'leap', dur: 1.0, windup: 0.25, strike: 0.72, lunge: 9, lf: 0.25, lt: 0.72, force: 1, lift: 3, fx: [{ t: 'nova', at: 0.74, r: 3.5, fx: 'water', color: 0x6fd3ff, knock: 5 }] },
  },
  iai: {
    name: 'Iaijutsu', desc: 'Saques rápidos e um avanço que atravessa o alvo; os cortes aparecem logo depois. Pesado: Lua Crescente, um corte enorme à frente.',
    combo: [
      { m: 1.0, gap: 0.22, anim: 'slashR', dur: 0.36, lunge: 3.5, fx: [M(0.42, 3.0, 2.2, { slash: 1, color: 0xe6e9ff })] },
      { m: 1.05, gap: 0.22, anim: 'slashL', dur: 0.36, lunge: 3.5, fx: [M(0.42, 3.0, 2.2, { slash: 1, rev: 1, color: 0xe6e9ff })] },
      { m: 1.6, gap: 0.3, anim: 'iai', dur: 0.5, lunge: 22, lf: 0.2, lt: 0.6, force: 1, iframe: 0.25, fx: [{ t: 'dash', at: 0.2, to: 0.62, r: 1.8, hits: 1, color: 0xe6e9ff, delayed: 0.3 }] },
    ],
    heavy: { m: 3.4, hits: 1, cost: 16, anim: 'iaiheavy', dur: 1.0, windup: 0.6, strike: 0.7, move: 0, fx: [{ t: 'melee', at: 0.65, range: 7, arc: 2.4, slash: 1, color: 0xe6e9ff, big: 1, delayHit: 0.25, knock: 5 }] },
  },
  leque: {
    name: 'Leques do Vendaval', desc: 'Lança lâminas de vento que voltam para as mãos; o terceiro golpe é um chute giratório. Pesado: ciclone que empurra tudo.',
    combo: [
      { m: 0.6, hits: 2, gap: 0.22, anim: 'fanR', dur: 0.4, fx: [{ t: 'boom', at: 0.45, dist: 8, speed: 20, color: 0xbff7e0, shape: 'fan', hand: 'R' }] },
      { m: 0.6, hits: 2, gap: 0.22, anim: 'fanL', dur: 0.4, fx: [{ t: 'boom', at: 0.45, dist: 8, speed: 20, color: 0xbff7e0, shape: 'fan', hand: 'L' }] },
      { m: 1.2, gap: 0.3, anim: 'spin', dur: 0.55, windup: 0.15, fx: [M(0.5, 3.2, 7, { knock: 7, ring: 1, color: 0xbff7e0, wind: 1 })] },
    ],
    heavy: { m: 0.55, hits: 5, cost: 15, anim: 'whirl', dur: 0.8, turns: 2, move: 0.8, fx: [{ t: 'field', at: 0.2, r: 4, dur: 2.2, ticks: 5, follow: 1, fx: 'wind', color: 0xbff7e0, push: 1 }] },
  },

  // =============================================================== MACHADOS
  guerra: {
    name: 'Machado de Arremesso', desc: 'Dois cortes cruzados. Pesado: arremessa o machado, que acerta na ida e na volta.',
    combo: [
      { m: 1.0, gap: 0.34, anim: 'axeR', dur: 0.6, windup: 0.4, strike: 0.6, lunge: 2.5, fx: [M(0.48, 3.3, 2.7, { knock: 2.5, slash: 1 })] },
      { m: 1.15, gap: 0.34, anim: 'axeL', dur: 0.6, windup: 0.4, strike: 0.6, lunge: 2.5, fx: [M(0.48, 3.3, 2.7, { knock: 2.5, slash: 1, rev: 1 })] },
    ],
    heavy: { m: 1.3, hits: 2, cost: 12, anim: 'throw', dur: 0.6, fx: [{ t: 'boom', at: 0.5, dist: 12, speed: 22, shape: 'axe', hide: 1 }] },
  },
  titan: {
    name: 'Tremor Titânico', desc: 'Pancadas no chão que soltam ondas de choque. Pesado: salta até o inimigo e racha o chão (atordoa).',
    combo: [
      { m: 1.3, hits: 2, gap: 0.42, anim: 'slam', dur: 0.8, windup: 0.42, strike: 0.58, lunge: 2, fx: [M(0.52, 3.3, 1.7, { knock: 3 }), { t: 'nova', at: 0.55, center: 'front', dist: 2.2, r: 3, fx: 'quake', color: 0x6fe3ff, m: 0.3 }] },
      { m: 1.5, hits: 2, gap: 0.45, anim: 'slam', dur: 0.85, windup: 0.42, strike: 0.58, lunge: 2, fx: [M(0.52, 3.3, 1.7, { knock: 3 }), { t: 'nova', at: 0.55, center: 'front', dist: 2.2, r: 3.4, fx: 'quake', color: 0x6fe3ff, m: 0.35 }] },
    ],
    heavy: { m: 2.6, hits: 1, cost: 16, st: { stun: 1.2 }, anim: 'leap', dur: 1.1, windup: 0.28, strike: 0.74, lunge: 10, lf: 0.28, lt: 0.74, force: 1, lift: 3.2, toTarget: 1, fx: [{ t: 'nova', at: 0.76, r: 5, fx: 'quake', color: 0x6fe3ff, knock: 7 }] },
  },
  batalha: {
    name: 'Redemoinho', desc: 'Giros completos que acertam tudo em volta. Pesado: redemoinho contínuo enquanto você anda.',
    combo: [
      { m: 1.1, gap: 0.32, anim: 'spin', dur: 0.55, windup: 0.15, fx: [M(0.5, 3.3, 7, { knock: 3, ring: 1 })] },
      { m: 1.15, gap: 0.32, anim: 'spin', dur: 0.55, windup: 0.15, fx: [M(0.5, 3.3, 7, { knock: 3, ring: 1 })] },
    ],
    heavy: { m: 0.55, hits: 6, cost: 16, anim: 'whirl', dur: 1.6, windup: 0.05, turns: 6, move: 0.85, fx: [{ t: 'flurry', at: 0.1, to: 0.95, n: 6, range: 3.4, arc: 7, ring: 1 }] },
  },
  geada: {
    name: 'Machado da Geada', desc: 'O segundo golpe faz brotar um anel de espinhos de gelo. Pesado: uma trilha de gelo corre pelo chão e congela.',
    combo: [
      { m: 1.0, gap: 0.36, anim: 'axeR', dur: 0.62, windup: 0.4, strike: 0.6, lunge: 2.5, fx: [M(0.48, 3.3, 2.7, { knock: 2.5, slash: 1, color: 0xbff2ff })] },
      { m: 1.0, hits: 2, gap: 0.42, st: { slow: 2 }, anim: 'overhead', dur: 0.8, windup: 0.42, strike: 0.58, lunge: 2, fx: [M(0.52, 3.4, 1.8, { knock: 3, slash: 1, tilt: 1.3, color: 0xbff2ff }), { t: 'spikes', at: 0.56, ring: 7, r: 1.2, ringR: 2.4, center: 'front', dist: 1.8, fx: 'ice', m: 0.6 }] },
    ],
    heavy: { m: 1.6, hits: 1, cost: 15, st: { freeze: 1.2 }, anim: 'slam', dur: 0.85, windup: 0.42, strike: 0.58, fx: [{ t: 'spikes', at: 0.56, n: 7, step: 2, start: 2, r: 1.4, every: 0.06, fx: 'ice' }] },
  },
  cutelo: {
    name: 'Carrasco', desc: 'Golpes colossais e lentos; o primeiro quebra a guarda (o alvo recebe mais dano). Pesado: Execução, um único golpe devastador.',
    combo: [
      { m: 2.3, gap: 0.6, st: { vuln: 5 }, anim: 'overhead', dur: 1.0, windup: 0.5, strike: 0.62, lunge: 2, fx: [M(0.56, 3.8, 2.0, { knock: 5, slash: 1, tilt: 1.3 })] },
      { m: 2.0, gap: 0.55, anim: 'sweepR', dur: 0.9, windup: 0.4, strike: 0.62, lunge: 2, fx: [M(0.55, 3.9, 3.4, { knock: 4, slash: 1 })] },
    ],
    heavy: { m: 5.2, hits: 1, cost: 18, st: { stun: 1.5 }, anim: 'execute', dur: 1.35, windup: 0.62, strike: 0.72, move: 0, fx: [{ t: 'glow', at: 0.05, to: 0.62, color: 0xff3b30 }, M(0.68, 4.0, 1.8, { knock: 7, slash: 1, tilt: 1.3, color: 0xff6a5a, shake: 1 })] },
  },
  magma_axe: {
    name: 'Fenda de Magma', desc: 'Cada golpe deixa uma poça de lava sob o alvo. Pesado: um gêiser de magma explode embaixo do inimigo.',
    combo: [
      { m: 1.0, hits: 3, gap: 0.36, st: { burn: 3 }, anim: 'axeR', dur: 0.62, windup: 0.4, strike: 0.6, lunge: 2.5, fx: [M(0.48, 3.3, 2.7, { knock: 2.5, slash: 1, color: 0xff7a2a }), { t: 'field', at: 0.5, center: 'target', r: 1.8, dur: 1.4, ticks: 2, fx: 'fire', color: 0xff5a1f, m: 0.2 }] },
      { m: 1.5, hits: 3, gap: 0.45, st: { burn: 3 }, anim: 'overhead', dur: 0.82, windup: 0.42, strike: 0.58, lunge: 2, fx: [M(0.52, 3.4, 1.8, { knock: 4, slash: 1, tilt: 1.3, color: 0xff7a2a }), { t: 'field', at: 0.55, center: 'target', r: 2, dur: 1.4, ticks: 2, fx: 'fire', color: 0xff5a1f, m: 0.2 }] },
    ],
    heavy: { m: 3.0, hits: 1, cost: 16, st: { burn: 4 }, anim: 'slam', dur: 0.85, windup: 0.42, strike: 0.58, fx: [{ t: 'meteor', at: 0.56, n: 1, r: 3.2, delay: 0.4, fx: 'geyser', color: 0xff5a1f, knock: 6, range: 14 }] },
  },
  sentinela: {
    name: 'Lâminas Gêmeas', desc: 'Cortes alternados e um corte em X. Pesado: arremessa as duas lâminas em V; elas voltam acertando de novo.',
    combo: [
      { m: 1.0, gap: 0.34, anim: 'axeR', dur: 0.58, windup: 0.4, strike: 0.6, lunge: 2.5, fx: [M(0.48, 3.3, 2.6, { knock: 2.5, slash: 1, color: 0xf0e2b8 })] },
      { m: 1.0, gap: 0.34, anim: 'axeL', dur: 0.58, windup: 0.4, strike: 0.6, lunge: 2.5, fx: [M(0.48, 3.3, 2.6, { knock: 2.5, slash: 1, rev: 1, color: 0xf0e2b8 })] },
      { m: 1.6, gap: 0.42, anim: 'cross', dur: 0.72, windup: 0.4, strike: 0.6, lunge: 3, fx: [M(0.55, 3.4, 2.0, { knock: 4, slash: 1, tilt: 0.8, color: 0xf0e2b8 }), M(0.56, 0, 0, { slash: 1, tilt: -0.8, color: 0xf0e2b8, fxOnly: 1, range: 3.4, arc: 2.0 })] },
    ],
    heavy: { m: 0.9, hits: 4, cost: 15, anim: 'throw', dur: 0.6, fx: [{ t: 'boom', at: 0.5, dist: 11, speed: 20, shape: 'axe', ang: 0.32, hide: 1 }, { t: 'boom', at: 0.5, dist: 11, speed: 20, shape: 'axe', ang: -0.32 }] },
  },
  ancestral: {
    name: 'Raízes Ancestrais', desc: 'Raízes brotam sob o alvo a cada golpe e o prendem. Pesado: um anel de espinhos cresce em volta e pulsa.',
    combo: [
      { m: 1.0, hits: 2, gap: 0.36, st: { slow: 1.5 }, anim: 'axeR', dur: 0.62, windup: 0.4, strike: 0.6, lunge: 2.5, fx: [M(0.48, 3.3, 2.7, { knock: 2, slash: 1, color: 0x9dff8a }), { t: 'spikes', at: 0.55, center: 'target', n: 1, r: 1.5, fx: 'thorn', m: 0.35 }] },
      { m: 1.5, hits: 2, gap: 0.45, st: { slow: 1.5 }, anim: 'overhead', dur: 0.82, windup: 0.42, strike: 0.58, lunge: 2, fx: [M(0.52, 3.4, 1.8, { knock: 4, slash: 1, tilt: 1.3, color: 0x9dff8a }), { t: 'spikes', at: 0.58, center: 'target', n: 1, r: 1.6, fx: 'thorn', m: 0.35 }] },
    ],
    heavy: { m: 0.7, hits: 4, cost: 16, st: { slow: 2 }, anim: 'plant', dur: 0.85, fx: [{ t: 'field', at: 0.5, r: 4.5, dur: 2.8, ticks: 4, fx: 'thorn', color: 0x7dff6a }] },
  },
  trovao: {
    name: 'Martelo do Trovão', desc: 'Cada pancada solta um relâmpago que salta para mais dois inimigos. Pesado: Fúria dos Céus, raios caem nos inimigos em volta.',
    combo: [
      { m: 1.3, hits: 2, gap: 0.42, anim: 'slam', dur: 0.78, windup: 0.42, strike: 0.58, lunge: 2, fx: [M(0.52, 3.3, 1.8, { knock: 3, color: 0xbfd8ff }), { t: 'chain', at: 0.55, n: 3, range: 8, color: 0xbfd8ff, m: 0.4 }] },
      { m: 1.3, hits: 2, gap: 0.42, anim: 'sweepR', dur: 0.72, windup: 0.35, strike: 0.6, lunge: 2, fx: [M(0.5, 3.4, 3.0, { knock: 3, slash: 1, color: 0xbfd8ff }), { t: 'chain', at: 0.55, n: 3, range: 8, color: 0xbfd8ff, m: 0.4 }] },
    ],
    heavy: { m: 1.3, hits: 2, cost: 17, st: { stun: 0.6 }, anim: 'raise', dur: 1.1, windup: 0.35, fx: [{ t: 'meteor', at: 0.4, n: 6, r: 1.6, every: 0.08, delay: 0.05, fx: 'bolt', color: 0xbfd8ff, pick: 'enemies', range: 9, cap: 2 }] },
  },
  foice: {
    name: 'Ceifador', desc: 'Ceifadas em círculo que puxam os inimigos para perto. Pesado: arremessa a foice, que fica girando no lugar.',
    combo: [
      { m: 1.2, gap: 0.38, st: { poison: 4 }, anim: 'reap', dur: 0.68, windup: 0.35, strike: 0.65, fx: [M(0.5, 4.0, 7, { pull: 1, ring: 1, color: 0xa66bff, slash: 1, low: 1 })] },
      { m: 1.3, gap: 0.38, st: { poison: 4 }, anim: 'reapL', dur: 0.68, windup: 0.35, strike: 0.65, fx: [M(0.5, 4.0, 7, { pull: 1, ring: 1, color: 0xa66bff, slash: 1, rev: 1, low: 1 })] },
    ],
    heavy: { m: 0.65, hits: 5, cost: 16, st: { poison: 5 }, anim: 'throw', dur: 0.6, fx: [{ t: 'field', at: 0.5, center: 'front', dist: 6, r: 3, dur: 2.2, ticks: 5, fx: 'scythe', color: 0xa66bff, pull: 1, hide: 1 }] },
  },
  mangual: {
    name: 'Mangual Estelar', desc: 'A bola de ferro alcança longe e varre tudo em volta. Pesado: gira acima da cabeça e arremessa a bola como um cometa (atordoa).',
    combo: [
      { m: 1.3, gap: 0.4, anim: 'overhead', dur: 0.72, windup: 0.42, strike: 0.58, lunge: 1.5, fx: [M(0.52, 4.2, 1.4, { knock: 4, color: 0xffe9a0, impact: 1 })] },
      { m: 1.2, gap: 0.4, anim: 'spin', dur: 0.66, windup: 0.15, fx: [M(0.5, 4.2, 7, { knock: 4, ring: 1, color: 0xffe9a0 })] },
    ],
    heavy: { m: 3.0, hits: 1, cost: 15, st: { stun: 1 }, anim: 'twirl', dur: 1.05, windup: 0.6, strike: 0.7, fx: [{ t: 'meteor', at: 0.68, n: 1, r: 3, delay: 0.3, fx: 'iron', color: 0xffe9a0, knock: 6, range: 12, fromHand: 1 }] },
  },

  // =============================================================== CAJADOS
  carvalho: {
    name: 'Sementes Saltitantes', desc: 'Orbes de seiva que pulam para mais dois inimigos. Pesado: planta uma árvore viva que pulsa em área.', magic: true,
    combo: [
      { m: 1.0, gap: 0.26, anim: 'cast', dur: 0.48, fx: [{ t: 'proj', at: 0.42, bounce: 2, color: 0x8dff9a, shape: 'seed' }] },
      { m: 1.0, gap: 0.26, anim: 'cast', dur: 0.48, fx: [{ t: 'proj', at: 0.42, bounce: 2, color: 0x8dff9a, shape: 'seed' }] },
    ],
    heavy: { m: 0.65, hits: 4, cost: 15, anim: 'plant', dur: 0.8, fx: [{ t: 'field', at: 0.5, center: 'target', r: 3.5, dur: 2.6, ticks: 4, fx: 'tree', color: 0x8dff9a, range: 16 }] },
  },
  cristal: {
    name: 'Lanças de Cristal', desc: 'Lanças rápidas que atravessam todos os inimigos em linha. Pesado: explosão de cristais em todas as direções.', magic: true,
    combo: [
      { m: 1.05, gap: 0.26, anim: 'cast', dur: 0.46, fx: [{ t: 'proj', at: 0.42, shape: 'shard', pierce: 1, speed: 34, color: 0xd38cff, noHome: 1 }] },
      { m: 1.05, gap: 0.26, anim: 'cast', dur: 0.46, fx: [{ t: 'proj', at: 0.42, shape: 'shard', pierce: 1, speed: 34, color: 0xd38cff, noHome: 1 }] },
      { m: 0.85, gap: 0.3, anim: 'bigcast', dur: 0.6, fx: [{ t: 'proj', at: 0.5, n: 3, spread: 0.2, shape: 'shard', pierce: 1, speed: 34, color: 0xd38cff, noHome: 1 }] },
    ],
    heavy: { m: 1.5, hits: 2, cost: 15, anim: 'raise', dur: 0.85, windup: 0.4, fx: [{ t: 'proj', at: 0.5, n: 12, radial: 1, shape: 'shard', pierce: 1, speed: 24, color: 0xd38cff, life: 0.7, cap: 2 }] },
  },
  raizes: {
    name: 'Espinhos da Terra', desc: 'Sem projéteis: espinhos brotam direto embaixo do alvo. O terceiro golpe abre uma trilha de espinhos. Pesado: raízes prendem os inimigos.', magic: true,
    combo: [
      { m: 1.1, gap: 0.28, st: { slow: 1.5 }, anim: 'cast', dur: 0.5, fx: [{ t: 'spikes', at: 0.45, center: 'target', n: 1, r: 1.5, fx: 'thorn', delay: 0.15, range: 18 }] },
      { m: 1.1, gap: 0.28, st: { slow: 1.5 }, anim: 'cast', dur: 0.5, fx: [{ t: 'spikes', at: 0.45, center: 'target', n: 1, r: 1.5, fx: 'thorn', delay: 0.15, range: 18 }] },
      { m: 1.0, gap: 0.32, anim: 'plant', dur: 0.62, fx: [{ t: 'spikes', at: 0.5, n: 6, step: 1.9, start: 1.8, r: 1.3, every: 0.06, fx: 'thorn' }] },
    ],
    heavy: { m: 0.8, hits: 3, cost: 15, st: { freeze: 1.6 }, anim: 'raise', dur: 0.8, windup: 0.4, fx: [{ t: 'field', at: 0.5, center: 'target', r: 4.5, dur: 2.4, ticks: 3, fx: 'roots', color: 0x7dff6a, range: 18 }] },
  },
  nevasca: {
    name: 'Nevasca', desc: 'Sopro gélido em cone; o terceiro golpe ergue o cajado e a neve explode em volta. Pesado: uma nevasca segue você, castigando tudo ao redor e congelando no fim.', magic: true,
    combo: [
      { m: 1.0, gap: 0.28, st: { slow: 2 }, anim: 'channel', dur: 0.5, fx: [{ t: 'melee', at: 0.45, range: 6, arc: 1.2, frost: 1, color: 0xcff4ff }] },
      { m: 1.0, gap: 0.28, st: { slow: 2 }, anim: 'channel', dur: 0.5, fx: [{ t: 'melee', at: 0.45, range: 6, arc: 1.2, frost: 1, color: 0xcff4ff }] },
      { m: 1.0, gap: 0.32, st: { slow: 3 }, anim: 'raise', dur: 0.7, windup: 0.4, fx: [{ t: 'nova', at: 0.5, r: 4.5, fx: 'ice', color: 0xcff4ff, knock: 2 }] },
    ],
    heavy: { m: 0.5, hits: 6, cost: 18, st: { slow: 2 }, anim: 'raise', dur: 0.8, windup: 0.4, fx: [{ t: 'field', at: 0.5, r: 5.5, dur: 3, ticks: 6, follow: 1, fx: 'snow', color: 0xeaf8ff, last: { freeze: 1.5 } }] },
  },
  brasas: {
    name: 'Lança-chamas', desc: 'Um jato de fogo contínuo à frente (vários acertos). O terceiro golpe é uma bola que explode. Pesado: muralha de fogo.', magic: true,
    combo: [
      { m: 0.42, hits: 3, gap: 0.3, st: { burn: 3 }, anim: 'channel', dur: 0.6, move: 0.5, fx: [{ t: 'flurry', at: 0.25, to: 0.85, n: 3, range: 6.5, arc: 0.9, flame: 1, color: 0xff7a2a }] },
      { m: 0.42, hits: 3, gap: 0.3, st: { burn: 3 }, anim: 'channel', dur: 0.6, move: 0.5, fx: [{ t: 'flurry', at: 0.25, to: 0.85, n: 3, range: 6.5, arc: 0.9, flame: 1, color: 0xff7a2a }] },
      { m: 1.3, gap: 0.32, anim: 'bigcast', dur: 0.62, fx: [{ t: 'proj', at: 0.5, size: 1.6, aoe: 3, knock: 3, color: 0xff7a2a }] },
    ],
    heavy: { m: 0.5, hits: 5, cost: 16, st: { burn: 4 }, anim: 'plant', dur: 0.8, fx: [{ t: 'field', at: 0.5, center: 'front', dist: 5, r: 1.6, len: 9, shape: 'wall', dur: 3, ticks: 5, fx: 'fire', color: 0xff6a2a }] },
  },
  vulcao: {
    name: 'Meteoro', desc: 'Chama um meteoro que cai em cima do alvo. Pesado: chuva de meteoros em volta dele.', magic: true,
    combo: [
      { m: 1.4, gap: 0.34, st: { burn: 3 }, anim: 'raise', dur: 0.6, windup: 0.35, fx: [{ t: 'meteor', at: 0.45, n: 1, r: 2.6, delay: 0.45, fx: 'fire', color: 0xff8a3d, range: 22 }] },
      { m: 1.4, gap: 0.34, st: { burn: 3 }, anim: 'raise', dur: 0.6, windup: 0.35, fx: [{ t: 'meteor', at: 0.45, n: 1, r: 2.6, delay: 0.45, fx: 'fire', color: 0xff8a3d, range: 22 }] },
    ],
    heavy: { m: 0.9, hits: 3, cost: 18, st: { burn: 4 }, anim: 'raise', dur: 0.9, windup: 0.4, fx: [{ t: 'meteor', at: 0.5, n: 6, r: 2.2, spread: 4.5, every: 0.25, delay: 0.5, fx: 'fire', color: 0xff8a3d, range: 22, cap: 3 }] },
  },
  lumen: {
    name: 'Raio de Lúmen', desc: 'Um raio de luz instantâneo atravessa tudo em linha. Pesado: um pequeno sol surge sobre o alvo e pulsa.', magic: true,
    combo: [
      { m: 1.1, gap: 0.28, anim: 'channel', dur: 0.5, fx: [{ t: 'beam', at: 0.45, len: 18, w: 0.9, color: 0xffe08a }] },
      { m: 1.1, gap: 0.28, anim: 'channel', dur: 0.5, fx: [{ t: 'beam', at: 0.45, len: 18, w: 0.9, color: 0xffe08a }] },
    ],
    heavy: { m: 0.6, hits: 5, cost: 17, anim: 'raise', dur: 0.8, windup: 0.4, fx: [{ t: 'field', at: 0.5, center: 'target', r: 3.8, dur: 3, ticks: 5, fx: 'sun', color: 0xffe08a, range: 20 }] },
  },
  estelar: {
    name: 'Chuva Estelar', desc: 'Três estrelas caem em volta do alvo. Pesado: um cometa gelado atravessa a linha inteira e explode no fim.', magic: true,
    combo: [
      { m: 0.45, hits: 3, gap: 0.3, st: { slow: 1.5 }, anim: 'cast', dur: 0.55, fx: [{ t: 'meteor', at: 0.45, n: 3, r: 1.6, spread: 1.6, every: 0.08, delay: 0.3, fx: 'star', color: 0xbfd8ff, range: 22, cap: 3 }] },
      { m: 0.45, hits: 3, gap: 0.3, st: { slow: 1.5 }, anim: 'cast', dur: 0.55, fx: [{ t: 'meteor', at: 0.45, n: 3, r: 1.6, spread: 1.6, every: 0.08, delay: 0.3, fx: 'star', color: 0xbfd8ff, range: 22, cap: 3 }] },
    ],
    heavy: { m: 1.6, hits: 2, cost: 17, st: { freeze: 1 }, anim: 'bigcast', dur: 0.85, fx: [{ t: 'proj', at: 0.5, size: 2, pierce: 1, speed: 18, life: 1.1, endAoe: 3, color: 0xbfd8ff, shape: 'comet', noHome: 1, cap: 2 }] },
  },
  grimorio: {
    name: 'Mísseis Arcanos', desc: 'Rajadas de quatro mísseis que fazem curvas até o alvo. Pesado: páginas encantadas giram em volta de você cortando tudo.', magic: true,
    combo: [
      { m: 0.34, hits: 4, gap: 0.3, anim: 'book', dur: 0.55, fx: [{ t: 'proj', at: 0.4, n: 4, spread: 0.9, shape: 'missile', homing: 1, curve: 1, speed: 18, color: 0xd0b0ff, size: 0.6, cap: 4 }] },
      { m: 0.34, hits: 4, gap: 0.3, anim: 'book', dur: 0.55, fx: [{ t: 'proj', at: 0.4, n: 4, spread: 0.9, shape: 'missile', homing: 1, curve: 1, speed: 18, color: 0xd0b0ff, size: 0.6, cap: 4 }] },
    ],
    heavy: { m: 0.55, hits: 6, cost: 17, anim: 'raise', dur: 0.8, windup: 0.4, fx: [{ t: 'field', at: 0.5, r: 3.4, dur: 3, ticks: 6, follow: 1, fx: 'pages', color: 0xd0b0ff }] },
  },
  tempestade: {
    name: 'Tempestade', desc: 'Relâmpagos que saltam entre até quatro inimigos. Pesado: um tornado anda à frente puxando os inimigos.', magic: true,
    combo: [
      { m: 0.95, gap: 0.28, anim: 'cast', dur: 0.5, fx: [{ t: 'chain', at: 0.45, n: 4, range: 9, first: 20, color: 0xbfe6ff }] },
      { m: 0.95, gap: 0.28, anim: 'cast', dur: 0.5, fx: [{ t: 'chain', at: 0.45, n: 4, range: 9, first: 20, color: 0xbfe6ff }] },
    ],
    heavy: { m: 0.5, hits: 6, cost: 17, anim: 'bigcast', dur: 0.8, fx: [{ t: 'field', at: 0.5, center: 'front', dist: 2.5, r: 2.6, dur: 3, ticks: 6, fx: 'tornado', color: 0xcfe8ff, pull: 1, drift: 4 }] },
  },
  vazio: {
    name: 'Gravidade', desc: 'Projéteis do vazio, lentos e perfurantes, que deixam lento. Pesado: um buraco negro puxa os inimigos e implode.', magic: true,
    combo: [
      { m: 1.2, gap: 0.32, st: { slow: 2 }, anim: 'cast', dur: 0.55, fx: [{ t: 'proj', at: 0.45, size: 1.5, pierce: 1, speed: 13, life: 1.8, color: 0x8a4dff, shape: 'void', noHome: 1 }] },
      { m: 1.2, gap: 0.32, st: { slow: 2 }, anim: 'cast', dur: 0.55, fx: [{ t: 'proj', at: 0.45, size: 1.5, pierce: 1, speed: 13, life: 1.8, color: 0x8a4dff, shape: 'void', noHome: 1 }] },
    ],
    heavy: { m: 0.55, hits: 7, cost: 18, anim: 'raise', dur: 0.85, windup: 0.4, fx: [{ t: 'field', at: 0.5, center: 'target', r: 4.2, dur: 2.8, ticks: 6, fx: 'void', color: 0x8a4dff, pull: 1, range: 18, last: { m: 2.2 } }] },
  },
};

// Qual kit cada arma usa (armas sem entrada usam o clássico do tipo: sword/axe/staff)
export const WEAPON_KIT = {
  espada_ferro: 'guardiao', lamina_aurora: 'aurora', florete_vento: 'florete', montante_brumas: 'montante',
  lamina_runica: 'runica', espada_obsidiana: 'obsidiana', presa_ignarok: 'ignarok', espada_eryndor: 'eryndor',
  lamina_prismatica: 'prisma', alvorada_aurelion: 'alvorada', adagas_gemeas: 'adagas', lanca_mares: 'lanca',
  katana_lua: 'iai', leques_vendaval: 'leque',
  machado_guerra: 'guerra', machado_titan: 'titan', machado_batalha: 'batalha', machado_geada: 'geada',
  cutelo_vulcanico: 'cutelo', machado_magma: 'magma_axe', machado_sentinela: 'sentinela', machado_ancestral: 'ancestral',
  martelo_trovao: 'trovao', foice_sombria: 'foice', mangual_estrela: 'mangual',
  cajado_carvalho: 'carvalho', cajado_cristal: 'cristal', cajado_raizes: 'raizes', cajado_geada: 'nevasca',
  cajado_brasas: 'brasas', cetro_vulcao: 'vulcao', cajado_lumen: 'lumen', cajado_estelar: 'estelar',
  grimorio_eterno: 'grimorio', cajado_tempestade: 'tempestade', orbe_vazio: 'vazio',
};

// ---------------------------------------------------------------- normalização (cliente e servidor)
// Preenche os valores padrão e calcula 'win' (janela de acertos) e o total de acertos de cada golpe.
function evSpan(e) {
  // quanto tempo (s) depois do evento ele ainda pode acertar
  switch (e.t) {
    case 'field': return (e.dur || 2) + 0.4;
    case 'boom': return (2 * (e.dist || 10)) / (e.speed || 20) + 0.6;
    case 'proj': return (e.life || 1.4) + 0.3;
    case 'meteor': return (e.delay || 0.4) + (e.n || 1) * (e.every || 0.2) + 0.5;
    case 'spikes': return (e.delay || 0) + (e.n || 1) * (e.every || 0.06) + 0.4;
    case 'melee': return (e.delayHit || 0) + 0.2;
    case 'dash': return (e.delayed || 0) + 0.3;
    case 'wave': return (e.len || 10) / (e.speed || 22) + 0.3;
    case 'orbit': return 1.2;
    default: return 0.3;
  }
}
// Acertos máximos que UM evento pode dar no MESMO inimigo (o servidor confere evento por evento)
export function evHits(e) {
  if (!e || e.fxOnly || e.t === 'glow') return 0;
  if (e.cap) return e.cap;
  switch (e.t) {
    case 'flurry': return e.n || 1;
    case 'field': return e.ticks || 1;
    case 'dash': return e.hits || 1;
    case 'boom': return 2; // ida e volta
    case 'orbit': return e.fire ? (e.n || 1) : 0;
    case 'proj': return e.bounce ? 1 : 1;
    default: return 1;
  }
}
function norm(mv) {
  mv.dur = mv.dur || 0.5;
  mv.fx = mv.fx || [];
  mv.fx.forEach((e) => { e.eh = evHits(e); });
  mv.hits = Math.max(1, mv.fx.reduce((a, e) => a + e.eh, 0)); // total por inimigo neste golpe
  mv.win = Math.max(2.5, mv.dur * 1.25 + Math.max(0, ...mv.fx.map(evSpan)) + 0.6);
  return mv;
}
Object.assign(KITS, ELEM_KITS, ARSENAL_KITS); // 4.5: as 50 armas do Arsenal Lendário
for (const K of Object.values(KITS)) { K.combo.forEach(norm); norm(K.heavy); }
// 4.1: golpes das habilidades secretas e da Tinta Branca (mesma conferência por evento)
for (const S of Object.values(SECRET_SKILLS)) norm(S.mv);
norm(INK_MOVE);
export const normMove = norm;

export const kitIdOf = (itemDef) => (itemDef && KITS[itemDef.kit] ? itemDef.kit : itemDef && KITS[itemDef.wtype] ? itemDef.wtype : 'none');
export const kitOf = (itemDef) => KITS[kitIdOf(itemDef)];
