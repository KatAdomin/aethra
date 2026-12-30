// Solo de bateria no controle remoto: um canal por batida, do 01 ao 41. E a parede de TVs, com os 41 ao mesmo tempo.
/** O instante de cada um (quadro da cena de MVP). */
export const PICO = [96, 95, 76, 72, 48, 60, 95, 58, 74, 84, 70, 97, 60, 58, 84, 36, 108, 74, 72, 60, 84, 98, 60, 97, 50, 34, 72, 73, 98, 72, 110, 34, 60, 48, 84, 62, 35, 48, 36, 72, 72];
const o = {}, pad = i => String(i + 1).padStart(2, '0'), LOOK = { exp: 0.62, con: 0.34, sat: 1.12, bloom: 0.16, streak: 0.05, paint: 0, vig: 0.25 };
PICO.forEach((t, i) => { const scene = 'character' + pad(i); o['zap.c' + pad(i)] = { scene, from: (t - 2) / 24, dur: 7, n: 3, hand: 0.6, light: {}, look: LOOK }; o['mur.c' + pad(i)] = { scene, from: Math.max(0, t - 26) / 24, dur: 48, n: 2, hand: 0.6, light: {}, look: LOOK }; });
// o melhor da partida, no canal de esporte
o['mvp.a'] = { scene: 'character41', from: 62 / 24, dur: 48, n: 4, hand: 0.6, light: {}, look: LOOK }; export default o;
