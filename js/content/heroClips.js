// heroClips.js — animações feitas à mão para o modelo de teste (4.8). Explicação das poses em js/heroAnims.js.
// Graus nos eixos do personagem: X+ inclina para frente (braço/perna pendurado vai para trás), Y+ vira para a
// esquerda dela, Z+ leva para a esquerda dela. root = deslocamento do quadril em metros [esquerda, cima, frente].
// Cada golpe: t de 0 a 1; w = fim do preparo, s = fim do golpe (o jogo estica o tempo para casar com o dano).
import { pose, mirror } from '../heroAnims.js';

const D2R = Math.PI / 180;
// Base: pernas com o pé plano no chão (coxas são "absolutas": não giram junto com o quadril).
// lf/rf = quanto o pé vai à frente (graus, negativo = atrás), lc/rc = joelho dobrado, a = abrir as pernas,
// hy/hx/hz = giro do quadril (virar / inclinar à frente / de lado), x/z = deslocar o quadril (m), up = subir (m)
export function stance(lf, lc, rf, rc, o = {}) {
  const a = o.a ?? 5;
  const sinkY = -(1 - Math.cos(Math.min(lc, rc) * D2R)) * 0.9 - Math.abs(lc - rc) * 0.0012;
  return {
    hips: [o.hx ?? 0, o.hy ?? 0, o.hz ?? 0], root: [o.x ?? 0, sinkY + (o.up ?? 0), o.z ?? 0],
    lthigh: [-lf - lc, o.lt ?? 0, a], lshin: [2 * lc, 0, 0], lfoot: [lf - lc + (o.lfx ?? 0), 0, -a * 0.6],
    rthigh: [-rf - rc, o.rt ?? 0, -a], rshin: [2 * rc, 0, 0], rfoot: [rf - rc + (o.rfx ?? 0), 0, a * 0.6],
  };
}
// direção da lâmina na mão direita (mão "absoluta"): desce (graus, negativo = sobe), vira para a esquerda dela, gira o fio
export const blade = (down, left, roll = 0) => ({ rhand: [down, left, roll] });
export const bladeL = (down, left, roll = 0) => ({ lhand: [down, left, roll] });
export const ABS_R = ['lthigh', 'rthigh', 'rhand'];

// ---------------------------------------------------------------- ESPADA (uma mão)
const swReady = pose(stance(14, 14, -12, 14, { hy: -14, z: 0.02 }), blade(-32, 2, 0), {
  spine: [6, 6, 0], chest: [4, 4, 0], neck: [0, 2, 0], head: [-4, 4, 0],
  rsh: [0, 0, 0], rarm: [-24, -8, -14], rfore: [-58, 0, 0],
  larm: [-28, 18, 12], lfore: [-56, 0, 0], lhand: [10, 0, 0] });

export const HERO_CLIPS_DEF = {
  espada_1: { label: 'Espada 1 (corte em diagonal)', family: 'espada', dur: 0.8, w: 0.3, s: 0.45, twoHand: 1, abs: ABS_R, keys: [
    [0, swReady],
    [0.3, pose(stance(10, 10, -16, 22, { hy: -34, z: -0.04, hz: -3 }), blade(-48, 160, 20), {
      spine: [2, -14, 4], chest: [-2, -12, 2], head: [-6, 40, 0],
      rarm: [-118, -52, -26], rfore: [-92, 0, 0],
      larm: [-62, 34, 8], lfore: [-22, 0, 0], lhand: [0, 0, 0] }), 'out'],
    [0.45, pose(stance(24, 22, -20, 10, { hy: 18, z: 0.12, hx: 6 }), blade(18, 62, -40), {
      spine: [10, 16, -4], chest: [6, 12, 0], head: [-8, -26, 0],
      rarm: [-72, 44, 0], rfore: [-10, 0, 0],
      larm: [-10, -26, 30], lfore: [-74, 0, 0] }), 'snap'],
    [0.62, pose(stance(26, 24, -20, 10, { hy: 32, z: 0.13, hx: 10 }), blade(16, 104, -40), {
      spine: [14, 24, -6], chest: [8, 14, 0], head: [-10, -44, 0],
      rarm: [-44, 86, 10], rfore: [-32, 0, 0],
      larm: [0, -36, 26], lfore: [-70, 0, 0] }), 'out'],
    [0.82, pose(stance(20, 18, -16, 12, { hy: 6, z: 0.08 }), blade(-10, 50, -10), {
      spine: [8, 10, 0], chest: [4, 6, 0], head: [-6, -14, 0],
      rarm: [-40, 30, -6], rfore: [-56, 0, 0],
      larm: [-18, 4, 18], lfore: [-60, 0, 0] })],
    [1, swReady],
  ] },
  espada_2: { label: 'Espada 2 (revés)', family: 'espada', dur: 0.8, w: 0.3, s: 0.46, twoHand: 1, abs: ABS_R, keys: [
    [0, swReady],
    [0.3, pose(stance(16, 14, -14, 18, { hy: 24, z: -0.02 }), blade(24, 150, 90), {
      spine: [4, 14, 0], chest: [2, 12, 0], head: [-6, -32, 0],
      rarm: [-82, 70, -6], rfore: [-74, 0, 0],
      larm: [12, -12, 22], lfore: [-62, 0, 0] }), 'out'],
    [0.46, pose(stance(22, 20, -18, 10, { hy: -16, z: 0.11, hx: 6 }), blade(2, -52, 90), {
      spine: [8, -14, 0], chest: [4, -12, 0], head: [-6, 18, 0],
      rarm: [-86, -40, -6], rfore: [-6, 0, 0],
      larm: [-34, 30, 18], lfore: [-70, 0, 0] }), 'snap'],
    [0.64, pose(stance(22, 20, -18, 10, { hy: -30, z: 0.12, hx: 8 }), blade(12, -112, 90), {
      spine: [8, -22, 0], chest: [4, -14, 0], head: [-6, 32, 0],
      rarm: [-70, -96, -10], rfore: [-16, 0, 0],
      larm: [-20, 34, 26], lfore: [-74, 0, 0] }), 'out'],
    [0.84, pose(stance(18, 16, -14, 12, { hy: -12, z: 0.07 }), blade(-20, -30, 40), {
      spine: [6, -6, 0], chest: [4, -2, 0], head: [-4, 14, 0],
      rarm: [-46, -30, -16], rfore: [-52, 0, 0],
      larm: [-26, 22, 14], lfore: [-60, 0, 0] })],
    [1, swReady],
  ] },
  espada_3: { label: 'Espada 3 (estocada)', family: 'espada', dur: 0.85, w: 0.32, s: 0.45, twoHand: 1, abs: ABS_R, keys: [
    [0, swReady],
    [0.32, pose(stance(8, 16, -18, 26, { hy: -34, z: -0.08, hx: -2 }), blade(-6, -32, 90), {
      spine: [2, -6, 0], chest: [0, -6, 0], head: [-4, 40, 0],
      rarm: [20, -16, -36], rfore: [-100, 0, 0],
      larm: [-70, 40, 4], lfore: [-14, 0, 0], lhand: [-20, 0, 0] }), 'out'],
    [0.45, pose(stance(36, 32, -30, 4, { hy: 8, z: 0.32, hx: 14 }), blade(2, 0, 90), {
      spine: [10, 0, 0], chest: [6, 0, 0], head: [-18, -6, 0],
      rarm: [-114, 8, 0], rfore: [-2, 0, 0],
      larm: [36, -20, 34], lfore: [-18, 0, 0], lhand: [0, 0, 0] }), 'snap'],
    [0.62, pose(stance(36, 32, -30, 6, { hy: 10, z: 0.3, hx: 14 }), blade(6, 0, 90), {
      spine: [10, 2, 0], chest: [6, 0, 0], head: [-18, -8, 0],
      rarm: [-108, 8, 0], rfore: [-6, 0, 0],
      larm: [30, -18, 32], lfore: [-24, 0, 0] })],
    [0.84, pose(stance(22, 20, -18, 12, { hy: -6, z: 0.1 }), blade(-20, 4, 40), {
      spine: [8, 4, 0], chest: [4, 2, 0], head: [-6, 2, 0],
      rarm: [-40, -6, -12], rfore: [-48, 0, 0],
      larm: [-14, 10, 14], lfore: [-56, 0, 0] })],
    [1, swReady],
  ] },
  espada_4: { label: 'Espada pesada (golpe de cima)', family: 'espada', dur: 1.1, w: 0.42, s: 0.52, twoHand: 1, abs: ABS_R, keys: [
    [0, swReady],
    [0.16, pose(stance(14, 24, -12, 24, { hy: -8, hx: 8 }), blade(-10, 20, 0), {
      spine: [12, 4, 0], chest: [6, 2, 0], head: [-14, 4, 0],
      rarm: [-14, -4, -16], rfore: [-70, 0, 0],
      larm: [-20, 20, 10], lfore: [-60, 0, 0] })],
    [0.42, pose(stance(12, 6, -12, 10, { up: 0.04, hx: -8 }), blade(56, 178, 0), {
      spine: [-10, 0, 0], chest: [-8, 0, 0], head: [-10, 0, 0],
      rarm: [-136, 0, -2], rfore: [-12, 0, 0],
      larm: [-136, -8, 6], lfore: [-16, 0, 0] }), 'out'],
    [0.52, pose(stance(30, 34, -26, 14, { z: 0.22, hx: 20 }), blade(26, 2, 0), {
      spine: [18, 0, 0], chest: [12, 0, 0], head: [-24, 0, 0],
      rarm: [-62, 8, -4], rfore: [-4, 0, 0],
      larm: [-56, -14, 10], lfore: [-22, 0, 0] }), 'in'],
    [0.6, pose(stance(32, 38, -28, 16, { z: 0.24, hx: 24 }), blade(44, 2, 0), {
      spine: [20, 0, 0], chest: [14, 0, 0], head: [-26, 0, 0],
      rarm: [-50, 8, -4], rfore: [-8, 0, 0],
      larm: [-46, -14, 10], lfore: [-26, 0, 0] }), 'snap'],
    [0.78, pose(stance(30, 34, -26, 14, { z: 0.22, hx: 18 }), blade(40, 4, 0), {
      spine: [16, 0, 0], chest: [10, 0, 0], head: [-20, 0, 0],
      rarm: [-48, 8, -6], rfore: [-14, 0, 0],
      larm: [-36, -10, 14], lfore: [-34, 0, 0] })],
    [1, swReady],
  ] },
  espada_5: { label: 'Espada (corte para cima)', family: 'espada', dur: 0.85, w: 0.32, s: 0.48, twoHand: 1, abs: ABS_R, keys: [
    [0, swReady],
    [0.32, pose(stance(16, 30, -16, 28, { hy: -26, hx: 16 }), blade(30, -160, 0), {
      spine: [16, -10, 0], chest: [8, -8, 0], head: [-20, 30, 0],
      rarm: [24, -20, -24], rfore: [-20, 0, 0],
      larm: [-40, 26, 20], lfore: [-50, 0, 0] }), 'out'],
    [0.48, pose(stance(20, 8, -18, 4, { hy: 8, z: 0.12, up: 0.05, hx: -6 }), blade(-62, 6, 0), {
      spine: [-6, 6, 0], chest: [-6, 4, 0], head: [-6, -10, 0],
      rarm: [-130, 12, -4], rfore: [-14, 0, 0],
      larm: [10, -14, 34], lfore: [-40, 0, 0] }), 'snap'],
    [0.66, pose(stance(20, 10, -18, 6, { hy: 10, z: 0.12, up: 0.03, hx: -8 }), blade(-80, 10, 0), {
      spine: [-8, 6, 0], chest: [-8, 4, 0], head: [-10, -10, 0],
      rarm: [-150, 14, -4], rfore: [-20, 0, 0],
      larm: [8, -14, 30], lfore: [-46, 0, 0] })],
    [0.86, pose(stance(18, 16, -14, 12, { hy: -4, z: 0.06 }), blade(-40, 6, 0), {
      spine: [6, 4, 0], chest: [4, 2, 0], head: [-6, 0, 0],
      rarm: [-60, -2, -12], rfore: [-40, 0, 0],
      larm: [-20, 12, 14], lfore: [-56, 0, 0] })],
    [1, swReady],
  ] },
};


// ---------------------------------------------------------------- MACHADO / ARMAS PESADAS (a mão esquerda vai ao cabo
// quando a arma é de duas mãos — ver twoHand)
const axReady = pose(stance(16, 18, -14, 18, { hy: -18, z: 0.02, hx: 4 }), blade(-14, 4, 0), {
  spine: [8, 6, 0], chest: [4, 6, 0], neck: [0, 2, 0], head: [-8, 6, 0],
  rarm: [-18, -10, -10], rfore: [-62, 0, 0],
  larm: [-34, 30, 4], lfore: [-60, 0, 0], lhand: [0, 0, 0] });
Object.assign(HERO_CLIPS_DEF, {
  machado_1: { label: 'Machado 1 (golpe lateral)', family: 'machado', dur: 1.0, w: 0.38, s: 0.5, abs: ABS_R, twoHand: 1, keys: [
    [0, axReady],
    [0.38, pose(stance(12, 14, -18, 26, { hy: -46, z: -0.06, hx: 2 }), blade(-34, -168, 90), {
      spine: [4, -24, 2], chest: [2, -18, 0], head: [-8, 56, 0],
      rarm: [-76, -112, -12], rfore: [-30, 0, 0],
      larm: [-82, -56, -6], lfore: [-46, 0, 0] }), 'out'],
    [0.5, pose(stance(28, 28, -22, 10, { hy: 22, z: 0.16, hx: 10 }), blade(4, 34, 90), {
      spine: [10, 20, -4], chest: [6, 14, 0], head: [-12, -36, 0],
      rarm: [-90, 30, 0], rfore: [-8, 0, 0],
      larm: [-84, 46, 10], lfore: [-30, 0, 0] }), 'snap'],
    [0.66, pose(stance(30, 30, -22, 10, { hy: 40, z: 0.18, hx: 12 }), blade(24, 116, 90), {
      spine: [12, 26, -6], chest: [8, 18, 0], head: [-14, -52, 0],
      rarm: [-64, 92, 10], rfore: [-26, 0, 0],
      larm: [-60, 100, 14], lfore: [-40, 0, 0] }), 'out'],
    [0.86, pose(stance(22, 22, -18, 14, { hy: 8, z: 0.1, hx: 6 }), blade(-20, 40, 40), {
      spine: [8, 10, 0], chest: [4, 8, 0], head: [-8, -16, 0],
      rarm: [-34, 20, -8], rfore: [-56, 0, 0],
      larm: [-40, 40, 4], lfore: [-56, 0, 0] })],
    [1, axReady],
  ] },
  machado_2: { label: 'Machado 2 (golpe de cima)', family: 'machado', dur: 1.15, w: 0.42, s: 0.53, abs: ABS_R, twoHand: 1, keys: [
    [0, axReady],
    [0.14, pose(stance(16, 26, -14, 26, { hy: -10, hx: 10 }), blade(-20, 10, 0), {
      spine: [12, 4, 0], chest: [6, 4, 0], head: [-14, 4, 0],
      rarm: [-16, -6, -14], rfore: [-76, 0, 0],
      larm: [-30, 24, 6], lfore: [-66, 0, 0] })],
    [0.42, pose(stance(12, 8, -14, 12, { up: 0.04, hx: -12, hy: -6 }), blade(40, 178, 0), {
      spine: [-12, 0, 0], chest: [-10, 0, 0], head: [-6, 0, 0],
      rarm: [-128, 0, -16], rfore: [-14, 0, 0],
      larm: [-126, -6, 18], lfore: [-16, 0, 0] }), 'out'],
    [0.53, pose(stance(32, 38, -26, 14, { z: 0.22, hx: 24 }), blade(30, 0, 0), {
      spine: [20, 0, 0], chest: [14, 0, 0], head: [-28, 0, 0],
      rarm: [-80, 6, -4], rfore: [-4, 0, 0],
      larm: [-80, -10, 8], lfore: [-10, 0, 0] }), 'in'],
    [0.6, pose(stance(34, 44, -28, 18, { z: 0.24, hx: 28 }), blade(56, 0, 0), {
      spine: [22, 0, 0], chest: [16, 0, 0], head: [-30, 0, 0],
      rarm: [-66, 6, -4], rfore: [-6, 0, 0],
      larm: [-66, -10, 8], lfore: [-12, 0, 0] }), 'snap'],
    [0.8, pose(stance(32, 40, -26, 16, { z: 0.22, hx: 22 }), blade(50, 2, 0), {
      spine: [18, 0, 0], chest: [12, 0, 0], head: [-24, 0, 0],
      rarm: [-56, 6, -6], rfore: [-14, 0, 0],
      larm: [-52, -8, 10], lfore: [-20, 0, 0] })],
    [1, axReady],
  ] },
  // giro: o jogo gira o corpo inteiro; aqui ela abre a arma para o lado e se abaixa
  giro: { label: 'Giro com a arma', family: 'especial', dur: 1.0, w: 0.2, s: 0.4, twoHand: 1, abs: ABS_R, keys: [
    [0, axReady],
    [0.2, pose(stance(18, 30, -18, 30, { hy: 30, hx: 16, a: 12 }), blade(-6, 150, 90), {
      spine: [10, 16, 0], chest: [6, 12, 0], head: [-16, -30, 0],
      rarm: [-80, 70, 0], rfore: [-60, 0, 0],
      larm: [-30, -30, 30], lfore: [-50, 0, 0] }), 'out'],
    [0.36, pose(stance(16, 30, -16, 30, { hy: -10, hx: 18, a: 14, hz: -6 }), blade(6, -84, 90), {
      spine: [12, -6, 6], chest: [6, -6, 4], head: [-18, 10, 0],
      rarm: [-82, -84, -8], rfore: [-4, 0, 0],
      larm: [-60, 70, 20], lfore: [-20, 0, 0] }), 'snap'],
    [0.82, pose(stance(16, 28, -16, 28, { hy: -10, hx: 16, a: 14, hz: -6 }), blade(10, -90, 90), {
      spine: [12, -6, 6], chest: [6, -6, 4], head: [-18, 10, 0],
      rarm: [-78, -88, -8], rfore: [-8, 0, 0],
      larm: [-56, 74, 20], lfore: [-24, 0, 0] })],
    [1, axReady],
  ] },
});


// ---------------------------------------------------------------- CAJADO
const stReady = pose(stance(12, 12, -10, 12, { hy: -10 }), blade(-76, 4, 0), {
  spine: [4, 4, 0], chest: [2, 4, 0], head: [-4, 4, 0],
  rarm: [-18, -6, -12], rfore: [-52, 0, 0],
  larm: [-12, 12, 10], lfore: [-40, 0, 0], lhand: [0, 0, 0] });
Object.assign(HERO_CLIPS_DEF, {
  cajado_1: { label: 'Cajado 1 (disparo)', family: 'cajado', dur: 0.8, w: 0.3, s: 0.45, abs: ABS_R, keys: [
    [0, stReady],
    [0.3, pose(stance(10, 14, -14, 20, { hy: -24, z: -0.05, hx: -4 }), blade(-104, -10, 0), {
      spine: [-4, -10, 0], chest: [-4, -6, 0], head: [-2, 30, 0],
      rarm: [-40, -30, -22], rfore: [-84, 0, 0],
      larm: [-34, 52, 10], lfore: [-112, 0, 0], lhand: [20, 0, 0] }), 'out'],
    [0.45, pose(stance(22, 18, -18, 8, { hy: 12, z: 0.12, hx: 8 }), blade(-34, 2, 0), {
      spine: [6, 8, 0], chest: [4, 4, 0], head: [-10, -14, 0],
      rarm: [-96, 8, 0], rfore: [-6, 0, 0],
      larm: [-94, -12, 4], lfore: [-4, 0, 0], lhand: [-64, 0, 0] }), 'snap'],
    [0.66, pose(stance(22, 18, -18, 8, { hy: 12, z: 0.12, hx: 8 }), blade(-40, 2, 0), {
      spine: [6, 8, 0], chest: [4, 4, 0], head: [-10, -14, 0],
      rarm: [-86, 8, 0], rfore: [-14, 0, 0],
      larm: [-84, -12, 4], lfore: [-12, 0, 0], lhand: [-50, 0, 0] })],
    [1, stReady],
  ] },
  cajado_2: { label: 'Cajado 2 (magia forte)', family: 'cajado', dur: 1.1, w: 0.42, s: 0.52, abs: ABS_R, twoHand: 1, keys: [
    [0, stReady],
    [0.18, pose(stance(12, 24, -12, 24, { hx: 12 }), blade(-70, 0, 0), {
      spine: [12, 0, 0], chest: [8, 0, 0], head: [-16, 0, 0],
      rarm: [-30, -10, -10], rfore: [-70, 0, 0],
      larm: [-30, 30, 10], lfore: [-80, 0, 0] })],
    [0.42, pose(stance(10, 4, -10, 6, { up: 0.05, hx: -10 }), blade(-92, 0, 0), {
      spine: [-10, 0, 0], chest: [-8, 0, 0], head: [-20, 0, 0],
      rarm: [-150, -4, -8], rfore: [-10, 0, 0],
      larm: [-150, 10, 8], lfore: [-14, 0, 0] }), 'out'],
    [0.52, pose(stance(30, 30, -24, 10, { z: 0.16, hx: 18 }), blade(-16, 0, 0), {
      spine: [14, 0, 0], chest: [10, 0, 0], head: [-26, 0, 0],
      rarm: [-108, 6, -2], rfore: [-4, 0, 0],
      larm: [-104, -10, 6], lfore: [-8, 0, 0] }), 'snap'],
    [0.76, pose(stance(30, 30, -24, 10, { z: 0.16, hx: 16 }), blade(-20, 0, 0), {
      spine: [12, 0, 0], chest: [8, 0, 0], head: [-22, 0, 0],
      rarm: [-100, 6, -2], rfore: [-10, 0, 0],
      larm: [-96, -10, 6], lfore: [-14, 0, 0] })],
    [1, stReady],
  ] },
  cajado_3: { label: 'Cajado 3 (cravar no chão)', family: 'cajado', dur: 1.0, w: 0.4, s: 0.52, abs: ABS_R, keys: [
    [0, stReady],
    [0.4, pose(stance(10, 6, -10, 8, { up: 0.06, hx: -6 }), blade(-90, 0, 0), {
      spine: [-6, 0, 0], chest: [-6, 0, 0], head: [-16, 0, 0],
      rarm: [-120, -4, -14], rfore: [-30, 0, 0],
      larm: [-140, 20, 20], lfore: [-20, 0, 0] }), 'out'],
    [0.52, pose(stance(20, 46, -18, 46, { hx: 22, a: 14 }), blade(-88, 0, 0), {
      spine: [16, 0, 0], chest: [10, 0, 0], head: [-26, 0, 0],
      rarm: [-70, -4, -10], rfore: [-52, 0, 0],
      larm: [-30, 30, 40], lfore: [-30, 0, 0] }), 'snap'],
    [0.74, pose(stance(20, 42, -18, 42, { hx: 20, a: 14 }), blade(-88, 0, 0), {
      spine: [14, 0, 0], chest: [8, 0, 0], head: [-22, 0, 0],
      rarm: [-68, -4, -10], rfore: [-54, 0, 0],
      larm: [-24, 26, 36], lfore: [-34, 0, 0] })],
    [1, stReady],
  ] },

  // ------------------------------------------------------------ ESPECIAIS (servem com qualquer arma)
  magia: { label: 'Magia (lançar)', family: 'especial', dur: 0.8, w: 0.3, s: 0.45, abs: ABS_R, keys: [
    [0, swReady],
    [0.3, pose(stance(12, 16, -14, 20, { hy: 20, z: -0.04 }), blade(10, -20, 0), {
      spine: [0, 14, 0], chest: [-2, 10, 0], head: [-4, -34, 0],
      rarm: [-10, -20, -16], rfore: [-40, 0, 0],
      larm: [-50, 70, 0], lfore: [-120, 0, 0], lhand: [10, 0, 0] }), 'out'],
    [0.45, pose(stance(24, 20, -18, 8, { hy: -18, z: 0.1, hx: 8 }), blade(20, -10, 0), {
      spine: [6, -12, 0], chest: [4, -8, 0], head: [-8, 20, 0],
      rarm: [10, -20, -24], rfore: [-30, 0, 0],
      larm: [-96, -16, 0], lfore: [-2, 0, 0], lhand: [-70, 0, 0] }), 'snap'],
    [0.68, pose(stance(24, 20, -18, 8, { hy: -18, z: 0.1, hx: 8 }), blade(20, -10, 0), {
      spine: [6, -12, 0], chest: [4, -8, 0], head: [-8, 20, 0],
      rarm: [6, -20, -24], rfore: [-34, 0, 0],
      larm: [-88, -16, 0], lfore: [-10, 0, 0], lhand: [-56, 0, 0] })],
    [1, swReady],
  ] },
  canalizar: { label: 'Canalizar (braços ao céu)', family: 'especial', dur: 1.2, w: 0.35, s: 0.5, abs: ABS_R, keys: [
    [0, swReady],
    [0.2, pose(stance(10, 26, -10, 26, { hx: 16, a: 8 }), blade(30, 0, 0), {
      spine: [14, 0, 0], chest: [10, 0, 0], head: [-6, 0, 0],
      rarm: [-30, 30, 10], rfore: [-70, 0, 0],
      larm: [-30, -30, -10], lfore: [-70, 0, 0] }), 'io'],
    [0.5, pose(stance(10, 4, -10, 4, { up: 0.05, hx: -10, a: 8 }), blade(-80, 0, 0), {
      spine: [-12, 0, 0], chest: [-10, 0, 0], head: [-26, 0, 0],
      rarm: [-150, -6, -34], rfore: [-6, 0, 0],
      larm: [-150, 6, 34], lfore: [-6, 0, 0], lhand: [-30, 0, 0] }), 'out'],
    [0.78, pose(stance(10, 6, -10, 6, { up: 0.04, hx: -8, a: 8 }), blade(-76, 0, 0), {
      spine: [-10, 0, 0], chest: [-8, 0, 0], head: [-22, 0, 0],
      rarm: [-144, -6, -36], rfore: [-10, 0, 0],
      larm: [-144, 6, 36], lfore: [-10, 0, 0], lhand: [-30, 0, 0] })],
    [1, swReady],
  ] },
  arremesso: { label: 'Arremesso', family: 'especial', dur: 0.8, w: 0.35, s: 0.5, abs: ABS_R, keys: [
    [0, swReady],
    [0.18, pose(stance(16, 14, -16, 20, { hy: -24, z: -0.03, hx: -3 }), blade(-40, -90, 0), {
      spine: [-3, -10, 4], chest: [-2, -8, 2], head: [-4, 30, 0],
      rarm: [-30, -40, -80], rfore: [-60, 0, 0],
      larm: [-60, 30, 4], lfore: [-12, 0, 0] }), 'out'],
    [0.35, pose(stance(18, 14, -18, 22, { hy: -40, z: -0.06, hx: -6 }), blade(-30, -178, 0), {
      spine: [-6, -18, 6], chest: [-4, -14, 4], head: [-4, 52, 0],
      rarm: [-20, -50, -85], rfore: [-100, 0, 0],
      larm: [-90, 40, 0], lfore: [-10, 0, 0], lhand: [-20, 0, 0] }), 'out'],
    [0.5, pose(stance(28, 22, -22, 6, { hy: 20, z: 0.16, hx: 14 }), blade(6, 14, 0), {
      spine: [12, 14, -4], chest: [8, 10, 0], head: [-14, -30, 0],
      rarm: [-104, 30, -22], rfore: [-4, 0, 0],
      larm: [10, -30, 20], lfore: [-60, 0, 0] }), 'snap'],
    [0.7, pose(stance(28, 24, -22, 8, { hy: 30, z: 0.16, hx: 18 }), blade(60, 40, 0), {
      spine: [16, 20, -6], chest: [10, 12, 0], head: [-18, -40, 0],
      rarm: [-50, 60, 10], rfore: [-20, 0, 0],
      larm: [16, -34, 22], lfore: [-64, 0, 0] }), 'out'],
    [1, swReady],
  ] },
  salto: { label: 'Salto de ataque', family: 'especial', walk: false, dur: 1.2, w: 0.5, s: 0.7, twoHand: 1, abs: ABS_R, keys: [
    [0, swReady],
    [0.16, pose(stance(16, 46, -14, 46, { hx: 26 }), blade(10, -150, 0), {
      spine: [16, 0, 0], chest: [10, 0, 0], head: [-26, 0, 0],
      rarm: [40, -10, -20], rfore: [-20, 0, 0],
      larm: [40, 10, 20], lfore: [-20, 0, 0] }), 'out'],
    [0.3, pose(stance(10, 0, -24, 0, { up: 0.1, hx: -6 }), blade(-70, 0, 0), {
      spine: [-8, 0, 0], chest: [-6, 0, 0], head: [-10, 0, 0],
      rarm: [-150, -6, -22], rfore: [-20, 0, 0],
      larm: [-140, 6, 22], lfore: [-20, 0, 0],
      lfoot: [30, 0, 0], rfoot: [40, 0, 0] }), 'out'],
    [0.5, pose({ hips: [-4, 0, 0], root: [0, 0.12, 0],
      lthigh: [-80, 0, 6], lshin: [110, 0, 0], lfoot: [20, 0, 0], rthigh: [-40, 0, -6], rshin: [100, 0, 0], rfoot: [30, 0, 0] }, blade(-150, 0, 0), {
      spine: [-10, 0, 0], chest: [-8, 0, 0], head: [-14, 0, 0],
      rarm: [-160, 0, -6], rfore: [-30, 0, 0],
      larm: [-150, 0, 8], lfore: [-30, 0, 0] }), 'out'],
    [0.7, pose(stance(30, 70, -20, 64, { hx: 34, a: 14 }), blade(50, -14, 0), {
      spine: [20, 0, 0], chest: [14, 0, 0], head: [-34, 0, 0],
      rarm: [-60, 4, -24], rfore: [-4, 0, 0],
      larm: [-40, -20, 30], lfore: [-30, 0, 0] }), 'in'],
    [0.84, pose(stance(28, 60, -20, 56, { hx: 30, a: 14 }), blade(56, -14, 0), {
      spine: [18, 0, 0], chest: [12, 0, 0], head: [-30, 0, 0],
      rarm: [-56, 4, -24], rfore: [-8, 0, 0],
      larm: [-30, -20, 30], lfore: [-34, 0, 0] })],
    [1, swReady],
  ] },
  grito: { label: 'Grito de guerra', family: 'especial', dur: 1.0, w: 0.35, s: 0.45, abs: ABS_R, keys: [
    [0, swReady],
    [0.35, pose(stance(12, 20, -12, 22, { hx: 18 }), blade(20, 0, 0), {
      spine: [16, 0, 0], chest: [12, 0, 0], head: [-10, 0, 0],
      rarm: [-30, 40, 0], rfore: [-90, 0, 0],
      larm: [-30, -40, 0], lfore: [-90, 0, 0] }), 'io'],
    [0.45, pose(stance(16, 22, -14, 22, { hx: -6, a: 10 }), blade(-40, -60, 0), {
      spine: [-12, 0, 0], chest: [-14, 0, 0], head: [6, 0, 0], neck: [6, 0, 0],
      rarm: [-30, -40, -60], rfore: [-30, 0, 0],
      larm: [-30, 40, 60], lfore: [-30, 0, 0], lhand: [0, 0, 0] }), 'snap'],
    [0.76, pose(stance(16, 22, -14, 22, { hx: -6, a: 10 }), blade(-40, -60, 0), {
      spine: [-10, 0, 0], chest: [-12, 0, 0], head: [4, 0, 0], neck: [4, 0, 0],
      rarm: [-26, -40, -56], rfore: [-34, 0, 0],
      larm: [-26, 40, 56], lfore: [-34, 0, 0] })],
    [1, swReady],
  ] },
});


// ---------------------------------------------------------------- DEFESA E ESQUIVA
const guard = (b) => pose(stance(16, 30 + b, -16, 30 + b, { hy: -8, hx: 12, a: 9 }), blade(-14, 84, -20), {
  spine: [10, 4, 0], chest: [6, 4, 0], head: [-18, 4, 0],
  rarm: [-82, -26, -24], rfore: [-62, 0, 0],
  larm: [-70, 40, 16], lfore: [-96, 0, 0], lhand: [-10, 0, 0] });
Object.assign(HERO_CLIPS_DEF, {
  defesa: { label: 'Defesa (guarda)', family: 'defesa', dur: 1.6, loop: true, twoHand: 1, abs: ABS_R, keys: [
    [0, guard(0)], [0.5, guard(4)],
  ] },
  // rolamento para a frente: o corpo inteiro gira uma volta (as coxas acompanham o quadril)
  rolamento: { label: 'Esquiva (rolamento)', family: 'esquiva', dur: 0.62, abs: [], lagMul: 0.5, keys: [
    [0, pose(stance(10, 14, -10, 14), { spine: [4, 0, 0], rarm: [-20, 0, -10], rfore: [-50, 0, 0], larm: [-20, 0, 10], lfore: [-50, 0, 0] })],
    [0.14, pose({ hips: [50, 0, 0], root: [0, -0.32, 0.08], lthigh: [-40, 0, 6], lshin: [70, 0, 0], lfoot: [10, 0, 0], rthigh: [10, 0, -6], rshin: [40, 0, 0], rfoot: [20, 0, 0],
      spine: [20, 0, 0], chest: [14, 0, 0], neck: [20, 0, 0], head: [10, 0, 0],
      rarm: [-90, 10, -10], rfore: [-30, 0, 0], larm: [-90, -10, 10], lfore: [-30, 0, 0] }), 'in'],
    [0.36, pose({ hips: [180, 0, 0], root: [0, -0.52, 0.12], lthigh: [-120, 0, 8], lshin: [140, 0, 0], lfoot: [20, 0, 0], rthigh: [-120, 0, -8], rshin: [140, 0, 0], rfoot: [20, 0, 0],
      spine: [30, 0, 0], chest: [24, 0, 0], neck: [24, 0, 0], head: [16, 0, 0],
      rarm: [-40, 20, -40], rfore: [-110, 0, 0], larm: [-40, -20, 10], lfore: [-110, 0, 0] }), 'lin'],
    [0.6, pose({ hips: [300, 0, 0], root: [0, -0.46, 0.1], lthigh: [-120, 0, 8], lshin: [140, 0, 0], lfoot: [10, 0, 0], rthigh: [-110, 0, -8], rshin: [140, 0, 0], rfoot: [10, 0, 0],
      spine: [26, 0, 0], chest: [20, 0, 0], neck: [20, 0, 0], head: [10, 0, 0],
      rarm: [-60, 20, -40], rfore: [-90, 0, 0], larm: [-60, -20, 10], lfore: [-90, 0, 0] }), 'lin'],
    [0.8, pose({ hips: [376, 0, 0], root: [0, -0.34, 0.05], lthigh: [-80, 0, 8], lshin: [110, 0, 0], lfoot: [-10, 0, 0], rthigh: [-40, 0, -8], rshin: [100, 0, 0], rfoot: [10, 0, 0],
      spine: [14, 0, 0], chest: [10, 0, 0], neck: [6, 0, 0], head: [-10, 0, 0],
      rarm: [-50, 10, -20], rfore: [-50, 0, 0], larm: [-50, -10, 20], lfore: [-50, 0, 0] }), 'out'],
    [1, pose({ hips: [360, 0, 0], root: [0, -0.04, 0], lthigh: [-24, 0, 5], lshin: [28, 0, 0], lfoot: [-4, 0, 0], rthigh: [-2, 0, -5], rshin: [24, 0, 0], rfoot: [-22, 0, 0],
      spine: [6, 0, 0], chest: [4, 0, 0], head: [-4, 0, 0],
      rarm: [-24, -8, -14], rfore: [-58, 0, 0], larm: [-28, 18, 12], lfore: [-56, 0, 0] })],
  ] },
});

// ---------------------------------------------------------------- MONTADA
// sentada na sela: coxas abertas em volta do animal, joelhos dobrados, mãos à frente segurando as rédeas.
// "galope" é tocada no ritmo do passo do animal (o jogo passa a fase das patas); o corpo sobe e desce duas
// vezes por passada, como o lombo do animal.
const SEAT = -0.4;
const sit = (o = {}) => pose({
  hips: [o.hx ?? 6, 0, 0], root: [0, SEAT + (o.up ?? 0), o.z ?? 0],
  lthigh: [-74 + (o.th ?? 0), 0, 32], lshin: [86 + (o.sh ?? 0), 0, -6], lfoot: [-10, 0, -8],
  rthigh: [-74 + (o.th ?? 0), 0, -32], rshin: [86 + (o.sh ?? 0), 0, 6], rfoot: [-10, 0, 8],
  spine: [o.sp ?? 4, 0, 0], chest: [o.ch ?? 2, 0, 0], neck: [0, 0, 0], head: [o.hd ?? -6, 0, 0],
  rarm: [-34 + (o.ar ?? 0), 14, -8], rfore: [-62 + (o.fr ?? 0), 0, 0],
  larm: [-34 + (o.ar ?? 0), -14, 8], lfore: [-62 + (o.fr ?? 0), 0, 0], lhand: [10, 0, 0] }, blade(-52 + (o.bl ?? 0), 0, 0));
const ABS_M = ['rhand'];
Object.assign(HERO_CLIPS_DEF, {
  montaria: { label: 'Montada (parada)', family: 'montaria', dur: 3.2, loop: true, abs: ABS_M, keys: [
    [0, sit()], [0.5, sit({ up: 0.01, sp: 2, ch: 3, hd: -4, ar: -3 })],
  ] },
  galope: { label: 'Montada (galopando)', family: 'montaria', dur: 0.9, loop: true, abs: ABS_M, lagMul: 2.2, keys: [
    [0, sit({ hx: 16, sp: 12, ch: 6, hd: -22, up: -0.01, th: -4, sh: 10, ar: -16, fr: 8, bl: 10 })],
    [0.25, sit({ hx: 14, sp: 8, ch: 4, hd: -18, up: 0.085, th: 6, sh: -6, ar: -6, fr: -4 }), 'out'],
    [0.5, sit({ hx: 16, sp: 12, ch: 6, hd: -22, up: -0.01, th: -4, sh: 10, ar: -16, fr: 8, bl: 10 }), 'in'],
    [0.75, sit({ hx: 14, sp: 8, ch: 4, hd: -18, up: 0.085, th: 6, sh: -6, ar: -6, fr: -4 }), 'out'],
  ] },
});

// ---------------------------------------------------------------- ARCO (4.9): arco na mão esquerda, flecha na direita
// De lado para o alvo (ombro esquerdo à frente), braço esquerdo esticado, mão direita puxa a corda até o rosto.
// o = ajustes: hy giro do quadril, la braço do arco (- sobe), up inclina arco e flecha (- aponta para cima),
// rx/ry/rz/rf braço direito (a mão que puxa), hd cabeça, sx/cx tronco
const ABS_B = ['lthigh', 'rthigh', 'rhand', 'lhand'];
export const bowAim = (o = {}) => pose(stance(10, 8, -10, 8, { a: 14, hy: -48 + (o.hy ?? 0), hx: o.hx ?? 0 }), {
  spine: [o.sx ?? 0, -10, 0], chest: [o.cx ?? 0, -8, 0], neck: [0, 30, 4], head: [o.hd ?? -4, 38, 4],
  larm: [-76 + (o.la ?? 0), -12 + (o.ly ?? 0), 0], lfore: [o.lf ?? -11, 0, 0],
  rsh: [0, 0, 0], rarm: [o.rx ?? -40, o.ry ?? -15, o.rz ?? -29], rfore: [o.rf ?? -82, 0, 0],
  lhand: [-90 + (o.up ?? 0) + (o.bt ?? 0), o.bl ?? 0, -90], rhand: [(o.up ?? 0) + (o.at ?? 0), o.al ?? 0, 0] });
// em guarda: arco baixo à frente, flecha pronta na mão direita
const bowReady = pose(stance(12, 12, -10, 12, { a: 10, hy: -30 }), {
  spine: [6, -6, 0], chest: [4, -4, 0], neck: [0, 12, 0], head: [-4, 20, 0],
  larm: [-40, 40, 10], lfore: [-30, 0, 0], rarm: [-18, -10, -16], rfore: [-56, 0, 0],
  lhand: [-60, 20, -90], rhand: [40, 30, 0] });
const bowShot = (aim) => [
  [0, bowReady],
  // levanta o arco e encaixa a flecha na corda (mão direita junto da mão do arco)
  [0.24, bowAim({ ...aim, hy: 14, rx: -86, ry: 52, rz: -18, rf: -34, at: 6 }), 'out'],
  // puxa a corda até o rosto (cotovelo alto, para trás)
  [0.5, bowAim({ ...aim }), 'io'],
  // segura a mira um instante
  [0.58, bowAim({ ...aim, rz: -31, rf: -85 }), 'lin'],
  // solta: a mão direita escapa para trás e o arco dá um tranco para frente
  [0.64, bowAim({ ...aim, rx: -44, ry: -46, rz: -46, rf: -60, bt: -8, la: -3, at: 40 }), 'snap'],
  [0.8, bowAim({ ...aim, rx: -40, ry: -50, rz: -44, rf: -56, at: 50, hd: 0 }), 'out'],
  [1, bowReady],
];
Object.assign(HERO_CLIPS_DEF, {
  arco_tiro: { label: 'Arco: puxar e soltar', family: 'arco', dur: 1.0, w: 0.5, s: 0.62, abs: ABS_B, arrowOff: [0.62, 0.86], lhIK: [0, 0.6, 0], lhIKWin: [0.3, 0.58], keys: bowShot({}) },
  arco_chuva: { label: 'Arco: tiro para o alto', family: 'arco', dur: 1.05, w: 0.5, s: 0.62, abs: ABS_B, arrowOff: [0.62, 0.86], lhIK: [0, 0.6, 0], lhIKWin: [0.3, 0.58],
    keys: bowShot({ la: -24, up: -32, hd: -10, sx: -20, cx: -16, rx: -52 }) },
});

// ---------------------------------------------------------------- BESTA (4.9): encostada no ombro, a mão esquerda
// apoia a frente (lhIK = ponto da arma onde a mão esquerda segura), mira e dá o coice no disparo
const xbAim = (o = {}) => pose(stance(14, 12, -14, 14, { a: 10, hy: -18 + (o.hy ?? 0), z: o.z ?? 0 }), {
  spine: [(o.sx ?? 4), -6, 0], chest: [(o.cx ?? 2), -6, 0], neck: [0, 10, 0], head: [o.hd ?? -6, 18, 4],
  rarm: [o.rx ?? -56, o.ry ?? 24, o.rz ?? -40], rfore: [o.rf ?? -90, 0, 0],
  larm: [-60, 30, 10], lfore: [-60, 0, 0] }, blade(o.d ?? 0, o.l ?? 0, o.roll ?? 90));
const xbReady = xbAim({ rx: -24, ry: 10, rz: -14, rf: -70, d: 34, hd: -2, sx: 6, cx: 4 });
Object.assign(HERO_CLIPS_DEF, {
  besta: { label: 'Besta: mirar e disparar', family: 'besta', dur: 0.85, w: 0.36, s: 0.46, abs: ABS_R, lhIK: [0, 0.3, -0.02], keys: [
    [0, xbReady],
    [0.36, xbAim(), 'io'],
    [0.46, xbAim({ d: -16, rx: -62, rf: -98, sx: -2, cx: -4, z: -0.04, hd: -2 }), 'snap'],
    [0.66, xbAim({ d: -2 }), 'io'],
    [0.8, xbAim()],
    [1, xbReady],
  ] },
});

// ---------------------------------------------------------------- ESPERANDO A ARMA VOLTAR (4.9)
// Kusarigama: a mão esquerda puxa a corrente em puxões curtos, a foice fica em guarda atrás.
const chainPull = (k) => pose(stance(16, 14, -14, 16, { hy: -20, z: 0.02 }), blade(-40, -10, 0), {
  spine: [6 - k * 4, -8, 0], chest: [4 - k * 2, -6, 0], neck: [0, 6, 0], head: [-6, 16, 0],
  rarm: [-14, -20, -24], rfore: [-84, 0, 0],
  larm: [-62 + k * 26, 34 - k * 6, 6], lfore: [-40 - k * 46, 0, 0], lhand: [-10 + k * 20, 0, 0] });
// Bumerangue, machado, âncora: braço aberto à frente, pronta para pegar
const catchReady = (k) => pose(stance(16, 16, -14, 18, { hy: -10 + k * 4, z: 0.02 }), {
  spine: [8, -4, 0], chest: [6, -2, 0], neck: [0, 4, 0], head: [-8, 8, 0],
  rarm: [-62 - k * 6, 18, -12], rfore: [-26 - k * 8, 0, 0], rhand: [-20, 0, 0],
  larm: [-30, 26, 14], lfore: [-60, 0, 0] });
Object.assign(HERO_CLIPS_DEF, {
  esperar_corrente: { label: 'Kusarigama: puxando a corrente', family: 'especial', dur: 0.7, loop: true, abs: ABS_R, keys: [
    [0, chainPull(0)], [0.45, chainPull(1), 'out'], [0.75, chainPull(0.3), 'io'],
  ] },
  esperar_arma: { label: 'Esperando a arma voltar', family: 'especial', dur: 1.2, loop: true, abs: ['lthigh', 'rthigh'], keys: [
    [0, catchReady(0)], [0.5, catchReady(1), 'io'],
  ] },
});

// Kusarigama: o peso está na mão ESQUERDA — o arremesso é o espelho do arremesso normal, com a foice em guarda
HERO_CLIPS_DEF.kusari_arremesso = { ...HERO_CLIPS_DEF.arremesso, label: 'Kusarigama: lançar o peso', family: 'especial',
  abs: ['lthigh', 'rthigh', 'lhand', 'rhand'],
  keys: HERO_CLIPS_DEF.arremesso.keys.map(([t, p, e]) => [t, { ...mirror(p), rhand: [-36, -14, 0], rarm: [-20, -24, -40], rfore: [-86, 0, 0] }, e]) };

// ---------------------------------------------------------------- QUAL ANIMAÇÃO TOCA EM CADA GOLPE
// Os golpes do jogo têm um nome de animação (anim) — ver js/content/kits.js. Aqui cada nome aponta para uma das
// animações acima, conforme a arma: família 'espada' (espadas, adagas, lanças), 'machado' (machados e armas de
// ================================================================ 4.10: golpes próprios de cada tipo de arma
// ---- PUNHOS (manoplas, luvas, garras): guarda alta, jab, gancho e gancho por baixo
const fistGuard = pose(stance(14, 16, -14, 16, { hy: -20, a: 10 }), {
  spine: [8, 6, 0], chest: [6, 4, 0], neck: [0, 4, 0], head: [-8, 10, 0],
  rarm: [-28, 0, -32], rfore: [-98, 0, 0], larm: [-32, 0, 30], lfore: [-104, 0, 0] });
const jab = (side) => {
  const hit = pose(stance(26, 22, -18, 12, { hy: 14, z: 0.14, hx: 8, a: 10 }), {
    spine: [10, 14, 0], chest: [6, 10, 0], head: [-10, -18, 0],
    rarm: [-86, 4, -2], rfore: [-6, 0, 0], larm: [-32, 0, 30], lfore: [-104, 0, 0] });
  const wind = pose(stance(14, 18, -16, 20, { hy: -30, a: 10, hx: 4 }), {
    spine: [8, -10, 0], chest: [6, -6, 0], head: [-8, 24, 0],
    rarm: [-20, -14, -34], rfore: [-110, 0, 0], larm: [-32, 0, 30], lfore: [-104, 0, 0] });
  const k = [[0, fistGuard], [0.28, wind, 'out'], [0.4, hit, 'snap'], [0.55, hit], [1, fistGuard]];
  return side === 'L' ? k.map(([t, p, e]) => [t, mirror(p), e]) : k;
};
Object.assign(HERO_CLIPS_DEF, {
  soco_jab: { label: 'Punho: soco direto (direita)', family: 'punho', dur: 0.55, w: 0.28, s: 0.4, lagMul: 0.6, keys: jab('R') },
  soco_jab_e: { label: 'Punho: soco direto (esquerda)', family: 'punho', dur: 0.55, w: 0.28, s: 0.4, lagMul: 0.6, keys: jab('L') },
  soco_gancho: { label: 'Punho: gancho', family: 'punho', dur: 0.7, w: 0.32, s: 0.46, keys: [
    [0, fistGuard],
    [0.32, pose(stance(14, 22, -16, 24, { hy: -44, a: 12, hx: 6 }), {
      spine: [10, -18, 4], chest: [6, -14, 2], head: [-8, 36, 0],
      rarm: [-40, -40, -64], rfore: [-84, 0, 0], larm: [-32, 0, 30], lfore: [-104, 0, 0] }), 'out'],
    [0.46, pose(stance(24, 24, -18, 14, { hy: 34, z: 0.1, hx: 10, a: 12 }), {
      spine: [12, 26, -4], chest: [8, 18, 0], head: [-10, -30, 0],
      rarm: [-84, 52, -30], rfore: [-66, 0, 0], larm: [-32, 0, 30], lfore: [-104, 0, 0] }), 'snap'],
    [0.62, pose(stance(24, 24, -18, 14, { hy: 40, z: 0.1, hx: 10, a: 12 }), {
      spine: [12, 30, -4], chest: [8, 20, 0], head: [-10, -34, 0],
      rarm: [-80, 56, -30], rfore: [-70, 0, 0], larm: [-32, 0, 30], lfore: [-104, 0, 0] })],
    [1, fistGuard]] },
  soco_cima: { label: 'Punho: gancho por baixo (para cima)', family: 'punho', dur: 0.8, w: 0.36, s: 0.5, keys: [
    [0, fistGuard],
    [0.36, pose(stance(16, 36, -16, 38, { hy: -24, a: 14, hx: 14 }), {
      spine: [16, -12, 6], chest: [10, -8, 4], head: [-14, 20, 0],
      rarm: [6, -6, -26], rfore: [-110, 0, 0], larm: [-32, 0, 30], lfore: [-104, 0, 0] }), 'out'],
    [0.5, pose(stance(22, 6, -16, 6, { hy: 18, z: 0.1, up: 0.06, a: 10 }), {
      spine: [-8, 12, -4], chest: [-6, 8, 0], head: [-4, -14, 0],
      rarm: [-112, 10, -26], rfore: [-70, 0, 0], larm: [-30, 0, 30], lfore: [-104, 0, 0] }), 'snap'],
    [0.66, pose(stance(22, 8, -16, 8, { hy: 18, z: 0.1, up: 0.04, a: 10 }), {
      spine: [-6, 12, -4], chest: [-4, 8, 0], head: [-4, -14, 0],
      rarm: [-108, 10, -26], rfore: [-74, 0, 0], larm: [-30, 0, 30], lfore: [-104, 0, 0] })],
    [1, fistGuard]] },
});

// ---- ADAGAS EM PAR: corte de uma mão (a outra guarda), corte em X com as duas
const dualReady = pose(stance(16, 22, -14, 22, { hy: -16, a: 12, hx: 6 }), blade(30, -14, 0), bladeL(30, 14, 0), {
  spine: [10, 4, 0], chest: [6, 4, 0], head: [-10, 8, 0],
  rarm: [-30, 0, -24], rfore: [-70, 0, 0], larm: [-30, 0, 24], lfore: [-70, 0, 0] });
const ABS_D = ['lthigh', 'rthigh', 'rhand', 'lhand'];
const dualCut = (side) => {
  const k = [
    [0, dualReady],
    [0.26, pose(stance(14, 24, -16, 26, { hy: -36, a: 12, hx: 6 }), blade(-30, -120, 0), bladeL(30, 30, 0), {
      spine: [10, -16, 4], chest: [6, -12, 2], head: [-10, 30, 0],
      rarm: [-90, -70, -10], rfore: [-40, 0, 0], larm: [-40, 10, 26], lfore: [-90, 0, 0] }), 'out'],
    [0.4, pose(stance(26, 26, -18, 14, { hy: 26, z: 0.14, hx: 10, a: 12 }), blade(20, 70, 0), bladeL(30, 30, 0), {
      spine: [12, 20, -4], chest: [8, 14, 0], head: [-12, -26, 0],
      rarm: [-80, 50, 0], rfore: [-14, 0, 0], larm: [-36, 10, 28], lfore: [-96, 0, 0] }), 'snap'],
    [0.56, pose(stance(26, 26, -18, 14, { hy: 32, z: 0.14, hx: 10, a: 12 }), blade(40, 100, 0), bladeL(30, 30, 0), {
      spine: [12, 24, -4], chest: [8, 16, 0], head: [-12, -30, 0],
      rarm: [-62, 70, 6], rfore: [-24, 0, 0], larm: [-36, 10, 28], lfore: [-96, 0, 0] })],
    [1, dualReady]];
  return side === 'L' ? k.map(([t, p, e]) => [t, mirror(p), e]) : k;
};
Object.assign(HERO_CLIPS_DEF, {
  dupla_d: { label: 'Par de lâminas: corte da direita', family: 'dupla', dur: 0.6, w: 0.26, s: 0.4, abs: ABS_D, keys: dualCut('R') },
  dupla_e: { label: 'Par de lâminas: corte da esquerda', family: 'dupla', dur: 0.6, w: 0.26, s: 0.4, abs: ABS_D, keys: dualCut('L') },
  dupla_x: { label: 'Par de lâminas: corte em X', family: 'dupla', dur: 0.8, w: 0.34, s: 0.48, abs: ABS_D, keys: [
    [0, dualReady],
    [0.34, pose(stance(14, 26, -14, 26, { hy: -6, a: 14, hx: 2 }), blade(-60, -50, 0), bladeL(-60, 50, 0), {
      spine: [0, 0, 0], chest: [-6, 0, 0], head: [-4, 4, 0],
      rarm: [-130, -30, -30], rfore: [-50, 0, 0], larm: [-130, 30, 30], lfore: [-50, 0, 0] }), 'out'],
    [0.48, pose(stance(28, 32, -18, 16, { hy: 6, z: 0.16, hx: 18, a: 14 }), blade(34, -40, 0), bladeL(34, 40, 0), {
      spine: [16, 0, 0], chest: [10, 0, 0], head: [-16, 0, 0],
      rarm: [-50, -16, -34], rfore: [-20, 0, 0], larm: [-50, 16, 34], lfore: [-20, 0, 0] }), 'snap'],
    [0.66, pose(stance(28, 32, -18, 16, { hy: 6, z: 0.16, hx: 18, a: 14 }), blade(40, -50, 0), bladeL(40, 50, 0), {
      spine: [18, 0, 0], chest: [10, 0, 0], head: [-16, 0, 0],
      rarm: [-40, -20, -40], rfore: [-24, 0, 0], larm: [-40, 20, 40], lfore: [-24, 0, 0] })],
    [1, dualReady]] },
});

// ---- HASTES (lança, tridente, bastão...): estocada com as duas mãos e giro da haste
const poleReady = pose(stance(18, 16, -16, 18, { hy: -40, a: 14 }), blade(-8, 40, 0), {
  spine: [6, -6, 0], chest: [4, -6, 0], head: [-6, 40, 0],
  rarm: [-10, -10, -16], rfore: [-80, 0, 0], larm: [-50, 40, 10], lfore: [-40, 0, 0] });
Object.assign(HERO_CLIPS_DEF, {
  haste_estocada: { label: 'Haste: estocada com as duas mãos', family: 'haste', dur: 0.8, w: 0.32, s: 0.46, abs: ABS_R, lhIK: [0, 0.55, 0], keys: [
    [0, poleReady],
    [0.32, pose(stance(14, 20, -18, 26, { hy: -50, z: -0.08, a: 14 }), blade(-4, 46, 0), {
      spine: [4, -10, 0], chest: [2, -8, 0], head: [-6, 50, 0],
      rarm: [16, -16, -20], rfore: [-90, 0, 0], larm: [-30, 40, 10], lfore: [-60, 0, 0] }), 'out'],
    [0.46, pose(stance(38, 30, -30, 4, { hy: -30, z: 0.34, hx: 12, a: 14 }), blade(0, 24, 0), {
      spine: [10, -4, 0], chest: [6, -4, 0], head: [-16, 30, 0],
      rarm: [-60, 6, -10], rfore: [-30, 0, 0], larm: [-70, 30, 10], lfore: [-10, 0, 0] }), 'snap'],
    [0.62, pose(stance(38, 30, -30, 6, { hy: -30, z: 0.32, hx: 12, a: 14 }), blade(2, 24, 0), {
      spine: [10, -4, 0], chest: [6, -4, 0], head: [-16, 30, 0],
      rarm: [-58, 6, -10], rfore: [-34, 0, 0], larm: [-68, 30, 10], lfore: [-14, 0, 0] })],
    [1, poleReady]] },
  // foice: puxa a lâmina de trás para frente, ceifando rente ao chão, com o corpo baixando
  foice_ceifa: { label: 'Foice: ceifar', family: 'haste', dur: 1.0, w: 0.38, s: 0.52, abs: ABS_R, lhIK: [0, 0.45, 0], keys: [
    [0, poleReady],
    [0.38, pose(stance(14, 22, -18, 26, { hy: -60, a: 14, hx: 4 }), blade(-40, -150, 0), {
      spine: [6, -24, 4], chest: [4, -18, 2], head: [-8, 60, 0],
      rarm: [-60, -90, -20], rfore: [-50, 0, 0], larm: [-70, -40, 10], lfore: [-40, 0, 0] }), 'out'],
    [0.46, pose(stance(22, 30, -20, 26, { hy: -20, z: 0.05, hx: 10, a: 15 }), blade(-6, -40, 0), {
      spine: [12, -4, 0], chest: [6, -2, 0], head: [-14, 20, 0],
      rarm: [-74, -24, -36], rfore: [-30, 0, 0], larm: [-72, 14, 12], lfore: [-36, 0, 0] }), 'in'],
    [0.52, pose(stance(30, 40, -22, 24, { hy: 20, z: 0.12, hx: 18, a: 16 }), blade(26, 40, 0), {
      spine: [18, 18, -4], chest: [10, 12, 0], head: [-20, -20, 0],
      rarm: [-66, 30, -14], rfore: [-20, 0, 0], larm: [-50, 50, 10], lfore: [-30, 0, 0] }), 'snap'],
    [0.7, pose(stance(30, 40, -22, 24, { hy: 34, z: 0.12, hx: 18, a: 16 }), blade(22, 74, 0), {
      spine: [18, 26, -4], chest: [10, 16, 0], head: [-20, -30, 0],
      rarm: [-58, 44, -8], rfore: [-30, 0, 0], larm: [-58, 62, 10], lfore: [-40, 0, 0] })],
    [1, poleReady]] },
});

// ---- FLORETE / GUARDA-CHUVA: estocada longa de esgrima (avança, braço de trás para cima)
const fenceReady = pose(stance(10, 14, -10, 16, { hy: -60, a: 16 }), blade(-6, 60, 0), {
  spine: [4, -8, 0], chest: [2, -6, 0], head: [-4, 60, 0],
  rarm: [-40, 10, -10], rfore: [-40, 0, 0], larm: [16, 0, 46], lfore: [-104, 0, 0] });
Object.assign(HERO_CLIPS_DEF, {
  florete_estocada: { label: 'Florete: estocada de esgrima', family: 'esgrima', dur: 0.7, w: 0.28, s: 0.42, abs: ABS_R, keys: [
    [0, fenceReady],
    [0.28, pose(stance(8, 22, -12, 26, { hy: -62, z: -0.06, a: 16 }), blade(-10, 62, 0), {
      spine: [2, -8, 0], chest: [0, -6, 0], head: [-4, 62, 0],
      rarm: [-30, 16, -10], rfore: [-70, 0, 0], larm: [20, 0, 50], lfore: [-110, 0, 0] }), 'out'],
    [0.42, pose(stance(46, 38, -36, 2, { hy: -56, z: 0.42, hx: 10, a: 16 }), blade(2, 58, 0), {
      spine: [6, -6, 0], chest: [4, -6, 0], head: [-12, 56, 0],
      rarm: [-88, 54, 0], rfore: [-2, 0, 0], larm: [40, 0, 40], lfore: [-20, 0, 0] }), 'snap'],
    [0.6, pose(stance(46, 38, -36, 4, { hy: -56, z: 0.4, hx: 10, a: 16 }), blade(4, 58, 0), {
      spine: [6, -6, 0], chest: [4, -6, 0], head: [-12, 56, 0],
      rarm: [-86, 54, 0], rfore: [-6, 0, 0], larm: [40, 0, 40], lfore: [-24, 0, 0] })],
    [1, fenceReady]] },
});

// ---- KATANA: saque rápido (iai) — mão na bainha à esquerda e corte horizontal num golpe só
const iaiReady = pose(stance(18, 26, -16, 26, { hy: -20, a: 14, hx: 8 }), blade(70, 160, 0), {
  spine: [10, -6, 0], chest: [6, -4, 0], head: [-10, 20, 0],
  rarm: [-30, 50, 20], rfore: [-80, 0, 0], larm: [-10, 20, 10], lfore: [-80, 0, 0] });
Object.assign(HERO_CLIPS_DEF, {
  katana_iai: { label: 'Katana: saque (iai)', family: 'katana', dur: 0.9, w: 0.42, s: 0.5, abs: ABS_R, keys: [
    [0, swReady],
    [0.3, iaiReady, 'io'],
    [0.42, iaiReady],
    [0.5, pose(stance(40, 34, -26, 8, { hy: 30, z: 0.3, hx: 12, a: 14 }), blade(4, -70, 0), {
      spine: [12, 26, -4], chest: [8, 16, 0], head: [-14, -30, 0],
      rarm: [-82, -60, -10], rfore: [-4, 0, 0], larm: [10, -10, 20], lfore: [-60, 0, 0] }), 'snap'],
    [0.72, pose(stance(40, 34, -26, 8, { hy: 32, z: 0.3, hx: 12, a: 14 }), blade(10, -90, 0), {
      spine: [12, 28, -4], chest: [8, 18, 0], head: [-14, -32, 0],
      rarm: [-76, -76, -10], rfore: [-8, 0, 0], larm: [10, -10, 20], lfore: [-60, 0, 0] })],
    [1, swReady]] },
});

// ---- CHICOTE / INCENSÁRIO: braço sobe por trás da cabeça e estala à frente
const whipReady = pose(stance(14, 14, -12, 14, { hy: -18 }), blade(30, -20, 0), {
  spine: [6, 4, 0], chest: [4, 4, 0], head: [-4, 10, 0],
  rarm: [-10, 0, -20], rfore: [-50, 0, 0], larm: [-20, 0, 20], lfore: [-50, 0, 0] });
Object.assign(HERO_CLIPS_DEF, {
  chicote_estalo: { label: 'Chicote: estalo', family: 'chicote', dur: 0.75, w: 0.36, s: 0.48, abs: ABS_R, keys: [
    [0, whipReady],
    [0.36, pose(stance(12, 18, -18, 24, { hy: -30, z: -0.06 }), blade(-150, -20, 0), {
      spine: [-6, -10, 6], chest: [-6, -8, 4], head: [0, 24, 0],
      rarm: [-140, -30, -60], rfore: [-60, 0, 0], larm: [-40, 10, 30], lfore: [-40, 0, 0] }), 'out'],
    [0.48, pose(stance(30, 26, -22, 10, { hy: 14, z: 0.16, hx: 12 }), blade(20, 6, 0), {
      spine: [14, 12, -2], chest: [8, 8, 0], head: [-12, -14, 0],
      rarm: [-80, 10, -10], rfore: [-4, 0, 0], larm: [-10, -10, 30], lfore: [-50, 0, 0] }), 'snap'],
    [0.66, pose(stance(30, 26, -22, 10, { hy: 16, z: 0.16, hx: 12 }), blade(40, 6, 0), {
      spine: [14, 12, -2], chest: [8, 8, 0], head: [-12, -14, 0],
      rarm: [-60, 10, -10], rfore: [-10, 0, 0], larm: [-10, -10, 30], lfore: [-50, 0, 0] })],
    [1, whipReady]] },
});

// ---- INSTRUMENTOS (harpa, flauta, sino, tambores, concha): toca com o corpo no ritmo
const musReady = pose(stance(12, 10, -10, 10, { hy: -10 }), {
  spine: [2, 4, 0], chest: [0, 2, 0], head: [-6, 6, 0],
  rarm: [-14, 10, -16], rfore: [-70, 0, 0], larm: [-34, 30, 4], lfore: [-74, 0, 0] });
const musBeat = (k) => pose(stance(14, 18 + k * 8, -12, 14, { hy: -10 + k * 14, up: k * 0.02 }), {
  spine: [4 - k * 8, 4 + k * 8, 0], chest: [2 - k * 6, 2 + k * 6, 0], head: [-10 + k * 16, 6 - k * 10, k * 8],
  rarm: [-10 - k * 6, 10, -18], rfore: [-66 - k * 6, 0, 0], larm: [-34 - k * 8, 30 - k * 20, 8], lfore: [-80 + k * 20, 0, 0] });
Object.assign(HERO_CLIPS_DEF, {
  tocar: { label: 'Instrumento: tocar (a magia sai da música)', family: 'musica', dur: 0.9, w: 0.3, s: 0.5, keys: [
    [0, musReady], [0.18, musBeat(0.6)], [0.3, musBeat(-0.3)], [0.5, musBeat(1), 'snap'], [0.7, musBeat(0.2)], [1, musReady]] },
});

// ---- ESCUDO: empurrão com o escudo à frente (o corpo inteiro vai junto)
const shieldReady = pose(stance(16, 18, -14, 18, { hy: 20, a: 12, hx: 4 }), blade(38, 8, 0), bladeL(10, 20, -90), {
  spine: [8, 6, 0], chest: [4, 4, 0], head: [-8, -16, 0],
  rarm: [-12, 0, -12], rfore: [-46, 0, 0], larm: [-34, 8, 34], lfore: [-80, 0, 0] });
Object.assign(HERO_CLIPS_DEF, {
  escudo_empurrao: { label: 'Escudo: empurrão', family: 'escudo', dur: 0.8, w: 0.34, s: 0.46, abs: ABS_D, keys: [
    [0, shieldReady],
    [0.34, pose(stance(12, 26, -18, 30, { hy: 34, z: -0.08, a: 12, hx: 8 }), blade(40, 8, 0), bladeL(34, 30, -90), {
      spine: [10, 10, 0], chest: [6, 8, 0], head: [-10, -26, 0],
      rarm: [-10, 0, -14], rfore: [-50, 0, 0], larm: [-4, 20, 40], lfore: [-66, 0, 0] }), 'out'],
    [0.46, pose(stance(40, 34, -30, 6, { hy: 30, z: 0.4, hx: 16, a: 12 }), blade(40, 8, 0), bladeL(16, 10, -90), {
      spine: [16, 8, 0], chest: [10, 6, 0], head: [-18, -20, 0],
      rarm: [10, 0, -14], rfore: [-40, 0, 0], larm: [-54, 6, 20], lfore: [-40, 0, 0] }), 'snap'],
    [0.62, pose(stance(40, 34, -30, 8, { hy: 30, z: 0.38, hx: 16, a: 12 }), blade(40, 8, 0), bladeL(16, 10, -90), {
      spine: [16, 8, 0], chest: [10, 6, 0], head: [-18, -20, 0],
      rarm: [10, 0, -14], rfore: [-40, 0, 0], larm: [-52, 6, 20], lfore: [-44, 0, 0] })],
    [1, shieldReady]] },
});

// ---- CHUTE (sabre, bastão): equilíbrio numa perna e chute frontal
Object.assign(HERO_CLIPS_DEF, {
  chute: { label: 'Chute frontal', family: 'especial', dur: 0.8, w: 0.34, s: 0.46, abs: ['lthigh', 'rthigh', 'rhand'], walk: false, keys: [
    [0, swReady],
    [0.34, pose(stance(4, 10, -4, 10, { hy: -10, z: -0.04 }), blade(-20, 10, 0), {
      spine: [-4, 0, 0], chest: [-2, 0, 0], head: [-2, 6, 0],
      rthigh: [-70, 0, -6], rshin: [100, 0, 0], rfoot: [30, 0, 0],
      rarm: [-20, -10, -40], rfore: [-60, 0, 0], larm: [-20, 10, 40], lfore: [-60, 0, 0] }), 'out'],
    [0.46, pose(stance(4, 8, -4, 8, { hy: -6, z: 0.04 }), blade(-20, 10, 0), {
      spine: [-12, 0, 0], chest: [-6, 0, 0], head: [6, 4, 0],
      rthigh: [-86, 0, -6], rshin: [6, 0, 0], rfoot: [-10, 0, 0],
      rarm: [-10, -10, -50], rfore: [-50, 0, 0], larm: [-10, 10, 50], lfore: [-50, 0, 0] }), 'snap'],
    [0.62, pose(stance(4, 8, -4, 8, { hy: -6, z: 0.04 }), blade(-20, 10, 0), {
      spine: [-10, 0, 0], chest: [-6, 0, 0], head: [4, 4, 0],
      rthigh: [-60, 0, -6], rshin: [70, 0, 0], rfoot: [20, 0, 0],
      rarm: [-10, -10, -46], rfore: [-50, 0, 0], larm: [-10, 10, 46], lfore: [-50, 0, 0] })],
    [1, swReady]] },
});


// duas mãos) ou 'cajado' (cajados e orbes).
const BY_ANIM = {
  slashR: 'espada_1', sweepR: 'espada_1', whipR: 'espada_1', fanR: 'espada_1', twinR: 'espada_1', hook: 'espada_1', reapR: 'espada_1',
  slashL: 'espada_2', sweepL: 'espada_2', whipL: 'espada_2', fanL: 'espada_2', twinL: 'espada_2',
  thrust: 'espada_3', stab: 'espada_3', stab2: 'espada_3', spear: 'espada_3', jabR: 'espada_3', jabL: 'espada_3', dash: 'espada_3',
  iai: 'espada_3', iaiheavy: 'espada_3', cross: 'espada_3', flurry: 'espada_3', blink: 'espada_3', twinX: 'espada_3', kick: 'espada_3',
  overhead: 'espada_4', execute: 'espada_4', slam: 'espada_4', plant: 'espada_4', stomp: 'espada_4', bash: 'espada_4',
  uppercut: 'espada_5',
  axeR: 'machado_1', axeL: 'machado_1',
  spin: 'giro', whirl: 'giro', sweep: 'giro', reap: 'giro', reapL: 'giro', twirl: 'giro',
  cast: 'magia', book: 'magia', ring: 'magia', strum: 'magia',
  bigcast: 'canalizar', raise: 'canalizar', channel: 'canalizar', summon: 'canalizar', pray: 'canalizar', heal: 'canalizar',
  throw: 'arremesso', throw2: 'arremesso', toss: 'arremesso', volley: 'arremesso', aim: 'arremesso', draw: 'arremesso',
  leap: 'salto', pounce: 'salto', vault: 'salto', flip: 'salto',
  shout: 'grito',
};
const SHOOT = { draw: 1, volley: 1, aim: 1, throw: 1, toss: 1, throw2: 1, cast: 1 };
// troca conforme a família da arma
const BY_FAMILY = {
  kusari: { arremesso: 'kusari_arremesso' },
  machado: { espada_1: 'machado_1', espada_4: 'machado_2', espada_5: 'machado_1' },
  cajado: { magia: 'cajado_1', canalizar: 'cajado_2', espada_4: 'cajado_3', espada_1: 'machado_1', espada_2: 'machado_1' },
};
const BOWS = new Set(['bow', 'longbow', 'sunbow', 'windbow']);
// 4.10: famílias com golpes próprios
const FAM_MODEL = {
  punho: ['gauntlets', 'skygauntlets', 'firegloves'],
  dupla: ['twinfangs', 'twindaggers', 'icedaggers', 'coraldaggers', 'khopesh', 'sai', 'tonfa', 'claws', 'jackalclaws', 'fans', 'chakram'],
  esgrima: ['rapier', 'umbrella'], katana: ['katana'], chicote: ['whip', 'censer'],
  musica: ['harp', 'flute', 'bell', 'drums', 'conch'], escudo: ['swordshield', 'stormshield'],
};
const MODEL_FAM = {}; for (const [f, ms] of Object.entries(FAM_MODEL)) for (const m of ms) MODEL_FAM[m] = f;
const SCYTHES = new Set(['scythe', 'eclipsescythe']);
// golpe do jogo → animação própria da família
const SPECIAL = {
  punho: { jabR: 'soco_jab', jabL: 'soco_jab_e', thrust: 'soco_jab', flurry: 'soco_jab_e', dash: 'soco_jab', hook: 'soco_gancho', uppercut: 'soco_cima' },
  dupla: { twinR: 'dupla_d', twinL: 'dupla_e', twinX: 'dupla_x', fanR: 'dupla_d', fanL: 'dupla_e', stab: 'dupla_d', stab2: 'dupla_e', cross: 'dupla_x', flurry: 'dupla_x', slashR: 'dupla_d', slashL: 'dupla_e' },
  haste: { spear: 'haste_estocada', thrust: 'haste_estocada', dash: 'haste_estocada', reap: 'foice_ceifa', reapL: 'foice_ceifa' },
  esgrima: { stab: 'florete_estocada', stab2: 'florete_estocada', thrust: 'florete_estocada', flurry: 'florete_estocada' },
  katana: { iai: 'katana_iai', iaiheavy: 'katana_iai' },
  chicote: { whipR: 'chicote_estalo', whipL: 'chicote_estalo' },
  musica: { strum: 'tocar', ring: 'tocar', cast: 'tocar', stomp: 'tocar', slam: 'tocar' },
  escudo: { bash: 'escudo_empurrao' },
};
export function heroFamily(wtype, grip, model) {
  if (BOWS.has(model)) return 'arco';
  if (model === 'crossbow') return 'besta';
  if (model === 'kusarigama') return 'kusari';
  if (MODEL_FAM[model]) return MODEL_FAM[model];
  if (grip === 'pole') return SCYTHES.has(model) ? 'foice' : 'haste';
  if (wtype === 'staff' || grip === 'staff' || grip === 'orb') return 'cajado';
  if (wtype === 'axe' || grip === 'two') return 'machado';
  return 'espada';
}
// anim do jogo + arma → nome da animação feita à mão (ou null)
export function pickHeroClip(anim, family, kind) {
  // 4.9: arco e besta têm animações próprias de tiro (antes usavam a de arremesso, como quem joga uma pedra)
  if (family === 'arco' && SHOOT[anim]) return anim === 'volley' ? 'arco_chuva' : 'arco_tiro';
  if (family === 'besta' && SHOOT[anim]) return 'besta';
  // 4.10: cada tipo de arma com o seu golpe (soco, par de lâminas, haste, esgrima, iai, chicote, música, escudo)
  const sp = SPECIAL[family === 'foice' ? 'haste' : family]?.[anim]; if (sp) return sp;
  if (anim === 'kick') return 'chute';
  let c = BY_ANIM[anim];
  if (!c) c = kind === 'heavy' ? 'espada_4' : kind === 'skill' ? 'magia' : 'espada_1';
  if (anim === 'bigcast' && family === 'cajado') return 'cajado_2';
  return BY_FAMILY[family]?.[c] || c;
}
