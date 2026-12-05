// content/elemental.js — Armas Elementais com Condição Oculta + Pincel dos Sonhos (Atualização 4.1).
// Dados puros: importados por kits.js (estilos de luta), data.js (itens/lojas), rules.js e eco.js.
//
// ARMAS ELEMENTAIS: cinco armas normais (lojas, criaturas, baús) que acompanham o nível de quem usa
// e nascem com raridade aleatória. Uma pequena parte delas nasce com uma CONDIÇÃO OCULTA que ninguém
// vê — nem o navegador: o servidor decide por um segredo próprio (HMAC do identificador da peça).
// Cada abate feito com a arma soma pontos de maestria (gravados na própria peça). Ao atingir
// MASTERY.reveal pontos, uma arma com a condição desperta; depois disso, cada habilidade secreta
// libera ao alcançar o seu limiar (bem alto). Armas sem a condição apenas contam os abates.
//
// PINCEL DOS SONHOS: arma mágica com 3 habilidades fixas (não entram na barra comum):
//   Desenhar (a pintura do jogador vira ataque), Traço Vivo (reta = parede de chamas; círculo = cura)
//   e Tinta Branca (cega jogadores por 3 s; paralisa criaturas por 1,5 s).

const M = (at, range, arc, o = {}) => ({ t: 'melee', at, range, arc, ...o });

// ---------------------------------------------------------------- maestria
export const MASTERY = {
  hiddenChance: 0.03,          // 3%: chance de uma arma elemental nascer com a condição oculta
  reveal: 150,                 // pontos para a condição despertar (só nas armas que a têm)
  tiers: [1500, 5000, 12000],  // pontos para cada habilidade secreta (I, II, III)
  // pontos por abate (criaturas muito abaixo do seu nível não contam)
  points: { normal: 1, elite: 5, boss: 20, worldBoss: 40 }, minLvlGap: 8,
};
export const masteryTier = (mx) => MASTERY.tiers.filter((n) => (mx || 0) >= n).length;

// ---------------------------------------------------------------- itens
// lvscale: o dano e os atributos acompanham o nível de quem usa (referência no nível 40)
const W = (o) => ({ type: 'weapon', lvscale: true, elem: true, rarity: 'comum', lvl: 5, price: 1800, ...o });
export const ELEM_ITEMS = {
  adagas_gelo: W({ name: 'Adagas de Gelo', wtype: 'sword', model: 'icedaggers', kit: 'geada_gemea', element: 'gelo', dmg: 66, spd: 1.25, reach: 0.9, color: 0xbff2ff, glowColor: 0x9fe8ff, stats: { agi: 3, pre: 1 },
    desc: 'Duas lâminas de gelo que nunca derretem. Cortes rapidíssimos que deixam o alvo lento.' }),
  escudo_trovoada: W({ name: 'Escudo Trovoada', wtype: 'axe', model: 'stormshield', kit: 'trovoada', element: 'arcano', dmg: 74, spd: 0.95, reach: 0.95, color: 0x5a6a8a, glowColor: 0xbfd8ff, stats: { vit: 3, for: 1 },
    desc: 'Um escudo que guarda uma tempestade. Cada pancada solta faíscas que saltam entre os inimigos.' }),
  luvas_fogo: W({ name: 'Luvas de Fogo', wtype: 'sword', model: 'firegloves', kit: 'fornalha', element: 'fogo', dmg: 62, spd: 1.3, reach: 0.8, color: 0x8a2a1a, glowColor: 0xff7a2a, stats: { for: 2, agi: 2 },
    desc: 'Socos que queimam. Sequências longas e um soco-cometa que atravessa a linha inimiga.' }),
  tridente_mares: W({ name: 'Tridente dos Mares', wtype: 'sword', model: 'trident', kit: 'mares', dmg: 76, spd: 0.95, reach: 1.25, color: 0x3fb8d8, glowColor: 0x6fd3ff, stats: { for: 2, agi: 1, esp: 1 },
    desc: 'Estocadas de longo alcance que encharcam (deixam lento). O pesado arremessa o tridente e ele volta.' }),
  maca_terra: W({ name: 'Maça da Terra', wtype: 'axe', model: 'earthmace', kit: 'terra_maca', element: 'terra', dmg: 84, spd: 0.85, reach: 1.05, color: 0x7a5a3a, glowColor: 0xd9b07a, stats: { for: 3, vit: 1 },
    desc: 'Cada pancada faz o chão tremer. O pesado ergue uma fileira de rochas à frente.' }),
  pincel_sonhos: { name: 'Pincel dos Sonhos', type: 'weapon', wtype: 'staff', model: 'brush', kit: 'pincel', brush: true, lvscale: true, dmg: 58, rarity: 'raro', lvl: 6, price: 2600, color: 0xf2e6c8, glowColor: 0xff7ad9, stats: { int: 2, esp: 1, pre: 1 },
    desc: 'O que você pinta ganha vida. Três habilidades próprias que não podem ser trocadas: Desenhar, Traço Vivo e Tinta Branca.' },
};
export const ELEM_IDS = ['adagas_gelo', 'escudo_trovoada', 'luvas_fogo', 'tridente_mares', 'maca_terra'];
// raridade sorteada quando a peça nasce (lojas, quedas, baús)
export const ELEM_RARITY_ROLL = [['lendario', 0.02], ['epico', 0.08], ['raro', 0.22], ['incomum', 0.5]];

// ---------------------------------------------------------------- estilos de luta (kits)
export const ELEM_KITS = {
  geada_gemea: {
    name: 'Geada Gêmea', desc: 'Cortes alternados que deixam o alvo lento. Pesado: salta para trás e lança um leque de facas de gelo que congelam.',
    combo: [
      { m: 0.6, gap: 0.12, anim: 'twinR', dur: 0.22, lunge: 3, fx: [M(0.5, 2.5, 2.0, { slash: 1, short: 1, color: 0xbff2ff })] },
      { m: 0.6, gap: 0.12, anim: 'twinL', dur: 0.22, lunge: 3, fx: [M(0.5, 2.5, 2.0, { slash: 1, rev: 1, short: 1, color: 0xbff2ff })] },
      { m: 1.0, gap: 0.22, anim: 'twinX', dur: 0.4, lunge: 4, st: { slow: 2 }, fx: [M(0.45, 2.8, 2.4, { slash: 1, knock: 2, color: 0x9fe8ff })] },
    ],
    heavy: { m: 0.9, hits: 2, cost: 13, anim: 'throw2', dur: 0.6, lunge: -9, lf: 0.0, lt: 0.35, force: 1, st: { freeze: 0.8 }, fx: [{ t: 'proj', at: 0.4, n: 5, spread: 0.16, shape: 'shard', speed: 30, color: 0xbff2ff, pierce: 1, cap: 2 }] },
  },
  trovoada: {
    name: 'Bastião da Trovoada', desc: 'Pancadas de escudo que empurram e soltam faíscas em cadeia. Pesado: ergue o escudo e solta um trovão em volta que atordoa.',
    combo: [
      { m: 1.1, hits: 2, gap: 0.34, anim: 'thrust', dur: 0.5, lunge: 4, fx: [M(0.45, 2.8, 1.8, { knock: 4, color: 0xbfd8ff }), { t: 'chain', at: 0.5, n: 2, range: 7, color: 0xbfd8ff, m: 0.35 }] },
      { m: 1.4, hits: 2, gap: 0.4, anim: 'slam', dur: 0.72, windup: 0.4, strike: 0.58, lunge: 2, fx: [M(0.52, 3.0, 2.2, { knock: 4, color: 0xbfd8ff }), { t: 'chain', at: 0.55, n: 3, range: 8, color: 0xbfd8ff, m: 0.35 }] },
    ],
    heavy: { m: 1.6, hits: 1, cost: 16, st: { stun: 0.9 }, anim: 'raise', dur: 0.9, windup: 0.35, fx: [{ t: 'nova', at: 0.5, r: 4.2, fx: 'arcane', color: 0xbfd8ff, knock: 5 }] },
  },
  fornalha: {
    name: 'Punhos da Fornalha', desc: 'Rajadas de socos em chamas e um gancho que queima. Pesado: Soco-Cometa, avança atravessando os inimigos.',
    combo: [
      { m: 0.5, gap: 0.14, anim: 'flurry', dur: 0.34, lunge: 2, fx: [{ t: 'flurry', at: 0.1, to: 0.9, n: 3, range: 2.6, arc: 1.4, color: 0xff7a2a }] },
      { m: 0.5, gap: 0.14, anim: 'flurry', dur: 0.34, lunge: 2, fx: [{ t: 'flurry', at: 0.1, to: 0.9, n: 3, range: 2.6, arc: 1.4, color: 0xffb347 }] },
      { m: 1.3, gap: 0.3, anim: 'thrust', dur: 0.48, lunge: 5, st: { burn: 3 }, fx: [M(0.45, 2.9, 1.6, { knock: 4, color: 0xff7a2a })] },
    ],
    heavy: { m: 1.0, hits: 3, cost: 15, anim: 'dash', dur: 0.7, lunge: 14, lf: 0.1, lt: 0.8, force: 1, fx: [{ t: 'dash', at: 0.1, to: 0.8, r: 2.0, hits: 2, every: 0.2, color: 0xff6a2a }, { t: 'nova', at: 0.82, r: 3, fx: 'fire', color: 0xff6a2a, knock: 4 }] },
  },
  mares: {
    name: 'Arpão das Marés', desc: 'Estocadas longas que encharcam (lentidão) e um giro da haste. Pesado: arremessa o tridente, que volta para a mão.',
    combo: [
      { m: 1.15, gap: 0.3, anim: 'spear', dur: 0.5, lunge: 3, st: { slow: 1.5 }, fx: [M(0.45, 4.8, 0.8, { pierce: 1, wind: 1, color: 0x6fd3ff })] },
      { m: 1.15, gap: 0.3, anim: 'spear', dur: 0.5, lunge: 3, st: { slow: 1.5 }, fx: [M(0.45, 4.8, 0.8, { pierce: 1, wind: 1, color: 0x6fd3ff })] },
      { m: 1.3, gap: 0.34, anim: 'spin', dur: 0.62, windup: 0.2, fx: [M(0.55, 4.2, 7, { knock: 4, ring: 1, color: 0x6fd3ff })] },
    ],
    heavy: { m: 1.5, hits: 2, cost: 15, anim: 'throw', dur: 0.6, fx: [{ t: 'boom', at: 0.45, dist: 13, speed: 24, shape: 'axe', hide: 1, color: 0x6fd3ff }] },
  },
  terra_maca: {
    name: 'Martelo da Montanha', desc: 'Pancadas lentas que fazem o chão tremer em volta do alvo. Pesado: ergue uma fileira de rochas à frente.',
    combo: [
      { m: 1.3, gap: 0.42, anim: 'overhead', dur: 0.78, windup: 0.42, strike: 0.58, lunge: 2.5, fx: [M(0.52, 3.2, 1.8, { knock: 4, color: 0xd9b07a }), { t: 'nova', at: 0.56, center: 'front', dist: 2, r: 2.2, fx: 'quake', color: 0xd9b07a, m: 0.35 }] },
      { m: 1.5, gap: 0.45, anim: 'axeR', dur: 0.72, windup: 0.4, strike: 0.6, lunge: 2.5, fx: [M(0.48, 3.4, 2.7, { knock: 3, slash: 1, color: 0xd9b07a })] },
    ],
    heavy: { m: 1.0, hits: 1, cost: 17, st: { stun: 0.7 }, anim: 'slam', dur: 0.95, windup: 0.45, strike: 0.6, fx: [{ t: 'spikes', at: 0.6, n: 6, step: 1.9, start: 1.8, r: 1.4, every: 0.06, fx: 'lava', color: 0xd9b07a }] },
  },
  pincel: {
    name: 'Pinceladas', desc: 'Respingos de tinta mágica que voam até o alvo. Pesado: uma grande mancha de tinta explode à frente.', magic: true,
    combo: [
      { m: 0.9, gap: 0.24, anim: 'slashR', dur: 0.4, fx: [{ t: 'proj', at: 0.45, shape: 'seed', color: 0xff7ad9, speed: 24 }] },
      { m: 0.9, gap: 0.24, anim: 'slashL', dur: 0.4, fx: [{ t: 'proj', at: 0.45, shape: 'seed', color: 0x7ad7ff, speed: 24 }] },
      { m: 0.7, gap: 0.3, anim: 'cast', dur: 0.55, fx: [{ t: 'proj', at: 0.5, n: 3, spread: 0.2, shape: 'seed', color: 0xffe07a, speed: 24 }] },
    ],
    heavy: { m: 2.2, hits: 1, cost: 14, anim: 'bigcast', dur: 0.8, fx: [{ t: 'nova', at: 0.55, center: 'target', r: 3.4, fx: 'arcane', color: 0xff7ad9, knock: 3, range: 18 }] },
  },
};

// ---------------------------------------------------------------- habilidades secretas (maestria)
// mv: mesmo formato de um golpe de kit (eventos fx). m = multiplicador por acerto; magic = escala com Int.
// tier: 1..3 (limiar em MASTERY.tiers). Teclas: Z, X e B (ou os botões ✦ na barra, também no celular).
const S = (weapon, tier, name, desc, cost, cd, mv) => ({ weapon, tier, name, desc, cost, cd, mv });
export const SECRET_SKILLS = {
  gelo_danca: S('adagas_gelo', 1, 'Dança do Inverno', 'Gira entre os inimigos com seis cortes; o último congela.', 30, 12,
    { m: 0.7, anim: 'flurry', dur: 0.9, el: 'gelo', st: { slow: 2 }, fx: [{ t: 'flurry', at: 0.1, to: 0.9, n: 6, range: 3.4, arc: 7, ring: 1, color: 0xbff2ff, last: { freeze: 1.4 } }] }),
  gelo_espelho: S('adagas_gelo', 2, 'Espelhos de Gelo', 'Dez lâminas de gelo saem em todas as direções e atravessam tudo.', 40, 16,
    { m: 0.8, anim: 'throw2', dur: 0.6, el: 'gelo', st: { slow: 3 }, fx: [{ t: 'proj', at: 0.4, n: 10, radial: 1, shape: 'shard', speed: 26, color: 0xbff2ff, pierce: 1, life: 0.9 }] }),
  gelo_coracao: S('adagas_gelo', 3, 'Coração da Nevasca', 'Uma nevasca segue você, puxa os inimigos e congela todos no fim.', 60, 30,
    { m: 0.45, anim: 'raise', dur: 0.8, el: 'gelo', fx: [{ t: 'field', at: 0.4, r: 6.5, dur: 4, ticks: 6, follow: 1, pull: 1, fx: 'snow', color: 0xeaf8ff, last: { freeze: 2.2, m: 1.4 } }] }),
  trov_bastiao: S('escudo_trovoada', 1, 'Investida do Bastião', 'Avança com o escudo erguido; quem for atingido fica atordoado.', 28, 11,
    { m: 1.4, anim: 'dash', dur: 0.6, lunge: 15, lf: 0.05, lt: 0.85, force: 1, el: 'arcano', st: { stun: 1.0 }, fx: [{ t: 'dash', at: 0.05, to: 0.85, r: 2.2, hits: 1, color: 0xbfd8ff }] }),
  trov_pararaios: S('escudo_trovoada', 2, 'Para-raios', 'Oito raios caem sobre os inimigos próximos.', 42, 17,
    { m: 0.9, anim: 'raise', dur: 1.0, windup: 0.3, el: 'arcano', st: { stun: 0.5 }, fx: [{ t: 'meteor', at: 0.35, n: 8, r: 1.8, every: 0.09, delay: 0.05, fx: 'bolt', color: 0xbfd8ff, pick: 'enemies', range: 11, cap: 2 }] }),
  trov_cativa: S('escudo_trovoada', 3, 'Tempestade Cativa', 'Prende uma tempestade em volta: raios a cada pulso e um trovão final.', 60, 30,
    { m: 0.5, anim: 'raise', dur: 0.8, el: 'arcano', fx: [{ t: 'field', at: 0.4, r: 6, dur: 4, ticks: 8, follow: 1, fx: 'void', color: 0xbfd8ff, last: { stun: 1.6, m: 1.5 } }, { t: 'chain', at: 0.5, n: 5, range: 12, color: 0xbfd8ff, m: 0.6 }] }),
  fogo_cem: S('luvas_fogo', 1, 'Cem Punhos Ardentes', 'Dez socos em sequência; cada um queima.', 30, 12,
    { m: 0.45, anim: 'flurry', dur: 1.0, el: 'fogo', st: { burn: 3 }, fx: [{ t: 'flurry', at: 0.05, to: 0.95, n: 10, range: 3.0, arc: 1.6, color: 0xff7a2a }] }),
  fogo_cometa: S('luvas_fogo', 2, 'Cometa Humano', 'Dispara como um cometa, atravessa tudo e explode no fim.', 42, 16,
    { m: 1.1, anim: 'dash', dur: 0.8, lunge: 20, lf: 0.05, lt: 0.8, force: 1, el: 'fogo', st: { burn: 4 }, fx: [{ t: 'dash', at: 0.05, to: 0.8, r: 2.4, hits: 1, color: 0xff6a2a }, { t: 'nova', at: 0.82, r: 4.5, fx: 'fire', color: 0xff6a2a, knock: 6, m: 1.6 }] }),
  fogo_vulcao: S('luvas_fogo', 3, 'Coração de Vulcão', 'Soca o chão: uma erupção em volta e meteoros caem por toda parte.', 62, 30,
    { m: 1.2, anim: 'slam', dur: 1.1, windup: 0.4, strike: 0.55, el: 'fogo', st: { burn: 4 }, fx: [{ t: 'nova', at: 0.55, r: 6.5, fx: 'fire', color: 0xff5a1f, knock: 5 }, { t: 'meteor', at: 0.6, n: 7, r: 2.2, every: 0.12, delay: 0.25, fx: 'geyser', color: 0xff5a1f, pick: 'enemies', range: 14, cap: 2, m: 0.8 }] }),
  mar_mare: S('tridente_mares', 1, 'Maré Crescente', 'Uma onda enorme avança e arrasta tudo para trás.', 28, 11,
    { m: 1.4, anim: 'overhead', dur: 0.8, windup: 0.4, strike: 0.58, st: { slow: 3 }, fx: [{ t: 'wave', at: 0.55, len: 18, color: 0x6fd3ff, size: 2.4, tilt: 1.3, knock: 8 }] }),
  mar_redemoinho: S('tridente_mares', 2, 'Redemoinho Abissal', 'Abre um redemoinho à frente que puxa e afoga os inimigos.', 42, 18,
    { m: 0.5, anim: 'bigcast', dur: 0.7, st: { slow: 3 }, fx: [{ t: 'field', at: 0.5, center: 'front', dist: 6, r: 4, dur: 3.2, ticks: 6, fx: 'tornado', color: 0x6fd3ff, pull: 1 }] }),
  mar_leviata: S('tridente_mares', 3, 'Fúria do Leviatã', 'Gêiseres explodem em linha e o tridente gira até o fim do caminho.', 62, 30,
    { m: 1.0, anim: 'raise', dur: 1.0, windup: 0.35, st: { slow: 4 }, fx: [{ t: 'spikes', at: 0.45, n: 9, step: 2, start: 2, r: 1.6, every: 0.06, fx: 'ice', color: 0x6fd3ff }, { t: 'boom', at: 0.5, dist: 18, speed: 22, shape: 'axe', hide: 1, color: 0x6fd3ff, m: 1.4 }] }),
  terra_abalo: S('maca_terra', 1, 'Abalo Sísmico', 'Golpe no chão que atordoa todos em volta.', 30, 12,
    { m: 1.5, anim: 'slam', dur: 0.85, windup: 0.45, strike: 0.6, el: 'terra', st: { stun: 1.4 }, fx: [{ t: 'nova', at: 0.6, r: 5, fx: 'quake', color: 0xd9b07a, knock: 4 }] }),
  terra_coluna: S('maca_terra', 2, 'Coluna de Rochas', 'Três fileiras de rochas sobem em leque à frente.', 42, 17,
    { m: 0.9, anim: 'slam', dur: 0.9, windup: 0.4, strike: 0.6, el: 'terra', st: { stun: 0.5 }, fx: [-0.4, 0, 0.4].map((ang) => ({ t: 'spikes', at: 0.6, n: 6, step: 1.9, start: 1.8, r: 1.4, every: 0.06, fx: 'lava', color: 0xd9b07a, ang })) }),
  terra_montanha: S('maca_terra', 3, 'Coração da Montanha', 'Rochas gigantes caem do céu sobre os inimigos e o chão treme sem parar.', 64, 30,
    { m: 1.1, anim: 'raise', dur: 1.1, windup: 0.4, el: 'terra', st: { stun: 0.6 }, fx: [{ t: 'meteor', at: 0.4, n: 9, r: 2.2, every: 0.12, delay: 0.3, fx: 'iron', color: 0xd9b07a, pick: 'enemies', range: 14, cap: 2 }, { t: 'field', at: 0.45, r: 6, dur: 3, ticks: 5, follow: 1, fx: 'thorn', color: 0xd9b07a, m: 0.35 }] }),
};
export const SECRET_KEYS = ['Z', 'X', 'B'];
export const secretsOf = (weaponId) => Object.entries(SECRET_SKILLS).filter(([, s]) => s.weapon === weaponId).sort((a, b) => a[1].tier - b[1].tier).map(([id]) => id);

// ---------------------------------------------------------------- Pincel dos Sonhos
export const BRUSH = {
  // habilidade 1 (Desenhar): limites decididos pelo servidor
  statuses: { nenhum: null, queimadura: 'burn', veneno: 'poison', congelamento: 'freeze', lentidao: 'slow', choque: 'stun', sangramento: 'bleed' },
  statusEl: { queimadura: 'fogo', veneno: 'natureza', congelamento: 'gelo', lentidao: 'gelo', choque: 'arcano', sangramento: 'fisico', nenhum: 'fisico' },
  statusDur: { burn: 3, poison: 5, freeze: 1.2, slow: 3, stun: 0.6 },
  // dano máximo por acerto conforme o atributo principal escolhido (com o seu valor total)
  maxDmg: (attr, level) => Math.round(14 + attr * 2.6 + (level || 1) * 0.8),
  punish: { hpFrac: 0.25, lockMs: 60000 },
  img: { size: 160, maxChars: 90000 },
  textMax: 220,
  // habilidade 2 (Traço Vivo) e 3 (Tinta Branca)
  trail: { secs: 3, wallSecs: 3, wallTicks: 4, heal: 0.10, cost: 25, cd: 9 },
  ink: { cost: 18, cd: 7, blind: 3, paralyze: 1.5, range: 22, blindImmune: 8 },
  draw: { cost: 0, cdMin: 4, cdMax: 30 },
};
export const BRUSH_SKILLS = {
  pincel_desenho: { name: 'Desenhar', key: 1, desc: 'Abre a tela de pintura. O que você pintar e descrever vira a sua habilidade até trocar de arma.' },
  pincel_traco: { name: 'Traço Vivo', key: 2, desc: 'Por 3 s você deixa uma linha de tinta ao andar. Reta: parede de chamas por 3 s. Círculo: um raio de luz cura 10% da sua vida.' },
  pincel_tinta: { name: 'Tinta Branca', key: 3, desc: 'Atira tinta branca: jogadores ficam cegos por 3 s; criaturas ficam paralisadas por 1,5 s.' },
};
// Tinta Branca como golpe (servidor confere os acertos como qualquer evento)
export const INK_MOVE = { m: 0.35, anim: 'throw', dur: 0.45, magic: true, st: { stun: 1.5 }, fx: [{ t: 'proj', at: 0.45, shape: 'seed', color: 0xffffff, speed: 32, size: 1.4, life: 0.75, ink: 1, noHome: 0 }] };
// Parede de chamas do Traço Vivo (o servidor posiciona e confere)
export const TRAIL_WALL = (len, m) => ({ m, anim: 'cast', dur: 0.3, magic: true, el: 'fogo', st: { burn: 3 }, fx: [{ t: 'field', at: 0, r: 1.1, len, dur: BRUSH.trail.wallSecs, ticks: BRUSH.trail.wallTicks, fx: 'fire', shape: 'wall', color: 0xff6a2a }] });

// Reconhece o desenho do Traço Vivo a partir das posições do jogador (cliente e servidor usam a MESMA regra).
// pts: [[x, z], ...] em ordem. Devolve { kind: 'line'|'circle'|null, len, cx, cz, ang }
export function classifyTrail(pts) {
  const P = (pts || []).filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]));
  if (P.length < 6) return { kind: null };
  let path = 0; for (let i = 1; i < P.length; i++) path += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  if (path < 4) return { kind: null };
  const cx = P.reduce((a, p) => a + p[0], 0) / P.length, cz = P.reduce((a, p) => a + p[1], 0) / P.length;
  // análise de componentes principais: quão "alongado" é o traço
  let sxx = 0, szz = 0, sxz = 0; for (const [x, z] of P) { sxx += (x - cx) ** 2; szz += (z - cz) ** 2; sxz += (x - cx) * (z - cz); }
  const tr = sxx + szz, det = sxx * szz - sxz * sxz, disc = Math.sqrt(Math.max(0, tr * tr / 4 - det));
  const l1 = tr / 2 + disc, l2 = Math.max(0, tr / 2 - disc);
  const chord = Math.hypot(P[P.length - 1][0] - P[0][0], P[P.length - 1][1] - P[0][1]);
  // reta: quase nenhuma largura e o caminho é praticamente o segmento entre as pontas
  if (l2 / (l1 || 1) < 0.02 && chord / path > 0.9 && chord >= 4) {
    return { kind: 'line', len: Math.min(18, chord), cx: (P[0][0] + P[P.length - 1][0]) / 2, cz: (P[0][1] + P[P.length - 1][1]) / 2, ang: Math.atan2(P[P.length - 1][0] - P[0][0], P[P.length - 1][1] - P[0][1]) };
  }
  // círculo: pontas se encontram, o traço dá a volta inteira e a distância ao centro é parecida
  const rs = P.map(([x, z]) => Math.hypot(x - cx, z - cz)), rm = rs.reduce((a, b) => a + b, 0) / rs.length;
  const rsd = Math.sqrt(rs.reduce((a, r) => a + (r - rm) ** 2, 0) / rs.length);
  let turn = 0; for (let i = 1; i < P.length; i++) { const a0 = Math.atan2(P[i - 1][0] - cx, P[i - 1][1] - cz), a1 = Math.atan2(P[i][0] - cx, P[i][1] - cz); let d = a1 - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; turn += d; }
  if (rm >= 1.2 && chord < Math.max(1.8, rm * 0.9) && Math.abs(turn) > Math.PI * 1.6 && rsd / rm < 0.35) return { kind: 'circle', len: path, cx, cz, r: rm };
  return { kind: null };
}
