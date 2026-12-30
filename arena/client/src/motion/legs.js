// Pernas: o pé que está no chão fica no chão. Aqui se decide onde cada pé pisa e se dobra a perna para alcançá-lo.
import { clamp, smooth } from './clip.js';
const { sin, cos, atan2, acos, sqrt, hypot, min, max, PI } = Math, TAU = PI * 2;

/** Medidas de uma perna, tiradas do esqueleto em repouso. */
export function measure(bones, s, hipY) {
  const t = bones['upperLeg' + s].position, k = bones['lowerLeg' + s].position, f = bones['foot' + s].position;
  return { t: [t.x, t.y, t.z], a: [k.x, k.y, k.z], b: [f.x, f.y, f.z], home: [t.x + k.x + f.x, hipY + t.y + k.y + f.y, t.z + k.z + f.z], len: hypot(k.x, k.y, k.z) + hypot(f.x, f.y, f.z), s: s === 'L' ? 1 : -1 };
}
// rotação XYZ (a mesma ordem dos ossos) aplicada a um vetor, e a inversa
const V = [0, 0, 0];
export function turn(x, y, z, v, o = V) {
  let a = v[0] * cos(z) - v[1] * sin(z), b = v[0] * sin(z) + v[1] * cos(z), c = v[2]; const d = a * cos(y) + c * sin(y); c = c * cos(y) - a * sin(y); o[0] = d; o[1] = b * cos(x) - c * sin(x); o[2] = b * sin(x) + c * cos(x); return o;
}
export function unturn(x, y, z, v, o = V) {
  const b = v[1] * cos(x) + v[2] * sin(x), c = v[2] * cos(x) - v[1] * sin(x), a = v[0] * cos(y) - c * sin(y), d = c * cos(y) + v[0] * sin(y); o[0] = a * cos(z) + b * sin(z); o[1] = b * cos(z) - a * sin(z); o[2] = d; return o;
}
const P = [0, 0, 0], Q = [0, 0, 0];
/** Onde o tornozelo fica com estes ângulos. hip: quadril (3 ângulos), hx..hz: posição do quadril. th, k: coxa e joelho. */
export function ankle(L, hip, hx, hy, hz, th, k, o) {
  P[0] = L.b[0]; P[1] = L.b[1] * cos(k) - L.b[2] * sin(k); P[2] = L.b[1] * sin(k) + L.b[2] * cos(k); for (let i = 0; i < 3; i++) P[i] += L.a[i]; turn(th[0], th[1], th[2], P, Q); for (let i = 0; i < 3; i++) Q[i] += L.t[i]; turn(hip[0], hip[1], hip[2], Q, P); o[0] = P[0] + hx; o[1] = P[1] + hy; o[2] = P[2] + hz; return o;
}
/** Dobra a perna até o tornozelo chegar em (x, y, z). Escreve [coxa x, z, joelho] em out; ty é o giro da coxa, que não muda. */
export function reach(L, hip, hx, hy, hz, x, y, z, ty, out) {
  P[0] = x - hx; P[1] = y - hy; P[2] = z - hz; unturn(hip[0], hip[1], hip[2], P, Q); let dx = Q[0] - L.t[0], dy = Q[1] - L.t[1], dz = Q[2] - L.t[2]; const { a, b } = L, top = L.len * 0.997, D = hypot(dx, dy, dz); if (D > top) { const q = top / D; dx *= q; dy *= q; dz *= q; }
  const d2 = dx * dx + dy * dy + dz * dz, A = a[0] * a[0] + a[1] * a[1] + a[2] * a[2], B = b[0] * b[0] + b[1] * b[1] + b[2] * b[2], u = a[1] * b[1] + a[2] * b[2], w = a[2] * b[1] - a[1] * b[2], M = hypot(u, w);
  const k = clamp(atan2(w, u) + acos(clamp(((d2 - A - B) / 2 - a[0] * b[0]) / M, -1, 1)), 0.015, 2.5);
  const vx = a[0] + b[0], vy = a[1] + b[1] * cos(k) - b[2] * sin(k), vz = a[2] + b[1] * sin(k) + b[2] * cos(k), R = hypot(vx, vy), q = clamp((dx - sin(ty) * vz) / cos(ty) / R, -1, 1), rz = atan2(-vy, vx) - acos(q);
  const y1 = vx * sin(rz) + vy * cos(rz), x1 = vx * cos(rz) - vy * sin(rz), z1 = vz * cos(ty) - x1 * sin(ty); let rx = atan2(dz, dy) - atan2(z1, y1); if (rx > PI) rx -= TAU; if (rx < -PI) rx += TAU; out[0] = rx; out[1] = rz; out[2] = k; return out;
}

/** Jeito de correr. Tudo aqui pode ser trocado em `gait`, no arquivo do personagem. */
export const GAIT = {
  span: 1.18,     // maior passo no chão, em comprimentos de perna: saia longa pede menos
  duty: 0.32,     // parte do passo com o pé no chão: pouco = salta, muito = arrasta
  kick: 0.26,     // quanto o calcanhar sobe atrás
  lift: 0.13,     // quanto o pé sobe na frente
  width: 0.62,    // distância entre os pés: 0 pisa em linha, 1 pisa na largura do corpo
  toe: 0,         // pontas para fora
  heel: 0.3,      // entra com o calcanhar (0 = na ponta do pé)
  sway: 0.02,     // o quadril vai para cima do pé que apoia
  roll: 0.07,     // o quadril cai do lado da perna solta
  twist: 0.16,    // o quadril gira com a perna
  coil: 0.2,      // o peito gira ao contrário
  crouch: 0.045,  // corre baixo
  head: 0.75,     // quanto a cabeça se mantém firme (1 = nem se mexe)
};
const bump = (u, c) => u <= 0 || u >= 1 ? 0 : sin(PI * u ** (Math.log(0.5) / Math.log(c))) ** 1.4;
/** Caminho de um pé durante um passo. u: 0 no toque, 1 no toque seguinte. S: quanto o chão corre com o pé apoiado. Devolve [frente, altura, ponta para baixo]. */
export function step(u, S, G, S0, o, d = G.duty) {
  if (u < d) { const q = u / d; o[0] = (0.46 - q) * S; o[1] = 0; o[2] = q < 0.22 ? -G.heel * (1 - q / 0.22) : q > 0.5 ? ((q - 0.5) / 0.5) ** 1.6 * 0.8 : 0; return o; }
  const q = (u - d) / (1 - d), q2 = q * q, q3 = q2 * q, m = -S / d * (1 - d) * 0.3, z0 = -0.54 * S, z1 = 0.46 * S;
  o[0] = z0 + (z1 - z0) * (3 * q2 - 2 * q3) + (q3 - 2 * q2 + q) * m + (q3 - q2) * m; o[1] = (G.kick * bump(q, 0.33) + G.lift * bump(q, 0.7)) * S0; o[2] = q < 0.28 ? 0.8 + 0.5 * smooth(q / 0.28) * S0 : q < 0.72 ? (0.8 + 0.5 * S0) * (1 - smooth((q - 0.28) / 0.44)) - G.heel * smooth((q - 0.28) / 0.44) : -G.heel; return o;
}
/** O tornozelo sobe quando o pé se apoia só na ponta ou só no calcanhar. */
export const rise = p => p > 0 ? 0.135 * sin(min(p, 1.4)) : 0.05 * sin(max(p, -1)) * -1;
