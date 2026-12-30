// Poses e golpes: transforma os quadros escritos em cada personagem em curvas prontas para tocar.
// Um golpe escrito com três ou quatro poses ganha aqui o que um animador faria à mão: antecipação antes da batida,
// passagem macia entre poses, pose parada que continua viva e atraso entre quadril, ombro, cotovelo e mão.

// abreviações usadas nas poses -> ossos do modelo
export const BONES = { hp: 'hips', sp: 'spine', ch: 'chest', nk: 'neck', hd: 'head', uL: 'upperArmL', lL: 'lowerArmL', hL: 'handL', uR: 'upperArmR', lR: 'lowerArmR', hR: 'handR', tL: 'upperLegL', kL: 'lowerLegL', fL: 'footL', tR: 'upperLegR', kR: 'lowerLegR', fR: 'footR' };
export const K = Object.keys(BONES), IX = Object.fromEntries(K.map((k, i) => [k, i * 3])), POS = K.length * 3, N = POS + 3, PARTS = K.length + 1;   // últimos 3: deslocamento do quadril
const LEGS = new Set(['tL', 'kL', 'fL', 'tR', 'kR', 'fR', 'hp', 'pos']);
const at = k => { const o = k === 'pos' ? POS : IX[k]; if (o === undefined) throw new Error('osso ' + k); return o; };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const smooth = t => t * t * (3 - 2 * t);
const EASE = { out: t => 1 - (1 - t) ** 3, in: t => t * t * t, io: smooth, lin: t => t, back: t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2 };

/** Pose {osso:[x,y,z], pos:[x,y,z]} -> vetor; o que ela não cita vem da base. */
export function compile(pose, base = null) {
  const v = base ? base.slice() : new Float32Array(N);
  for (const k in pose) { if (k === 'ease') continue; const o = at(k); v[o] = pose[k][0]; v[o + 1] = pose[k][1]; v[o + 2] = pose[k][2]; }
  return v;
}
// quanto cada parte se atrasa em relação ao quadril, em segundos: o golpe nasce no quadril e termina na mão
const LAG = { sp: 0.008, ch: 0.016, nk: 0.03, hd: 0.036, uL: 0.022, lL: 0.04, hL: 0.058, uR: 0.022, lR: 0.04, hR: 0.058 }, LEAD = 0.026;
const lag = new Float32Array(PARTS); K.forEach((k, i) => { lag[i] = LAG[k] || 0; });
const PREP = 0.09;   // no máximo quanto da batida vira antecipação

/** Golpe: quadros [tempo, pose]. O que um quadro não cita mantém o valor do anterior. idle: pose de volta para golpes com `end`. */
export function compileClip(c, idle) {
  if (c.compiled) return c; const mask = new Uint8Array(N), keys = c.keys.slice();
  if (c.end && !c.closed) { const last = {}; for (const [, p] of keys) for (const b in p) if (b !== 'ease') last[b] = idle?.[b] || [0, 0, 0]; keys.push([c.end, last]); }
  const F = []; let prev = null; for (const [t, p] of keys) { for (const k in p) if (k !== 'ease') { const o = at(k); mask[o] = mask[o + 1] = mask[o + 2] = LEGS.has(k) ? 2 : 1; } prev = compile(p, prev); F.push({ t, v: prev, e: p.ease || 'io', hold: F.length > 0 && !Object.keys(p).some(k => k !== 'ease') }); }
  // pose parada: segue um pouco na direção em que vinha, em vez de congelar
  if (!c.raw) for (let i = 2; i < F.length; i++) { const f = F[i]; if (!f.hold || f.t - F[i - 1].t < 0.07) continue; const a = F[i - 2].v, b = F[i - 1].v, k = Math.min(0.09, (f.t - F[i - 1].t) * 0.35); f.v = b.map((x, j) => x + clamp((x - a[j]) * k, j >= POS ? -0.02 : -0.13, j >= POS ? 0.02 : 0.13)); }
  // inclinação de cada quadro: a pose do meio do caminho é atravessada, não visitada
  for (let i = 0; i < F.length; i++) {
    const f = F[i], a = F[i - 1], b = F[i + 1]; f.m = new Float32Array(N); if (c.raw || !a || !b || f.e !== 'io' || b.e !== 'io') continue; const h0 = f.t - a.t, h1 = b.t - f.t;
    for (let j = 0; j < N; j++) { const p = (f.v[j] - a.v[j]) / h0, q = (b.v[j] - f.v[j]) / h1; if (p * q > 0) f.m[j] = 2 * p * q / (p + q); }
  }
  c.frames = F; c.mask = mask; c.len = F[F.length - 1].t; c.compiled = true; return c;
}
/** Valor de cada osso no tempo t. drag: quanto o corpo se atrasa em cadeia (0 = tudo junto). */
export function sample(c, t, out, drag = 1) {
  const F = c.frames, n = F.length - 1; if (c.raw) drag = 0;
  for (let b = 0, i = 0, was = -1; b < PARTS; b++) {
    const q = clamp(t + (LEAD - lag[b]) * drag, 0, c.len); if (was < 0 || q < was) i = 0; was = q; while (i < n && F[i + 1].t <= q) i++;
    const A = F[i], B = F[Math.min(i + 1, n)], h = B.t - A.t, o = b * 3; if (A === B || h <= 0) { for (let j = o; j < o + 3; j++) out[j] = A.v[j]; continue; }
    const u = (q - A.t) / h;
    if (B.e === 'io' && !c.raw) { const u2 = u * u, u3 = u2 * u, h1 = 3 * u2 - 2 * u3, m0 = (u3 - 2 * u2 + u) * h, m1 = (u3 - u2) * h; for (let j = o; j < o + 3; j++) out[j] = A.v[j] + (B.v[j] - A.v[j]) * h1 + A.m[j] * m0 + B.m[j] * m1; continue; }
    let k; const w = !c.raw && (B.e === 'out' || B.e === 'back') ? Math.min(0.45, PREP / h) : 0;   // antes de soltar, recolhe mais um pouco
    if (u < w) k = -0.13 * Math.sin(Math.PI * 0.5 * (u / w)) * (b === PARTS - 1 ? 0.5 : 1); else { const s = w ? (u - w) / (1 - w) : u; k = EASE[B.e](s); if (w) k = -0.13 + 1.13 * k; if (w && b === PARTS - 1) k = Math.max(k, -0.065); }
    for (let j = o; j < o + 3; j++) out[j] = A.v[j] + (B.v[j] - A.v[j]) * k;
  }
  return out;
}
