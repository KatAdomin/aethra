// heroHolds.js — 4.10: jeito de SEGURAR cada arma (parada, andando e correndo), uma pose para cada modelo de arma.
// Só os braços entram (o resto do corpo continua vindo da respiração/caminhada/corrida do modelo):
//   mask 'R' = braço direito, 'L' = esquerdo, 'RL' = os dois. O braço fora da máscara balança normal ao andar.
// Mesmos eixos das outras animações (js/heroAnims.js): braço X− = levanta para a frente, Z− = abre o braço direito
// (Z+ abre o esquerdo), antebraço X− = dobra o cotovelo. Mão "absoluta" [desce, vira para a esquerda dela, gira]:
// [0,0,0] = ponta da arma para a frente, desce 90 = ponta para baixo, desce −90 = ponta para cima, 180 = para trás.
// lhIK = ponto da arma (na mão direita) onde a mão esquerda apoia (armas de duas mãos).
// Cada pose tem uma "respiração" (sobe e desce devagar); 'swing' troca por um balanço próprio (incensário, funda...).
import { pose } from '../heroAnims.js';

const V = (x) => (Array.isArray(x) ? x : [x, 0, 0]);
const add = (a, b) => [a[0] + (b[0] || 0), a[1] + (b[1] || 0), a[2] + (b[2] || 0)];
// R/L = [braço, antebraço, mão(absoluta)] ; sh = ombro
function arms(o) {
  const p = {};
  if (o.R) { p.rarm = V(o.R[0]); p.rfore = V(o.R[1]); if (o.R[2]) p.rhand = V(o.R[2]); if (o.R[3]) p.rsh = V(o.R[3]); }
  if (o.L) { p.larm = V(o.L[0]); p.lfore = V(o.L[1]); if (o.L[2]) p.lhand = V(o.L[2]); if (o.L[3]) p.lsh = V(o.L[3]); }
  return p;
}
function hold(label, o) {
  const P = arms(o), b = o.b ?? 1;
  // meio do ciclo: respira (braços sobem um pouco e o cotovelo dobra um pouco mais) ou o balanço próprio
  const M = {};
  for (const k in P) {
    const d = o.swing?.[k] || (k === 'rarm' || k === 'larm' ? [-2.5 * b, 0, 0] : k === 'rfore' || k === 'lfore' ? [-3 * b, 0, 0] : k === 'rhand' || k === 'lhand' ? [1.5 * b, 0, 0] : [0, 0, 0]);
    M[k] = add(P[k], d);
  }
  const abs = ['rhand', 'lhand'].filter((k) => P[k]);
  const mask = o.mask || (o.L ? 'RL' : 'R');
  const keys = o.keys3 ? [[0, pose(P)], [0.25, pose(M)], [0.5, pose(P)], [0.75, pose(arms(o.keys3))], [1, pose(P)]] : [[0, pose(P)], [0.5, pose(M)], [1, pose(P)]];
  return { label: 'Segurar: ' + label, family: 'porte', dur: o.dur ?? 2.6, loop: true, abs, mask, lhIK: o.lhIK, noLag: true, keys };
}

// ---------------------------------------------------------------- uma pose por modelo de arma
const H = {
  // ESPADAS E LÂMINAS DE UMA MÃO
  sword: hold('espada (guarda baixa)', { R: [[-14, 0, -12], -48, [38, 8, 0]] }),
  rapier: hold('florete (esgrimista)', { R: [[-32, -8, -12], -38, [-8, 10, 0]], L: [[16, 0, 46], -104, null], b: 0.8 }),
  runeblade: hold('lâmina rúnica (de pé à frente)', { R: [[-26, 0, -12], -96, [-84, 0, 90]], L: [[-18, 0, 10], -80, null] }),
  katana: hold('katana (ponta para trás)', { R: [[2, 0, -16], -26, [128, -26, 0]], L: [[-10, 0, 4], -40, null] }),
  cutlass: hold('sabre (no ombro, mão na cintura)', { R: [[-26, 0, -26], -118, [-138, 12, 0]], L: [[2, 0, 34], -96, null] }),
  cometblade: hold('lâmina-cometa (correndo de ponta para trás)', { R: [[10, 0, -20], -12, [150, -14, 0]] }),
  // MACHADOS, MAÇAS, MANGUAL
  axe: hold('machado (pendurado ao lado)', { R: [[4, 0, -14], -14, [80, -10, 0]] }),
  doubleaxe: hold('machado duplo (atravessado na cintura)', { R: [[-18, 0, -8], -88, [-40, 52, 0]] }),
  elemaxe: hold('machado elemental (no ombro)', { R: [[-38, -16, -34], -122, [-132, -8, 0]] }),
  earthmace: hold('maça da terra (apoiada no ombro)', { R: [[-24, 0, -24], -112, [-118, 0, 0]] }),
  flail: hold('mangual (bola pendurada balançando)', { R: [[-18, 0, -18], -40, [84, 0, 0]], swing: { rhand: [-14, 0, 0], rfore: [-4, 0, 0] }, dur: 1.6 }),
  // ESCUDOS
  stormshield: hold('escudo da tempestade (de lado)', { R: [[-20, 0, -16], -70, [0, -10, 0]] }),
  swordshield: hold('espada e escudo (escudo à frente)', { R: [[-12, 0, -12], -46, [40, 6, 0]], L: [[-26, 10, 34], -72, [10, 20, -90]] }),
  // DUAS MÃOS PESADAS
  greatsword: hold('montante (no ombro)', { R: [[-50, -10, -30], -112, [-158, 10, 0]] }),
  greataxe: hold('machado grande (diagonal, duas mãos)', { R: [[-20, 0, -8], -72, [-48, 48, 0]], lhIK: [0, 0.34, 0], mask: 'RL' }),
  hammer: hold('martelo (arrastando a cabeça)', { R: [[6, 0, -14], -6, [134, 0, 0]] }),
  warpick: hold('picareta de guerra (para trás, baixa)', { R: [[16, 0, -10], -10, [132, 0, 0]] }),
  forgehammer: hold('martelo de forja (no ombro)', { R: [[-40, -10, -34], -130, [-150, 0, 0]] }),
  anchor: hold('âncora (arrastando)', { R: [[12, 0, -18], -8, [150, 0, 0]] }),
  // CAJADOS
  staff: hold('cajado (em pé, ao lado)', { R: [[-8, 0, -22], -70, [-88, 0, 0]] }),
  naturestaff: hold('cajado da natureza (bengala inclinada)', { R: [[-20, 0, -14], -52, [-58, 0, 0]] }),
  icestaff: hold('cajado de gelo (atravessado, duas mãos)', { R: [[-22, 0, -10], -84, [-30, 62, 0]], lhIK: [0, 0.32, 0], mask: 'RL' }),
  firestaff: hold('cajado de fogo (braço aberto)', { R: [[-10, 0, -30], -32, [-90, 0, 0]] }),
  stormstaff: hold('cajado da tempestade (deitado à frente)', { R: [[-24, 0, -10], -86, [0, 82, 0]], lhIK: [0, 0.4, 0], mask: 'RL' }),
  scepter: hold('cetro (à frente do peito)', { R: [[-30, 0, -6], -100, [-88, 0, 0]], L: [[-10, 0, 10], -60, null] }),
  ankh: hold('ankh (erguido à frente)', { R: [[-50, 0, -10], -58, [-80, 0, 0]] }),
  miragestaff: hold('cajado da miragem (inclinado à frente)', { R: [[-14, 0, -18], -40, [-40, -6, 0]] }),
  // HASTES
  spear: hold('lança (em pé, ponta para cima)', { R: [[-6, 0, -12], -80, [-90, 0, 0]] }),
  trident: hold('tridente (inclinado à frente)', { R: [[-28, 0, -10], -88, [-66, 18, 0]] }),
  deeptrident: hold('tridente do abismo (braço estendido)', { R: [[-20, 0, -34], -50, [-90, 0, 0]] }),
  harpoon: hold('arpão (no ombro, pronto para lançar)', { R: [[-40, 0, -46], -108, [-8, 0, 0]] }),
  narwhal: hold('chifre-lança (de ponta, sob o braço)', { R: [[2, 0, -10], -88, [-6, 0, 0]] }),
  halberd: hold('alabarda (guarda em pé)', { R: [[-12, 0, -30], -62, [-90, 0, 90]] }),
  skyhalberd: hold('alabarda celeste (no ombro)', { R: [[-36, -12, -30], -118, [-128, 0, 0]] }),
  glaive: hold('glaive (arrastando para trás)', { R: [[2, 0, -14], -40, [146, 0, 0]] }),
  echoglaive: hold('glaive do eco (deitado na cintura)', { R: [[-14, 0, -12], -82, [6, 76, 0]], lhIK: [0, 0.44, 0], mask: 'RL' }),
  scythe: hold('foice (em pé, lâmina no alto)', { R: [[-8, 0, -20], -86, [-90, 0, 90]] }),
  eclipsescythe: hold('foice do eclipse (lâmina baixa atrás)', { R: [[6, 0, -18], -30, [136, 0, 0]] }),
  quarterstaff: hold('bastão (deitado, duas mãos)', { R: [[-14, 0, -8], -76, [0, 86, 0]], lhIK: [0, 0.55, 0], mask: 'RL' }),
  // ADAGAS E PARES
  twinfangs: hold('presas gêmeas (pontas à frente, baixas)', { R: [[-20, 0, -16], -60, [58, -20, 0]], L: [[-20, 0, 16], -60, [58, 20, 0]] }),
  twindaggers: hold('adagas gêmeas (abertas para os lados, pontas para fora)', { R: [[-10, 0, -34], -50, [60, -60, 0]], L: [[-10, 0, 34], -50, [60, 60, 0]] }),
  icedaggers: hold('adagas de gelo (cruzadas baixas)', { R: [[-22, 0, -4], -78, [40, 40, 0]], L: [[-22, 0, 4], -78, [40, -40, 0]] }),
  coraldaggers: hold('adagas de coral (braços abertos)', { R: [[-30, 0, -32], -50, [10, -12, 0]], L: [[-30, 0, 32], -50, [10, 12, 0]] }),
  khopesh: hold('khopesh (ganchos pendurados)', { R: [[2, 0, -26], -20, [108, -18, 0]], L: [[2, 0, 26], -20, [108, 18, 0]] }),
  sai: hold('sai (ao longo do antebraço)', { R: [[-26, 0, -18], -112, [176, 0, 0]], L: [[-14, 0, 18], -70, [170, 0, 0]] }),
  tonfa: hold('tonfa (guarda de antebraços)', { R: [[-10, 0, -24], -60, [124, -40, 0]], L: [[-8, 0, 24], -56, [124, 40, 0]] }),
  // PUNHOS E GARRAS
  gauntlets: hold('manoplas (guarda de boxe)', { R: [[-26, 0, -32], -98, null], L: [[-30, 0, 28], -104, null], b: 1.6, dur: 1.4 }),
  firegloves: hold('luvas de fogo (punhos em chamas baixos)', { R: [[-26, 0, -30], -96, null], L: [[-26, 0, 30], -96, null], b: 1.4 }),
  skygauntlets: hold('manoplas celestes (um punho alto, outro baixo)', { R: [[-22, 0, -26], -100, null], L: [[-48, 0, 24], -92, null] }),
  claws: hold('garras (prontas, para baixo)', { R: [[-32, 0, -24], -48, [36, 0, 90]], L: [[-32, 0, 24], -48, [36, 0, -90]] }),
  jackalclaws: hold('garras do chacal (encurvada)', { R: [[-50, 0, -18], -70, [60, 0, 90]], L: [[-50, 0, 18], -70, [60, 0, -90]], b: 1.4 }),
  // ARCOS E BESTA (arco na mão esquerda, flecha na direita)
  bow: hold('arco (baixo, flecha na mão)', { L: [[-30, 30, 20], -28, [-60, 20, -90]], R: [[-8, 0, -12], -50, [70, 20, 0]] }),
  longbow: hold('arco longo (em pé, apoiado)', { L: [[-26, 0, 44], -50, [-90, 0, -90]], R: [[0, 0, -10], -20, [90, 0, 0]] }),
  sunbow: hold('arco solar (erguido ao lado)', { L: [[-30, 0, 34], -70, [-80, 0, -90]], R: [[-4, 0, -12], -30, [90, 0, 0]] }),
  windbow: hold('arco do vento (deitado na cintura)', { L: [[-46, 0, 30], -30, [0, -30, 0]], R: [[-6, 0, -12], -40, [80, 0, 0]] }),
  crossbow: hold('besta (na cintura, duas mãos)', { R: [[-8, 0, -10], -78, [0, 6, 90]], lhIK: [0, 0.3, -0.02], mask: 'RL' }),
  // ARREMESSO
  boomerang: hold('bumerangue (pronto no ombro)', { R: [[-22, 0, -42], -122, [-88, 0, 0]] }),
  chakram: hold('chakrams (girando nos dedos)', { R: [[-4, 0, -32], -30, [20, 0, 0]], L: [[-4, 0, 32], -30, [20, 0, 0]], swing: { rhand: [0, 0, 40], lhand: [0, 0, -40] }, dur: 1.2 }),
  starchakram: hold('chakram estelar (erguido ao lado)', { R: [[-30, 0, -40], -90, [-30, 0, 0]], swing: { rhand: [0, 0, 50] }, dur: 1.4 }),
  cards: hold('cartas (leque no peito)', { R: [[-36, 10, -14], -86, [-40, 40, 90]], L: [[-10, 0, 10], -60, null] }),
  bombs: hold('bombas (jogando para cima na mão)', { R: [[-20, 0, -14], -92, [0, 0, 180]], swing: { rfore: [-24, 0, 0], rarm: [-6, 0, 0] }, dur: 1.1 }),
  sling: hold('funda (balançando)', { R: [[-10, 0, -12], -30, [86, 0, 0]], swing: { rhand: [-40, 0, 0], rfore: [-14, 0, 0] }, dur: 1.2 }),
  fans: hold('leques (um aberto no peito)', { L: [[-30, 16, 16], -92, [-30, -40, -60]], R: [[-6, 0, -16], -30, [60, 0, 0]] }),
  // CORRENTES E CHICOTES
  whip: hold('chicote (enrolado na cintura)', { R: [[0, 0, -14], -52, [30, -30, 0]] }),
  kusarigama: hold('kusarigama (foice à frente, peso na outra mão)', { R: [[-20, 0, -16], -70, [20, 0, 0]], L: [[-26, 10, 10], -96, null] }),
  censer: hold('incensário (balançando)', { R: [[-22, 0, -10], -34, [86, 0, 0]], swing: { rhand: [-34, 0, 0], rarm: [-8, 0, 0] }, dur: 1.8 }),
  // MAGIA E OBJETOS
  wand: hold('varinha (pulso para cima, mão na cintura)', { R: [[-24, 0, -16], -100, [-22, 0, 0]], L: [[2, 0, 36], -96, null] }),
  voidorb: hold('orbe do vazio (flutuando na palma)', { R: [[-14, 0, -24], -80, [0, 0, 180]], L: [[-18, 0, 18], -84, null] }),
  mirror: hold('espelho (virado para ela)', { R: [[-36, 10, -10], -110, [0, 90, 0]] }),
  hourglass: hold('ampulheta (nas duas mãos)', { R: [[-30, 10, -4], -90, [0, 0, 0]], L: [[-30, -10, 4], -90, null] }),
  lantern: hold('lanterna (iluminando à frente)', { R: [[-40, 0, -10], -40, [0, 0, 0]], b: 0.6 }),
  brush: hold('pincel (pintando no ar)', { R: [[-38, 0, -10], -100, [-30, 20, 0]], L: [[-30, 20, 0], -90, null], swing: { rhand: [10, -14, 0] } }),
  conch: hold('concha (na cintura)', { R: [[-10, 0, -10], -70, [0, -40, 0]] }),
  // INSTRUMENTOS
  harp: hold('harpa (na cintura, a outra mão tocando)', { R: [[-12, 10, -16], -70, [-50, 40, 0]], L: [[-34, 30, 4], -74, null], swing: { larm: [-4, -6, 0] }, dur: 1.4 }),
  bell: hold('sino (balançando de leve)', { R: [[-14, 0, -24], -60, [-30, 0, 0]], swing: { rhand: [0, 0, 26] }, dur: 1 }),
  flute: hold('flauta (deitada no peito)', { R: [[-40, 10, -20], -120, [0, 80, 0]], L: [[-40, -10, 10], -110, null] }),
  drums: hold('tambores (tamborilando)', { R: [[-10, 0, -16], -60, [0, 0, 90]], L: [[-30, 10, 8], -84, null], swing: { lfore: [-16, 0, 0] }, dur: 0.8 }),
  umbrella: hold('guarda-chuva (no ombro)', { R: [[-20, 0, -20], -110, [-150, -10, 0]] }),
};
export const HOLD_DEFS = Object.fromEntries(Object.entries(H).map(([k, d]) => ['porte_' + k, d]));
// nome da pose para a arma (modelo; armas antigas sem modelo usam o tipo: sword/axe/staff)
export const holdName = (model, wtype) => (HOLD_DEFS['porte_' + (model || wtype)] ? 'porte_' + (model || wtype) : null);
// ossos de cada máscara
export const MASK_BONES = { R: ['RightShoulder', 'RightArm', 'RightForeArm', 'RightHand'], L: ['LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand'] };
export const maskBones = (m) => [...(m.includes('R') ? MASK_BONES.R : []), ...(m.includes('L') ? MASK_BONES.L : [])];
