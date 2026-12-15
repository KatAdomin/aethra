// heroArmorStyles.js — 4.12: formas das armaduras moldadas nos personagens novos (feminino e masculino).
// Cada estilo recebe o "kit" K (ver js/heroArmor.js) com as medidas do corpo e ferramentas:
//   K.shell — recorte da pele inflado (encaixa no corpo e acompanha as animações, inclusive dedos)
//   K.loft  — peça rodada em volta de um eixo (cúpula de elmo, saia, aba de chapéu, cano de bota)
//   K.deco  — enfeite preso a um osso (crista, chifre, joia, pena...)
// Cores: K.c1 (principal), K.c2 (detalhe), K.glow (brilho, se a peça tiver).
// Tudo é medido no próprio corpo (cabeça, ombros, cintura...), por isso serve no corpo feminino e no masculino.
import * as THREE from '../lib/three.module.min.js';
import { topSkin, rigidSkin } from '../heroMesh.js';

// ---------------------------------------------------------------- qual estilo cada item usa
const BY_MODEL = {
  hood2: 'hood', greathelm: 'greathelm', flamecrown: 'flamecrown', hood: 'hood',
  jerkin: 'jerkin', scale: 'scale', plate: 'plate', robe: 'robe', tunic: 'tunic',
};
const BY_ID = {
  capuz_couro: 'hood', elmo_ferro: 'helm', coroa_ossos: 'bonecrown',
  tunica_viajante: 'tunic', cota_malha: 'mail', manto_arcano: 'robe',
  chapeu_artesao: 'brim', avental_artesao: 'apron', veu_nyxara: 'veil',
  bandana_corsario: 'bandana', turbante_djinn: 'turban', coroa_astral: 'circlet', coroa_heroi: 'circlet',
  // 4.17: conjunto da Diva
  fones_diva: 'phones', blusa_diva: 'diva', mangas_diva: 'armsleeves', meias_diva: 'thighhigh', botas_diva: 'thighboots',
};
// detalhes próprios de alguns itens
const OPT = {
  elmo_valquiria: { wings: true }, elmo_anubiano: { ears: true, gold: true }, elmo_coral: { coral: true }, elmo_heroi: { gold: true, plume: true },
  elmo_guardiao: { gold: true }, elmo_eryndor: { wings: true }, elmo_combatente: { plume: true }, elmo_arvend: { plume: true },
  elmo_sentinela_vazia: { hollow: true },
  coroa_heroi: { gem: 0xff4a3a, points: true }, coroa_astral: { gem: 0x9fd8ff, points: true }, tiara_aurora: { points: true },
  capuz_arcanista: { tall: true }, capuz_selene: { trim: 0xd8d0f0 }, capuz_lumen: { trim: 0xffe8a0 },
  armadura_magma: { cracks: true }, peitoral_magma: { cracks: true }, couraca_berserker: { spikes: true },
  couraca_heroi: { gold: true }, couraca_celeste: { wings: true }, egide_guardiao: { gold: true }, cota_cavaleiro_coroa: { tabard: true },
  peitoral_combatente: { studs: true }, couraca_rochedo: { rock: true }, couraca_escarlate: { tabard: true }, couraca_juramento: { tabard: true },
  manto_estelar: { stars: true }, manto_heroi: { gold: true }, manto_sacerdote: { sun: true }, mortalha_bordada: { stars: true },
  manto_aurora_boreal: { stars: true }, manto_lumen: { sun: true }, manto_sereia: { scales: true }, manto_fadas: { leaves: true },
  gibao_grifo: { feathers: true }, gibao_prata: { fur: true }, casaco_corsario: { long: true }, gibao_heroi: { gold: true },
  sobretudo_coveiro: { long: true }, casaco_cacador_prata: { long: true },
};

// ---------------------------------------------------------------- ajudantes
const PI = Math.PI, TAU = PI * 2;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lin = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cone = (r, h, s = 5) => new THREE.ConeGeometry(r, h, s);
const cyl = (r1, r2, h, s = 8) => new THREE.CylinderGeometry(r1, r2, h, s);
const ball = (r, w = 7, h = 5) => new THREE.SphereGeometry(r, w, h);
const gem = (r) => new THREE.OctahedronGeometry(r, 0);
const rock = (r) => new THREE.IcosahedronGeometry(r, 0);
const ring = (r, t, s = 12, arc = TAU) => new THREE.TorusGeometry(r, t, 4, s, arc);
// partes do corpo (heroBody.G)
const GR = { head: 0, neck: 1, torso: 2, hips: 3, uarm: 4, farm: 5, hand: 6, thigh: 7, shin: 8, foot: 9 };

// campo ao longo de um membro (o lado vem do sinal de x), em unidades do corpo, menos t × comprimento
const SEG = { arm: ['arm', 'fore'], fore: ['fore', 'hand'], hand: ['hand', 'handEnd'], thigh: ['up', 'knee'], shin: ['knee', 'foot'] };
function along(K, part, t) {
  const [a0, b0] = SEG[part];
  return (x, y, z) => { const a = K.ax[x >= 0 ? 1 : -1], A = a[a0], B = a[b0], L = A.distanceTo(B); return ((x - A.x) * (B.x - A.x) + (y - A.y) * (B.y - A.y) + (z - A.z) * (B.z - A.z)) / L - t * L; };
}
// posição na manga: 0..1 braço, 1..2 antebraço, 2..3 mão
function armPos(K) {
  return (x, y, z) => {
    const a = K.ax[x >= 0 ? 1 : -1];
    const f = (A, B) => { const L = A.distanceTo(B); return ((x - A.x) * (B.x - A.x) + (y - A.y) * (B.y - A.y) + (z - A.z) * (B.z - A.z)) / (L * L); };
    const tu = f(a.arm, a.fore); if (tu <= 1) return tu;
    const tf = f(a.fore, a.hand); if (tf <= 1) return 1 + tf;
    return 2 + f(a.hand, a.handEnd);
  };
}
// campo que só vale para alguns grupos do corpo (nos outros, devolve "other")
const only = (K, groups, f, other = 1) => { const gs = new Set(groups); return (x, y, z, i) => (i >= 0 && gs.has(K.C.grp[i]) ? f(x, y, z, i) : other); };
// corte da manga: guarda até "end" (0..3, ver armPos)
const sleeveCut = (K, end) => { const ap = armPos(K); return only(K, [GR.uarm, GR.farm, GR.hand], (x, y, z) => (end - ap(x, y, z)) * 0.24); };
const sleeveFrom = (K, start) => { const ap = armPos(K); return only(K, [GR.uarm, GR.farm, GR.hand], (x, y, z) => (ap(x, y, z) - start) * 0.24, -1); };

// mistura de pesos de pele
function mixMaps(list) { const m = new Map(); for (const [sk, w] of list) for (let k = 0; k < 4; k++) if (sk[4 + k] > 0) m.set(sk[k], (m.get(sk[k]) || 0) + sk[4 + k] * w); return topSkin(m); }

// ---- cabeça
function head(K) {
  if (K._head) return K._head;
  const { hc, hs } = K.L, m = K.mask([GR.head]);
  const top = K.extreme(m, V3(0, 1, 0)).y, front = K.extreme(m, V3(0, 0, 1)).z, back = K.extreme(m, V3(0, 0, -1)).z;
  const side = K.extreme(m, V3(1, 0, 0)).x;
  return (K._head = { hc, hs, mask: m, top, front, back, side, chin: hc.y - hs.y / 2, brow: hc.y + hs.y * 0.1, eye: hc.y - hs.y * 0.02, bone: K.bone('Head'), cz: (front + back) / 2 });
}
// cúpula rígida na cabeça. o: { bottom (altura da borda), off, shape: 'round'|'cyl'|'cone'|'flat', N, tag, cuts, flare, thick, peak }
function dome(K, o = {}) {
  const H = head(K), off = o.off ?? 0.03, yTop = H.top, yBot = o.bottom ?? H.chin + 0.03;
  const a = V3(H.hc.x, yTop, H.cz), b = V3(H.hc.x, yBot, H.cz), len = yTop - yBot;
  const rows = o.rows || [0.03, 0.1, 0.2, 0.33, 0.48, 0.64, 0.8, 0.92, 1];
  const mask = o.measure || K.mask([GR.head]);
  return K.loft({
    a, b, rows, N: o.N || 16, measure: mask, pad: 0.03 / len, skin: H.bone, tag: o.tag, thick: o.thick ?? 0.018, cuts: o.cuts, bands: o.bands, paint: o.paint,
    cap0: -(o.peak ?? off) / len,
    r: (t, th, rm) => rm + off + (o.flare ? o.flare * sstep(0.75, 1, t) : 0),
    post: (R) => {
      const nk = R[0].length;
      // 'cyl': paredes retas (elmo fechado); 'flat': topo reto (chapéu, balde)
      if (o.shape === 'cyl' || o.shape === 'flat') {
        const lim = o.shape === 'flat' ? 0.06 : 0.3;
        for (let k = 0; k < nk; k++) {
          let mx = 0; for (let j = 0; j < R.length; j++) mx = Math.max(mx, R[j][k]);
          for (let j = 0; j < R.length; j++) {
            const t = rows[j], want = t >= lim ? mx * (1 - (o.taper || 0) * (t - lim)) : mx * (o.shape === 'flat' ? 0.97 : 0.78 + 0.22 * (t / lim));
            R[j][k] = Math.max(R[j][k], want);
          }
        }
      }
      if (o.shape === 'cone') for (let j = 0; j < R.length; j++) for (let k = 0; k < nk; k++) R[j][k] *= 0.55 + 0.45 * sstep(0, 0.7, rows[j]);
      // sem afundar para dentro embaixo (a borda nunca fecha mais que a parte de cima)
      if (o.straightBottom !== false) for (let j = 1; j < R.length; j++) for (let k = 0; k < nk; k++) if (rows[j] > 0.5) R[j][k] = Math.max(R[j][k], R[j - 1][k] * (o.shape === 'round' ? 0.97 : 1));
    },
  });
}
// faixa em volta da cabeça (tiara, bandana, aro do chapéu)
function headBand(K, y0, y1, off, tag, o = {}) {
  const H = head(K);
  return K.loft({ a: V3(H.hc.x, y1, H.cz), b: V3(H.hc.x, y0, H.cz), rows: o.rows || [0, 1], N: o.N || 16, measure: H.mask, pad: Math.max(0.03, (y1 - y0) * 0.6) / Math.max(0.01, y1 - y0), skin: H.bone, tag, thick: o.thick ?? 0.014, r: (t, th, rm) => rm + off + (o.r ? o.r(t, th) : 0) });
}
// ponto na frente/lado da cabeça numa altura (θ: 0 frente, π/2 esquerda)
function headPoint(K, y, th, off = 0) {
  const H = head(K), d = V3(Math.sin(th), 0, Math.cos(th)), o = V3(H.hc.x, y, H.cz);
  const h = K.hit(o, d, H.mask);
  const r = h ? h.d : K.radiusAt(H.mask, V3(H.hc.x, 0, H.cz), y, d, 0.025);
  return o.addScaledVector(d, r + off);
}
// abertura do rosto (positivo fora dela)
function faceOpen(K, rx = 0.33, ry = 0.36, dy = -0.01) { const H = head(K); return K.F.neg(K.F.ell(V3(H.hc.x, H.hc.y + dy, H.front), H.hs.x * rx, H.hs.y * ry, 0.13)); }
// 4.13: folga extra de faixas (tiara, coroa de flores...) por cima do cabelo — menor na testa, cheia dos lados e atrás.
// K.pad = grossura do penteado (0 sem cabelo: a peça fica igual à de antes)
function padAt(K) { const p = K.pad || 0; return (th) => (p ? p * (0.3 + 0.7 * sstep(0.25, 1.1, Math.abs(Math.atan2(Math.sin(th), Math.cos(th))))) : 0); }

// capinha sobre o pescoço e os ombros (capuz): anel que desce alargando, preso ao pescoço, tronco e braços
function capelet(K, yTop, yBot, off, tag) {
  const cz = K.bp.Neck.z, len = yTop - yBot;
  return K.loft({ a: V3(0, yTop, cz), b: V3(0, yBot, cz), rows: lin(0, 1, 6), N: 22, measure: K.mask([GR.neck, GR.torso, GR.uarm]), pad: 0.02 / len, tag, thick: 0.012,
    r: (t, th, rm) => rm + off + 0.012 * t, post: (R) => { for (let k = 0; k < R[0].length; k++) for (let j = 1; j < R.length; j++) R[j][k] = Math.max(R[j][k], R[j - 1][k]); } });
}
// quanto o pescoço/peito vai para a frente numa altura (para fechos e broches)
function radiusFront(K, y) { return K.radiusAt(K.mask([GR.neck, GR.torso]), V3(0, 0, K.bp.Neck.z), y, V3(0, 0, 1), 0.02); }
// ---- tronco e mangas
function neckAxis(K) { return [V3(0, K.L.neck - 0.12, K.bp.Neck.z), V3(0, K.L.neck + 0.25, K.bp.Neck.z)]; }
function neckline(K, r = 0.085, dy = -0.03) { const [A, B] = neckAxis(K); return K.F.max(K.F.below(K.L.neck + dy), K.F.neg(K.F.tube(A, B, r))); }
const TORSO = [GR.torso, GR.hips, GR.neck, GR.uarm, GR.farm, GR.hand, GR.thigh];
// casca do tronco: o = { sleeve (0..2), bottom (altura), neckR, neckDy, off, relax, tag, cuts }
function torso(K, o = {}) {
  // tronco fechado (sem abertura): a calça por baixo dele fica escondida; avisa até onde cobre (a calça é cortada um pouco abaixo)
  if (K.slot === 'armor' && !(o.cuts && o.cuts.length)) K.meta.waist = Math.min(K.meta.waist ?? 9, o.bottom ?? K.L.waist - 0.03);
  return K.shell({ mask: K.mask(TORSO), cuts: [neckline(K, o.neckR, o.neckDy), sleeveCut(K, o.sleeve ?? 0.35), K.F.above(o.bottom ?? K.L.waist - 0.03), ...(o.cuts || [])], bands: o.bands, off: o.off ?? 0.012, relax: o.relax || [6, 0.55], tag: o.tag, paint: o.paint, offMax: o.offMax });
}
// faixa horizontal no tronco (cinto, barra, lâminas) — sem pegar os braços
function torsoBand(K, y0, y1, off, tag, o = {}) {
  return K.shell({ mask: K.mask([GR.torso, GR.hips, GR.thigh, GR.neck]), cuts: [K.F.above(y0), K.F.below(y1), ...(o.cuts || [])], off, relax: o.relax || [3, 0.5], tag, paint: o.paint });
}
// ponto na superfície do tronco numa altura e direção (θ: 0 frente, π/2 esquerda), com a normal e os pesos do corpo
function bodyPoint(K, groups, y, th, dy = 0.02, center) {
  const C = K.C, c = center || V3(0, 0, K.bp.Spine1.z), d = V3(Math.sin(th), 0, Math.cos(th)), gs = new Set(groups);
  // raio exato contra a pele; se não acertar, o ponto mais de fora perto da altura (procura cada vez mais longe)
  const h = K.hit(V3(c.x, y, c.z), d, K.mask(groups));
  if (h) return { p: h.p, n: h.n, sk: h.sk, i: h.i };
  for (let win = dy; win <= 0.16; win *= 2) {
    let best = -1e9, bi = -1;
    for (let i = 0; i < C.n; i++) { if (!gs.has(C.grp[i]) || Math.abs(C.px[i * 3 + 1] - y) > win) continue; const v = (C.px[i * 3] - c.x) * d.x + (C.px[i * 3 + 2] - c.z) * d.z; if (v > best) { best = v; bi = i; } }
    if (bi >= 0) return { p: V3(C.px[bi * 3], C.px[bi * 3 + 1], C.px[bi * 3 + 2]), n: V3(C.nrm[bi * 3], C.nrm[bi * 3 + 1], C.nrm[bi * 3 + 2]), sk: C.sk[bi], i: bi };
  }
  return null;
}
// ponto na superfície de um membro (parte, lado, fração ao longo, direção em volta: 0 frente, π/2 para fora)
function limbPoint(K, part, s, t, th, groups) {
  const C = K.C, [a0, b0] = SEG[part], a = K.ax[s], A = a[a0], B = a[b0], dir = B.clone().sub(A).normalize(), L = A.distanceTo(B);
  const w = V3(0, 0, 1).addScaledVector(dir, -dir.z).normalize(); let u = V3(s, 0, 0).addScaledVector(dir, -dir.x * s).addScaledVector(w, -w.x * s).normalize();
  const d = w.clone().multiplyScalar(Math.cos(th)).addScaledVector(u, Math.sin(th)), c = A.clone().addScaledVector(dir, t * L), gs = new Set(groups);
  const h = K.hit(c, d, K.mask(groups, s));
  if (h) return { p: h.p, n: h.n, sk: h.sk, dir, i: h.i };
  let best = -1e9, bi = -1;
  for (let i = 0; i < C.n; i++) {
    if (!gs.has(C.grp[i]) || (C.px[i * 3] >= 0 ? 1 : -1) !== s) continue;
    const px = C.px[i * 3] - c.x, py = C.px[i * 3 + 1] - c.y, pz = C.px[i * 3 + 2] - c.z, ax = px * dir.x + py * dir.y + pz * dir.z;
    if (Math.abs(ax) > 0.02) continue;
    const v = px * d.x + py * d.y + pz * d.z; if (v > best) { best = v; bi = i; }
  }
  if (bi < 0) return null;
  return { p: V3(C.px[bi * 3], C.px[bi * 3 + 1], C.px[bi * 3 + 2]), n: V3(C.nrm[bi * 3], C.nrm[bi * 3 + 1], C.nrm[bi * 3 + 2]), sk: C.sk[bi], dir, i: bi };
}
// enfeite apoiado numa superfície: sai da pele na direção da normal (lift = distância), girado "spin"
function onSurf(K, pt, geo, lift, tag, o = {}) {
  if (!pt) return;
  const p = pt.p.clone().addScaledVector(pt.n, lift);
  const m = o.m || K.aim(p, o.dir || pt.n, o.s ?? 1, o.spin || 0);
  K.deco(geo, m, () => pt.sk, tag);
}
// ombreira em camadas (só a parte de fora do ombro)
function pauldron(K, s, layers, o = {}) {
  const a = K.ax[s], F = K.F, S = a.arm.clone().add(V3(0.015 * s, 0.045, 0));
  const xmin = K.L.shoulderX * (o.inner ?? 0.45);
  const outer = (x) => x * s - xmin;
  layers.forEach(([r, off, tag], k) => {
    const c = S.clone().add(V3(0.006 * k * s, 0.008 * k, 0));
    K.shell({ mask: K.mask([GR.uarm, GR.torso, GR.neck], s), cuts: [F.ball(c, r), outer, F.above(a.arm.y - (o.down ?? 0.11))], off, relax: [8, 0.6], tag, offMax: off + 0.03 });
  });
  return S;
}
// saia/barra rodada a partir da cintura, com pesos que seguem as pernas
function skirtSkin(K, top, frontOpen) {
  // cada coluna da saia segue a perna do seu lado (a frente e as costas dividem entre as duas); perto da cintura
  // copia os pesos da própria pele (quadril e alto da coxa), para a coxa não atravessar a saia quando a perna vai para a frente
  const L = K.L, hips = K.bone('Hips'), lu = K.bone('LeftUpLeg'), ru = K.bone('RightUpLeg'), ll = K.bone('LeftLeg'), rl = K.bone('RightLeg');
  const near = K.mask([GR.torso, GR.hips, GR.thigh]);
  return (p, t, th) => {
    const down = clamp((top - p.y) / Math.max(0.1, top - L.knee), 0, 1);
    // casaco aberto na frente: as abas da frente seguem só a perna do seu lado e acompanham a perna desde mais alto
    // (senão, com as pernas abertas, a coxa atravessa a aba); as costas continuam divididas entre as duas pernas
    // nas abas da frente, o alto copia a pele de baixo por mais tempo (com a perna levantada na frente, a coxa não fura a aba)
    const c = Math.cos(th), front = frontOpen ? sstep(-0.3, 0.3, c) : 0;
    const split = frontOpen && c > 0 ? 0.06 : 0.35;
    const legW = sstep(0, frontOpen ? 0.3 - 0.1 * front : 0.5, down), s = Math.sin(th), aL = sstep(-split, split, s);
    const below = clamp((L.knee - p.y) / Math.max(0.1, L.knee - L.ankle), 0, 1) * 0.5;
    const m = new Map(), add = (b, w) => { if (w > 1e-4) m.set(b, (m.get(b) || 0) + w); };
    add(hips, 1 - legW); add(lu, legW * aL * (1 - below)); add(ru, legW * (1 - aL) * (1 - below)); add(ll, legW * aL * below); add(rl, legW * (1 - aL) * below);
    const legs = topSkin(m), zone = 0.22 + 0.25 * front;
    if (down > zone) return legs;
    return mixMaps([[legs, down / zone], [K.near(p, near), 1 - down / zone]]);
  };
}
// o = { top, bottom, off, flare, arc, N, rows, tag, paint, thick }
function skirt(K, o) {
  const L = K.L, c = V3(0, 0, K.bp.Hips.z), top = o.top ?? L.waist, bottom = o.bottom ?? L.knee + 0.08;
  // saia fechada: as pernas por baixo dela ficam escondidas (a calça é cortada por cima da barra)
  if (!o.arc) K.meta.cover = Math.min(K.meta.cover ?? 9, bottom);
  // aberta na frente (casaco): a calça aparece na abertura; o saiote/calça bufante por baixo é feito mais justo
  const frontOpen = !!o.arc && !(o.arc[0] <= 0 && o.arc[1] >= 0);
  if (frontOpen && K.slot === 'armor') K.meta.openSkirt = { top, bottom, off: o.off ?? 0.025, flare: o.flare ?? 0.06 };
  const a = V3(c.x, top, c.z), b = V3(c.x, bottom, c.z), len = top - bottom;
  const rows = o.rows || lin(0, 1, Math.max(3, Math.round(len / 0.07) + 1));
  const meas = K.mask([GR.hips, GR.thigh, GR.shin, GR.torso]);
  // aberta na frente: as abas da frente ficam um pouco mais soltas no alto (com a perna bem levantada, a coxa não fura a aba)
  const lift = frontOpen ? (o.lift ?? 0.04) : 0;
  return K.loft({
    a, b, rows, N: o.N || 16, arc: o.arc, measure: meas, pad: 0.03 / len, tag: o.tag, paint: o.paint, thick: o.thick ?? 0.012,
    r: (t, th, rm) => rm + (o.off ?? 0.025) + (o.flare ?? 0.06) * t * t + (o.wave ? o.wave(t, th) : 0) + lift * sstep(-0.2, 0.5, Math.cos(th)) * (1 - sstep(0, 0.45, t)),
    post: (R) => { for (let k = 0; k < R[0].length; k++) for (let j = 1; j < R.length; j++) R[j][k] = Math.max(R[j][k], R[j - 1][k]); },
    skin: skirtSkin(K, top, frontOpen),
  });
}
// manga larga (boca de sino) no antebraço
function bellSleeve(K, s, tag, o = {}) {
  const a = K.ax[s], A = a.fore.clone().lerp(a.hand, o.from ?? 0.45), B = a.hand.clone().lerp(a.handEnd, o.to ?? 0.15);
  return K.loft({ a: A, b: B, rows: lin(0, 1, 4), N: 10, measure: K.mask([GR.farm, GR.hand], s), pad: 0.4, tag, thick: 0.01, skinMask: K.mask([GR.farm, GR.hand], s), r: (t, th, rm) => rm * 0.9 + 0.02 + (o.flare ?? 0.06) * t * t });
}
// cinto com fivela
function belt(K, y, h, off, tag, buckle) {
  torsoBand(K, y - h / 2, y + h / 2, off, tag);
  if (buckle) { const pt = bodyPoint(K, [GR.hips, GR.torso], y, 0); onSurf(K, pt, box(0.06, h * 1.25, 0.02), off + 0.008, buckle, { dir: V3(0, 0, 1) }); }
}

// ---- luvas, pernas, pés
function glove(K, from, off, tag, o = {}) {
  // from: fração do antebraço onde começa (0 cotovelo, 1 pulso); o.fingers=false deixa a ponta dos dedos de fora
  const cuts = [only(K, [GR.farm, GR.uarm], along(K, 'fore', from), 1)];
  if (o.fingers === false) cuts.push(only(K, [GR.hand], (x, y, z) => -along(K, 'hand', o.tipT ?? 0.45)(x, y, z), 1));
  return K.shell({ mask: K.mask([GR.hand, GR.farm]), cuts, off, relax: o.relax || [3, 0.5], tag, offMax: o.offMax });
}
function foreBand(K, t0, t1, off, tag, o = {}) {
  return K.shell({ mask: K.mask([GR.farm, GR.hand]), cuts: [along(K, 'fore', t0), K.F.neg(along(K, 'fore', t1)), ...(o.cuts || [])], off, relax: o.relax || [3, 0.5], tag, offMax: o.offMax });
}
const LEGS = [GR.hips, GR.thigh, GR.shin, GR.torso];
function pants(K, top, bottom, off, tag, o = {}) {
  return K.shell({ mask: K.mask(LEGS), cuts: [K.F.below(top), K.F.above(bottom), ...(o.cuts || [])], bands: o.bands, off, relax: o.relax || [3, 0.45], tag, paint: o.paint, offMax: o.offMax });
}
function legBand(K, y0, y1, off, tag, o = {}) {
  return K.shell({ mask: K.mask([GR.thigh, GR.shin, GR.hips, GR.foot]), cuts: [K.F.above(y0), K.F.below(y1), ...(o.cuts || [])], off, relax: o.relax || [2, 0.5], tag, paint: o.paint });
}
// placa na frente da canela / coxa
function shinPlate(K, off, tag, o = {}) {
  const F = K.F;
  for (const s of [1, -1]) {
    const a = K.ax[s], front = F.plane(a.knee.clone().add(V3(0, 0, o.back ?? -0.005)), V3(0, 0, 1));
    K.shell({ mask: K.mask([GR.shin], s), cuts: [front, along(K, 'shin', o.t0 ?? 0.08), F.neg(along(K, 'shin', o.t1 ?? 0.8))], off, relax: [5, 0.55], tag, offMax: off + 0.02 });
  }
}
function kneeCop(K, off, tag, r = 0.065) {
  for (const s of [1, -1]) { const a = K.ax[s], c = a.knee.clone().add(V3(0, 0.005, 0.05)); K.shell({ mask: K.mask([GR.shin, GR.thigh], s), cuts: [K.F.ball(c, r), K.F.plane(a.knee, V3(0, 0, 1))], off, relax: [6, 0.6], tag, offMax: off + 0.025 }); }
}
function bootShell(K, top, off, tag, o = {}) {
  return K.shell({ mask: K.mask([GR.foot, GR.shin]), cuts: [K.F.below(top), ...(o.cuts || [])], off, relax: o.relax || [5, 0.5], tag, offMax: o.offMax });
}
function sole(K, off, tag, h = 0.03) { return K.shell({ mask: K.mask([GR.foot]), cuts: [K.F.below(h)], off, relax: [3, 0.5], tag }); }
// ponto na ponta / topo / lado do pé
function footPoint(K, s, which) {
  const m = K.mask([GR.foot], s), a = K.ax[s];
  if (which === 'toe') return K.extreme(m, V3(0, 0, 1));
  if (which === 'heel') return K.extreme(m, V3(0, 0, -1));
  if (which === 'out') return K.extreme((i) => m(i) && K.C.px[i * 3 + 1] > a.foot.y - 0.04, V3(s, 0, 0));
  return a.foot.clone();
}

// enfeites prontos
function feather(K, p, dir, len, tag, skin, w = 0.035, spin = 0) { const g = cone(w, len, 4); g.scale(1, 1, 0.3); K.deco(g, K.aim(p.clone().addScaledVector(dir.clone().normalize(), len / 2), dir, 1, spin), skin, tag); }
function horn(K, p, dir, bend, len, r, tag, skin, segs = 3) {
  let pos = p.clone(), d = dir.clone().normalize();
  for (let i = 0; i < segs; i++) {
    const l = len / segs, rr = r * (1 - i / segs), g = cyl(rr * 0.72, rr, l * 1.05, 6);
    K.deco(g, K.aim(pos.clone().addScaledVector(d, l / 2), d), skin, tag);
    pos.addScaledVector(d, l); d = d.clone().add(bend.clone().multiplyScalar(1 / segs)).normalize();
  }
  K.deco(cone(r * 0.72 * (1 - (segs - 1) / segs) + 0.004, len / segs, 6), K.aim(pos.clone().addScaledVector(d, len / segs / 2), d), skin, tag);
}
function flower(K, p, n, r, petal, center, skin) {
  const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), n.clone().normalize());
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU, off = V3(Math.cos(a) * r, 0, Math.sin(a) * r).applyQuaternion(q); const g = ball(r * 0.75, 5, 3); g.scale(1, 0.45, 1); K.deco(g, K.aim(p.clone().add(off), n), skin, petal); }
  K.deco(ball(r * 0.55, 5, 3), K.aim(p.clone().addScaledVector(n, r * 0.25), n), skin, center);
}

// ---------------------------------------------------------------- ESTILOS
const STY = {
  // ============================================================ CAPACETES
  helmet: {
    // 4.17: fones de palco (arco por cima da cabeça e conchas nas orelhas, com luz); não esconde o cabelo
    phones(K, o) {
      const { MATS: M } = K, H = head(K), pd = padAt(K), dark = K.look(K.c1, M.metal), lite = K.look(K.glow || K.c2, M.glow, true), soft = K.look(K.tone(K.c1, 1.4), M.leather);
      K.meta.noCut = true;
      const c = V3(H.hc.x, H.eye + 0.01, H.cz - 0.005), pts = [];
      for (let i = 0; i <= 12; i++) {
        const a = -PI / 2 + (i / 12) * PI, d = V3(Math.sin(a), Math.cos(a), 0), h = K.hit(c, d, H.mask);
        const r = (h ? h.d : H.hs.x * 0.5) + 0.022 + pd(PI / 2) * (0.6 + 0.4 * Math.abs(Math.sin(a)));
        pts.push(c.clone().addScaledVector(d, r));
      }
      for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], d = b.clone().sub(a); K.deco(cyl(0.011, 0.011, d.length() * 1.08, 6), K.aim(a.clone().add(b).multiplyScalar(0.5), d), H.bone, dark); }
      for (const s of [1, -1]) {
        const e = pts[s > 0 ? pts.length - 1 : 0], out = V3(s, 0, 0), q = e.clone().add(V3(s * 0.012, -0.035, 0));
        K.deco(cyl(0.05, 0.05, 0.034, 14), K.aim(q, out), H.bone, dark);
        K.deco(cyl(0.042, 0.046, 0.012, 14), K.aim(q.clone().addScaledVector(out, -0.02), out), H.bone, soft);
        K.deco(cyl(0.032, 0.032, 0.008, 14), K.aim(q.clone().addScaledVector(out, 0.019), out), H.bone, lite);
        K.deco(box(0.02, 0.05, 0.016), K.m4(e.clone().add(V3(s * 0.008, -0.005, 0))), H.bone, dark);
      }
    },
    // capuz de tecido: cúpula macia na cabeça (rosto aberto, com barra) + capinha sobre os ombros
    hood(K, o) {
      const { L, MATS: M } = K, H = head(K);
      const cloth = K.look(K.c1, M.cloth), trimC = o.trim ?? (K.it.color2 != null ? K.c2 : K.tone(K.c1, 0.72)), trim = K.look(trimC, M.cloth);
      const face = faceOpen(K, 0.36, 0.4, -0.012);
      // casca "almofadada": em cada direção, o quanto a cabeça vai até ali + folga (contém a cabeça toda, cantos macios)
      K.cap({ c: V3(H.hc.x, H.hc.y, H.cz), up: V3(0, 1, 0), rows: [0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.05, 2.3], N: 20, measure: H.mask, skin: H.bone, off: 0.034,
        tag: cloth, thick: 0.016, cuts: [face], bands: [[face, [0.018]]], paint: (c, t) => (face(c.x, c.y, c.z) < 0.018 ? trim : t) });
      capelet(K, H.chin + 0.03, L.shoulder - 0.07, 0.03, cloth);
      // ponta caída atrás
      const tip = V3(H.hc.x, H.top - 0.03, H.back - 0.03);
      K.deco(cone(0.06, o.tall ? 0.3 : 0.18, 6), K.aim(tip.clone().add(V3(0, -0.05, -0.05)), V3(0, -0.65, -1)), H.bone, cloth);
      if (K.it.color2 != null || o.trim) K.deco(ball(0.022, 6, 4), K.m4(V3(H.hc.x, L.neck + 0.02, K.bp.Neck.z).add(V3(0, 0, radiusFront(K, L.neck + 0.02) + 0.045))), (p) => K.near(p, K.mask([GR.neck, GR.torso])), K.look(K.c2, M.metal, true));
    },
    // elmo de ferro com protetor de nariz e penacho
    helm(K, o) {
      const { MATS: M } = K, H = head(K), metal = K.look(K.c1, M.metal), dark = K.look(K.tone(K.c1, 0.7), M.metal);
      dome(K, { bottom: H.eye + 0.035, off: 0.03, shape: 'round', tag: metal, peak: 0.07 });
      headBand(K, H.eye + 0.03, H.eye + 0.065, 0.045, dark);
      const np = headPoint(K, H.eye - 0.02, 0, 0.04);
      K.deco(box(0.03, 0.12, 0.025), K.m4(np), H.bone, dark);
      K.deco(cone(0.03, 0.16, 5), K.m4(V3(H.hc.x, H.top + 0.13, H.cz)), H.bone, K.look(0xc0392b, M.cloth, true));
      for (const th of [0.9, -0.9, 2.2, -2.2]) K.deco(ball(0.012, 5, 3), K.m4(headPoint(K, H.eye + 0.047, th, 0.05)), H.bone, K.look(0xd8d0c0, M.metal, true));
    },
    // coroa de ossos
    bonecrown(K, o) {
      const { MATS: M } = K, H = head(K), bone = K.look(K.c1, M.bone, true), pd = padAt(K);
      headBand(K, H.brow + 0.01, H.brow + 0.055, 0.02, K.look(K.tone(K.c1, 0.8), M.bone), { r: (t, th) => pd(th) });
      for (let i = 0; i < 7; i++) { const th = (i / 7) * TAU, p = headPoint(K, H.brow + 0.05, th, 0.02 + pd(th)); const out = V3(Math.sin(th) * 0.25, 1, Math.cos(th) * 0.25); horn(K, p, out, V3(Math.sin(th) * 0.4, 0, Math.cos(th) * 0.4), i === 0 ? 0.15 : 0.1, 0.02, bone, H.bone, 2); }
      K.deco(gem(0.035), K.m4(headPoint(K, H.brow + 0.03, 0, 0.04 + pd(0))), H.bone, K.look(0x9b59ff, M.glow, true));
    },
    // elmo fechado (viseira) — com variações: asas, orelhas, coral, penacho, ouro
    greathelm(K, o) {
      const { MATS: M } = K, H = head(K), main = o.gold ? 0xe8c25a : K.c1;
      const metal = K.look(main, M.metal), trim = K.look(o.gold ? 0xb8862a : K.tone(K.c1, 0.72), M.metal);
      dome(K, { bottom: H.chin + 0.025, off: 0.034, shape: 'cyl', tag: metal, peak: 0.06, flare: 0.01 });
      headBand(K, H.chin + 0.02, H.chin + 0.055, 0.05, trim);
      const dark = K.look(0x101016, M.dark, true), fy = H.eye + 0.01;
      const fp = headPoint(K, fy, 0, 0.03);
      K.deco(box(H.hs.x * 0.66, 0.026, 0.03), K.m4(fp), H.bone, dark);
      K.deco(box(0.024, 0.08, 0.03), K.m4(headPoint(K, fy - 0.055, 0, 0.03)), H.bone, dark);
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) K.deco(box(0.012, 0.03, 0.02), K.m4(headPoint(K, fy - 0.06, s * (0.32 + i * 0.12), 0.03), 0, s * (0.32 + i * 0.12), 0), H.bone, dark);
      // crista do topo (faixa da frente para trás)
      const crestTag = K.look(o.gold ? 0xc0392b : (K.it.color2 != null ? K.c2 : K.tone(K.c1, 1.15)), o.hollow ? M.dark : M.metal, true);
      const crestR = H.top - H.hc.y + 0.034 + 0.05;
      K.loft({ a: V3(H.hc.x - 0.018, H.hc.y, H.cz), b: V3(H.hc.x + 0.018, H.hc.y, H.cz), ref: V3(0, 0, 1), rows: [0, 1], N: 10, arc: [0.3, PI - 0.55], skin: H.bone, tag: crestTag, thick: 0.07, r: () => crestR });
      if (o.plume) for (let i = 0; i < 5; i++) feather(K, V3(H.hc.x, H.top + 0.05, H.cz + 0.06 - i * 0.04), V3(0, 1, -0.6 - i * 0.25), 0.2 - i * 0.015, K.look(o.gold ? 0xc0392b : K.c2, M.cloth, true), H.bone, 0.04, PI / 2);
      if (o.wings) for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const p = headPoint(K, H.eye + 0.06, s * PI / 2, 0.03); feather(K, p, V3(s * 0.6, 0.55 + i * 0.22, -0.7), 0.2 - i * 0.03, K.look(i % 2 ? 0xf4f0e8 : 0xe0e4ec, M.bone, true), H.bone, 0.045); }
      if (o.ears) for (const s of [1, -1]) { const p = V3(H.hc.x + s * H.hs.x * 0.28, H.top + 0.02, H.cz); K.deco(cone(0.055, 0.22, 4), K.aim(p.clone().add(V3(s * 0.03, 0.1, 0)), V3(s * 0.25, 1, 0)), H.bone, K.look(0xe8c25a, M.gold, true)); }
      if (o.coral) for (let i = 0; i < 6; i++) { const th = -1.2 + i * 0.48, p = headPoint(K, H.top - 0.06, th, 0.025); horn(K, p, V3(Math.sin(th) * 0.4, 1, Math.cos(th) * 0.4 - 0.3), V3(Math.sin(th + 1) * 0.8, 0, 0), 0.13, 0.015, K.look(0xff8a7a, M.shell, true), H.bone, 3); }
      if (o.hollow) K.deco(box(H.hs.x * 0.62, 0.02, 0.03), K.m4(fp.clone().add(V3(0, 0.0, 0.004))), H.bone, K.look(K.c2, M.glow, true));
    },
    flamecrown(K, o) {
      const { MATS: M } = K, H = head(K), pd = padAt(K);
      headBand(K, H.brow, H.brow + 0.06, 0.022, K.look(0x6a4a2a, M.metal), { r: (t, th) => pd(th) });
      for (let i = 0; i < 9; i++) { const th = (i / 9) * TAU, p = headPoint(K, H.brow + 0.06, th, 0.024 + pd(th)), h = i % 2 ? 0.11 : 0.17; K.deco(cone(0.035, h, 4), K.aim(p.clone().add(V3(0, h / 2, 0)), V3(Math.sin(th) * 0.15, 1, Math.cos(th) * 0.15)), H.bone, K.look(i % 2 ? 0xffb347 : 0xff5a1f, M.glow, true)); }
    },
    // chapéu de aba
    brim(K, o) {
      const { MATS: M } = K, H = head(K), felt = K.look(K.c1, M.cloth), band = K.look(K.c2, M.cloth);
      const yb = H.brow + 0.02;
      dome(K, { bottom: yb, off: 0.03, shape: 'flat', tag: felt, peak: 0.05, rows: [0.02, 0.06, 0.4, 0.8, 1] });
      headBand(K, yb, yb + 0.045, 0.04, band);
      // aba
      const r0 = K.radiusAt(H.mask, V3(H.hc.x, 0, H.cz), yb, V3(1, 0, 0), 0.03);
      K.loft({ a: V3(H.hc.x, yb + 0.01, H.cz), b: V3(H.hc.x, yb - 0.012, H.cz), rows: [0, 0.5, 1], N: 18, measure: H.mask, pad: 3, skin: H.bone, tag: felt, thick: 0.014,
        r: (t, th, rm) => rm + 0.03 + (t < 0.5 ? 0 : 0.12 + 0.02 * Math.cos(th * 2)) });
      if (K.id !== 'chapeu_artesao') for (let i = 0; i < 9; i++) { const th = (i / 9) * TAU + 0.2, p = headPoint(K, yb - 0.01, th, r0 * 0 + 0.16); K.deco(box(0.012, 0.012, 0.07), K.m4(p, 0.3, th, 0), H.bone, K.look(0xe8c870, M.wood, true)); }
    },
    bucket(K, o) {
      const { MATS: M } = K, H = head(K), metal = K.look(K.c1, M.metal);
      dome(K, { bottom: H.chin + 0.05, off: 0.04, shape: 'flat', taper: 0.12, tag: metal, peak: 0.05, rows: [0.02, 0.07, 0.3, 0.6, 0.85, 1] });
      const dark = K.look(0x1a1a22, M.dark, true);
      K.deco(box(H.hs.x * 0.6, 0.03, 0.03), K.m4(headPoint(K, H.eye, 0, 0.042)), H.bone, dark);
      K.deco(ring(H.hs.x * 0.5, 0.01, 10, PI), K.m4(V3(H.hc.x, H.top + 0.05, H.cz), 0, 0, 0), H.bone, K.look(K.c2, M.metal, true));
      for (const th of [0.5, -0.5, 1.6, -1.6, 2.6, -2.6]) K.deco(ball(0.012, 5, 3), K.m4(headPoint(K, H.chin + 0.08, th, 0.045)), H.bone, K.look(K.c2, M.metal, true));
      headBand(K, H.chin + 0.05, H.chin + 0.075, 0.05, K.look(K.tone(K.c1, 0.75), M.metal));
    },
    circlet(K, o) {
      const { MATS: M } = K, H = head(K), gold = K.look(K.c1, M.gold), gl = K.glow || K.color(o.gem ?? K.c2), pd = padAt(K);
      headBand(K, H.brow + 0.02, H.brow + 0.045, 0.014, gold, { thick: 0.01, r: (t, th) => pd(th) });
      const fp = headPoint(K, H.brow + 0.035, 0, 0.022 + pd(0));
      K.deco(gem(0.034), K.m4(fp, 0, 0, 0, V3(1, 1.3, 0.7)), H.bone, K.look(gl, M.glow, true));
      for (const s of [1, -1]) K.deco(gem(0.018), K.m4(headPoint(K, H.brow + 0.033, s * 0.75, 0.02 + pd(0.75))), H.bone, K.look(gl, M.glow, true));
      if (o.points) for (let i = -2; i <= 2; i++) { const th = i * 0.32, p = headPoint(K, H.brow + 0.05, th, 0.018 + pd(th)); K.deco(cone(0.018, i ? 0.05 : 0.08, 4), K.m4(p.clone().add(V3(0, i ? 0.025 : 0.04, 0))), H.bone, gold); }
    },
    // capuz de bicho (raposa, salamandra, lobo)
    beast(K, o) {
      STY.helmet.hood(K, { trim: K.c2 });
      const { MATS: M } = K, H = head(K), fur = K.look(K.c1, M.fur, true), inner = K.look(K.c2, M.fur, true);
      for (const s of [1, -1]) { const p = V3(H.hc.x + s * H.hs.x * 0.3, H.top + 0.0, H.cz + 0.01); K.deco(cone(0.065, 0.17, 4), K.aim(p.clone().add(V3(s * 0.02, 0.07, 0)), V3(s * 0.3, 1, 0.05)), H.bone, fur); K.deco(cone(0.04, 0.11, 4), K.aim(p.clone().add(V3(s * 0.02, 0.06, 0.03)), V3(s * 0.3, 1, 0.05)), H.bone, inner); }
      const fp = headPoint(K, H.brow + 0.05, 0, 0.04);
      K.deco(cone(0.06, 0.12, 5), K.aim(fp.clone().add(V3(0, 0.02, 0.04)), V3(0, -0.3, 1)), H.bone, fur);
      K.deco(ball(0.018, 5, 3), K.m4(fp.clone().add(V3(0, 0.0, 0.1))), H.bone, K.look(0x1a1a1a, M.dark, true));
    },
    bandana(K, o) {
      const { MATS: M, F } = K, H = head(K), cloth = K.look(K.c1, M.cloth);
      K.shell({ mask: K.mask([GR.head]), cuts: [F.above(H.brow + 0.005)], off: 0.014, relax: [8, 0.55], tag: cloth });
      headBand(K, H.brow, H.brow + 0.035, 0.022, K.look(K.tone(K.c1, 0.82), M.cloth));
      const kp = headPoint(K, H.brow + 0.02, PI, 0.025);
      K.deco(ball(0.03, 6, 4), K.m4(kp), H.bone, cloth);
      for (const s of [1, -1]) { const g = box(0.045, 0.14, 0.012); K.deco(g, K.m4(kp.clone().add(V3(s * 0.03, -0.07, -0.02)), 0.35, 0, s * 0.35), H.bone, cloth); }
      if (K.it.color2 != null) for (let i = 0; i < 8; i++) { const th = (i / 8) * TAU + 0.3; K.deco(ball(0.012, 5, 3), K.m4(headPoint(K, H.brow + 0.05 + (i % 2) * 0.03, th, 0.018)), H.bone, K.look(K.c2, M.cloth, true)); }
    },
    turban(K, o) {
      const { MATS: M } = K, H = head(K), cloth = K.look(K.c1, M.cloth), cloth2 = K.look(K.tone(K.c1, 0.85), M.cloth);
      dome(K, { bottom: H.brow + 0.02, off: 0.05, shape: 'round', tag: cloth, peak: 0.07 });
      for (let i = 0; i < 3; i++) headBand(K, H.brow - 0.005 + i * 0.035, H.brow + 0.03 + i * 0.035, 0.055 + (i === 1 ? 0.012 : 0), i % 2 ? cloth2 : cloth, { r: (t, th) => 0.012 * Math.sin(th * 2 + i) });
      K.deco(gem(0.035), K.m4(headPoint(K, H.brow + 0.05, 0, 0.07), 0, 0, 0, V3(1, 1.3, 0.7)), H.bone, K.look(K.glow || 0x3ad0c8, M.glow, true));
      feather(K, headPoint(K, H.brow + 0.07, 0, 0.065), V3(0.15, 1, -0.2), 0.16, K.look(0xf4f0e8, M.cloth, true), H.bone, 0.03);
    },
    flowers(K, o) {
      const { MATS: M } = K, H = head(K), pd = padAt(K);
      headBand(K, H.brow + 0.02, H.brow + 0.04, 0.016, K.look(K.c1, M.wood), { thick: 0.01, r: (t, th) => pd(th) });
      for (let i = 0; i < 9; i++) { const th = (i / 9) * TAU, p = headPoint(K, H.brow + 0.035, th, 0.03 + pd(th)); flower(K, p, V3(Math.sin(th) * 0.6, 0.8, Math.cos(th) * 0.6), 0.024, K.look(i % 2 ? K.c2 : 0xfff0a0, M.cloth, true), K.look(0xffd36b, M.cloth, true), H.bone); }
      for (let i = 0; i < 9; i++) { const th = (i / 9) * TAU + 0.35, p = headPoint(K, H.brow + 0.03, th, 0.024 + pd(th)); const g = gem(0.02); g.scale(1, 0.4, 1.8); K.deco(g, K.aim(p, V3(Math.sin(th), 0.5, Math.cos(th))), H.bone, K.look(K.tone(K.c1, 0.85), M.cloth, true)); }
    },
    lantern(K, o) {
      const { MATS: M } = K, H = head(K), cap = K.look(K.c1, M.leather);
      if (K.id === 'capuz_lanterneiro') STY.helmet.hood(K, { trim: K.tone(K.c1, 0.7) });
      else { dome(K, { bottom: H.brow - 0.005, off: 0.03, shape: 'round', tag: cap, peak: 0.05 }); headBand(K, H.brow - 0.01, H.brow + 0.03, 0.04, K.look(K.tone(K.c1, 0.7), M.leather)); }
      const top = V3(H.hc.x, H.top + 0.06, H.cz - (K.id === 'capuz_lanterneiro' ? 0.05 : 0));
      K.deco(cyl(0.012, 0.012, 0.12, 5), K.m4(top.clone().add(V3(0, 0.05, 0))), H.bone, K.look(0x3a2a1e, M.wood, true));
      K.deco(box(0.085, 0.1, 0.085), K.m4(top.clone().add(V3(0, 0.15, 0)), 0, PI / 4, 0), H.bone, K.look(K.glow || K.c2, M.glow, true));
      K.deco(cone(0.075, 0.06, 4), K.m4(top.clone().add(V3(0, 0.23, 0)), 0, PI / 4, 0), H.bone, K.look(K.tone(K.c1, 0.7), M.metal, true));
      K.deco(box(0.1, 0.015, 0.1), K.m4(top.clone().add(V3(0, 0.095, 0)), 0, PI / 4, 0), H.bone, K.look(K.tone(K.c1, 0.7), M.metal, true));
    },
    // máscara colada no rosto + tira em volta da cabeça
    mask(K, o) {
      const { MATS: M, F } = K, H = head(K), main = K.look(K.c1, K.id === 'mascara_obsidiana' ? M.crystal : M.bone);
      const fc = V3(H.hc.x, H.hc.y - 0.005, H.front - 0.03);
      K.shell({ mask: K.mask([GR.head]), cuts: [F.ell(fc, H.hs.x * 0.36, H.hs.y * 0.33, 0.12), F.plane(V3(0, 0, H.front - 0.07), V3(0, 0, 1))], off: 0.016, relax: [10, 0.6], tag: main });
      const dark = K.look(0x0a0a10, M.dark, true);
      for (const s of [1, -1]) K.deco(box(0.06, 0.03, 0.02), K.m4(headPoint(K, H.eye + 0.005, s * 0.38, 0.016), 0, s * 0.38, s * 0.25), H.bone, dark);
      headBand(K, H.brow - 0.005, H.brow + 0.012, 0.01, K.look(0x3a2a1e, M.leather), { thick: 0.008 });
      const tag2 = K.look(K.c2, K.id === 'mascara_obsidiana' ? M.glow : M.metal, true);
      K.deco(box(H.hs.x * 0.5, 0.018, 0.02), K.m4(headPoint(K, H.brow + 0.015, 0, 0.02)), H.bone, tag2);
      if (K.id === 'mascara_baile') for (const s of [1, -1]) for (let i = 0; i < 3; i++) feather(K, headPoint(K, H.brow + 0.02, s * 0.75, 0.02), V3(s * (0.5 + i * 0.25), 1, 0.1), 0.15, K.look(i === 1 ? K.c2 : K.c1, M.cloth, true), H.bone, 0.03);
      else for (const s of [1, -1]) K.deco(cone(0.02, 0.08, 4), K.aim(headPoint(K, H.brow + 0.03, s * 0.5, 0.025), V3(s * 0.5, 1, 0.3)), H.bone, tag2);
    },
    diving(K, o) {
      const { MATS: M } = K, H = head(K), brass = K.look(K.c1, M.gold);
      dome(K, { bottom: H.chin - 0.01, off: 0.05, shape: 'round', tag: brass, peak: 0.06, rows: [0.03, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1] });
      const fp = headPoint(K, H.hc.y - 0.01, 0, 0.055);
      K.deco(cyl(0.085, 0.085, 0.02, 12), K.aim(fp, V3(0, 0, 1)), H.bone, K.look(K.c2, M.crystal, true));
      K.deco(ring(0.088, 0.014, 12), K.m4(fp.clone().add(V3(0, 0, 0.006))), H.bone, K.look(K.tone(K.c1, 0.7), M.gold, true));
      for (const s of [1, -1]) { const p = headPoint(K, H.hc.y, s * PI / 2, 0.055); K.deco(cyl(0.045, 0.045, 0.02, 10), K.aim(p, V3(s, 0, 0)), H.bone, K.look(K.c2, M.crystal, true)); K.deco(ring(0.047, 0.01, 10), K.m4(p, 0, PI / 2, 0), H.bone, brass); }
      headBand(K, H.chin - 0.02, H.chin + 0.02, 0.07, K.look(K.tone(K.c1, 0.7), M.gold));
    },
    witch(K, o) {
      const { MATS: M } = K, H = head(K), felt = K.look(K.c1, M.cloth);
      const yb = H.brow + 0.02;
      dome(K, { bottom: yb, off: 0.028, shape: 'round', tag: felt, peak: 0.04, rows: [0.05, 0.2, 0.5, 1] });
      K.loft({ a: V3(H.hc.x, yb + 0.01, H.cz), b: V3(H.hc.x, yb - 0.01, H.cz), rows: [0, 0.5, 1], N: 18, measure: H.mask, pad: 3, skin: H.bone, tag: felt, thick: 0.012, r: (t, th, rm) => rm + 0.03 + (t < 0.5 ? 0 : 0.15) });
      headBand(K, yb, yb + 0.04, 0.036, K.look(K.c2, M.cloth));
      let p = V3(H.hc.x, H.top + 0.02, H.cz), d = V3(0, 1, 0);
      for (let i = 0; i < 4; i++) { const r = 0.12 * (1 - i / 4), h = 0.12; K.deco(cyl(r * 0.75, r, h, 8), K.aim(p.clone().addScaledVector(d, h / 2), d), H.bone, felt); p.addScaledVector(d, h * 0.92); d = d.clone().add(V3(0, 0, -0.35)).normalize(); }
      K.deco(cone(0.03, 0.08, 6), K.aim(p.clone().addScaledVector(d, 0.04), d), H.bone, felt);
      const fr = headPoint(K, yb + 0.03, 0.9, 0.06); K.deco(rock(0.04), K.m4(fr), H.bone, K.look(0x5aa83a, M.leather, true));
      for (const s of [1, -1]) K.deco(ball(0.012, 5, 3), K.m4(fr.clone().add(V3(s * 0.018, 0.03, 0.02))), H.bone, K.look(0xffe08a, M.glow, true));
    },
    antlers(K, o) {
      const { MATS: M } = K, H = head(K), ant = K.look(K.c2, M.bone, true), pd = padAt(K);
      headBand(K, H.brow + 0.01, H.brow + 0.045, 0.02, K.look(K.c1, M.wood), { r: (t, th) => pd(th) });
      for (const s of [1, -1]) {
        const p = V3(H.hc.x + s * H.hs.x * 0.28, H.top - 0.03, H.cz + 0.02);
        horn(K, p, V3(s * 0.55, 1, -0.1), V3(s * 0.4, 0.2, -0.4), 0.3, 0.022, ant, H.bone, 3);
        horn(K, p.clone().add(V3(s * 0.06, 0.1, 0)), V3(s * 0.2, 1, 0.5), V3(0, 0, 0.2), 0.13, 0.014, ant, H.bone, 2);
        horn(K, p.clone().add(V3(s * 0.11, 0.18, -0.02)), V3(s * 0.4, 1, -0.4), V3(0, 0, 0), 0.11, 0.012, ant, H.bone, 2);
      }
      if (K.id === 'coroa_raizes') for (let i = 0; i < 6; i++) { const th = (i / 6) * TAU; const g = gem(0.022); g.scale(1, 0.4, 1.8); K.deco(g, K.aim(headPoint(K, H.brow + 0.03, th, 0.026 + pd(th)), V3(Math.sin(th), 0.5, Math.cos(th))), H.bone, K.look(0x7dcc6a, M.cloth, true)); }
    },
    chef(K, o) {
      const { MATS: M } = K, H = head(K), white = K.look(K.c1, M.cloth);
      headBand(K, H.brow - 0.005, H.brow + 0.07, 0.025, K.look(K.c2, M.cloth), { rows: [0, 0.5, 1] });
      const c = V3(H.hc.x, H.top + 0.04, H.cz);
      K.deco(cyl(H.hs.x * 0.55, H.hs.x * 0.5, 0.12, 10), K.m4(c.clone().add(V3(0, 0.0, 0))), H.bone, white);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; K.deco(ball(0.085, 7, 5), K.m4(c.clone().add(V3(Math.sin(a) * 0.08, 0.1, Math.cos(a) * 0.08))), H.bone, white); }
      K.deco(ball(0.1, 7, 5), K.m4(c.clone().add(V3(0, 0.14, 0))), H.bone, white);
    },
    spikes(K, o) {
      const { MATS: M } = K, H = head(K), base = K.look(K.c1, M.metal), sp = K.look(K.glow || K.c2, K.glow ? M.glow : M.metal, true), pd = padAt(K);
      headBand(K, H.brow + 0.01, H.brow + 0.06, 0.024, base, { r: (t, th) => pd(th) });
      for (let i = 0; i < 9; i++) { const th = (i / 9) * TAU, h = i === 0 ? 0.2 : i % 2 ? 0.1 : 0.14, p = headPoint(K, H.brow + 0.06, th, 0.026 + pd(th)); K.deco(cone(0.026, h, 4), K.aim(p.clone().add(V3(0, h / 2, 0)), V3(Math.sin(th) * 0.2, 1, Math.cos(th) * 0.2)), H.bone, sp); }
    },
    goggles(K, o) {
      const { MATS: M, F } = K, H = head(K), cap = K.look(K.c1, M.leather);
      K.shell({ mask: K.mask([GR.head]), cuts: [F.above(H.brow - 0.005), faceOpen(K, 0.4, 0.3, 0.05)], off: 0.02, relax: [8, 0.55], tag: cap });
      headBand(K, H.brow + 0.03, H.brow + 0.055, 0.03, K.look(0x2a1a12, M.leather));
      for (const s of [1, -1]) {
        const p = headPoint(K, H.brow + 0.045, s * 0.36, 0.04);
        K.deco(cyl(0.042, 0.042, 0.045, 10), K.aim(p, V3(s * 0.35, 0.35, 1)), H.bone, K.look(0x3a2a1e, M.metal, true));
        K.deco(cyl(0.032, 0.032, 0.012, 10), K.aim(p.clone().add(V3(s * 0.008, 0.008, 0.024)), V3(s * 0.35, 0.35, 1)), H.bone, K.look(K.c2, M.glow, true));
      }
    },
    rod(K, o) {
      const { MATS: M } = K, H = head(K), metal = K.look(K.c1, M.metal), copper = K.look(0xc87a3a, M.gold, true);
      dome(K, { bottom: H.brow - 0.01, off: 0.03, shape: 'round', tag: metal, peak: 0.05 });
      headBand(K, H.brow - 0.015, H.brow + 0.02, 0.042, K.look(K.tone(K.c1, 0.7), M.metal));
      const b = V3(H.hc.x, H.top + 0.06, H.cz);
      K.deco(cyl(0.012, 0.018, 0.4, 6), K.m4(b.clone().add(V3(0, 0.2, 0))), H.bone, copper);
      for (const y of [0.12, 0.22, 0.32]) K.deco(ring(0.03, 0.008, 8), K.m4(b.clone().add(V3(0, y, 0)), PI / 2), H.bone, copper);
      K.deco(rock(0.045), K.m4(b.clone().add(V3(0, 0.42, 0))), H.bone, K.look(K.glow || K.c2, M.glow, true));
    },
    halo(K, o) {
      const { MATS: M } = K, H = head(K), gl = K.look(K.glow || K.c1, M.glow, true);
      const c = V3(H.hc.x, H.top + 0.1, H.cz - 0.04);
      K.deco(ring(H.hs.x * 0.52, 0.018, 16, TAU * 0.78), K.m4(c, PI / 2 - 0.35, 0, 0.6), H.bone, gl);
      K.deco(gem(0.03), K.m4(c.clone().add(V3(0.13, 0.02, 0.06))), H.bone, gl);
      K.deco(gem(0.02), K.m4(c.clone().add(V3(0.16, -0.03, 0.09))), H.bone, gl);
    },
    // véu: touca justa, tiara com joia e tecido caindo atrás até os ombros; o de Nyxara cobre do nariz para baixo,
    // o da Carpideira cobre o rosto todo (com dois pontos de luz no lugar dos olhos)
    veil(K, o) {
      const { L, F, MATS: M } = K, H = head(K), cloth = K.look(K.c1, M.cloth), gl = K.look(K.c2, M.glow, true), sheer = K.look(K.tone(K.c1, 1.12), M.cloth);
      K.shell({ mask: K.mask([GR.head]), cuts: [F.above(H.brow - 0.01)], off: 0.016, relax: [8, 0.55], tag: cloth });
      const head0 = rigidSkin(H.bone), neckMask = K.mask([GR.neck, GR.torso]);
      const drapeSkin = (p, t) => { const w = sstep(0.4, 1, t); return w <= 0 ? head0 : mixMaps([[head0, 1 - w], [K.near(p, neckMask), w]]); };
      const y0 = H.brow + 0.015, y1 = L.neck - 0.06;
      K.loft({ a: V3(H.hc.x, y0, H.cz), b: V3(H.hc.x, y1, H.cz), rows: lin(0, 1, 7), N: 18, arc: [0.9, TAU - 0.9], measure: K.mask([GR.head, GR.neck, GR.torso]), pad: 0.025 / (y0 - y1), skin: drapeSkin, tag: cloth, thick: 0.008,
        r: (t, th, rm) => rm + 0.026 + 0.03 * t * t, post: (R) => { for (let k = 0; k < R[0].length; k++) for (let j = 1; j < R.length; j++) R[j][k] = Math.max(R[j][k], R[j - 1][k]); } });
      const full = K.id === 'veu_carpideira', f0 = full ? H.brow + 0.005 : H.eye - 0.035, f1 = H.chin - 0.045;
      K.loft({ a: V3(H.hc.x, f0, H.cz), b: V3(H.hc.x, f1, H.cz), rows: lin(0, 1, 5), N: 16, arc: [-1.25, 1.25], measure: H.mask, pad: 0.025 / (f0 - f1), skin: H.bone, tag: sheer, thick: 0.005,
        r: (t, th, rm) => rm + 0.022 + 0.02 * t, post: (R) => { for (let k = 0; k < R[0].length; k++) for (let j = 1; j < R.length; j++) R[j][k] = Math.max(R[j][k], R[j - 1][k]); } });
      if (full) for (const s of [1, -1]) K.deco(ball(0.012, 6, 4), K.m4(headPoint(K, H.eye, s * 0.3, 0.035)), H.bone, gl);
      headBand(K, H.brow, H.brow + 0.022, 0.028, K.look(K.c2, M.gold), { thick: 0.01 });
      K.deco(gem(0.03), K.m4(headPoint(K, H.brow + 0.012, 0, 0.04), 0, 0, 0, V3(1, 1.3, 0.7)), H.bone, gl);
    },
    beak(K, o) {
      const { MATS: M } = K, H = head(K), main = K.look(K.c1, M.leather);
      dome(K, { bottom: H.chin + 0.04, off: 0.032, shape: 'round', tag: main, peak: 0.05 });
      const fp = headPoint(K, H.eye - 0.03, 0, 0.03);
      K.deco(cone(0.06, 0.26, 4), K.aim(fp.clone().add(V3(0, -0.02, 0.12)), V3(0, -0.35, 1), 1, PI / 4), H.bone, K.look(K.c2, M.bone, true));
      for (const s of [1, -1]) K.deco(box(0.06, 0.025, 0.02), K.m4(headPoint(K, H.eye + 0.02, s * 0.36, 0.034), 0, s * 0.36, 0), H.bone, K.look(0xd8b040, M.glow, true));
      for (let i = 0; i < 5; i++) feather(K, V3(H.hc.x, H.top + 0.01, H.cz - 0.02 - i * 0.04), V3(0, 0.6 - i * 0.15, -1), 0.18, K.look(K.tone(K.c1, 0.8 + (i % 2) * 0.3), M.cloth, true), H.bone, 0.04, PI / 2);
    },
    jester(K, o) {
      const { MATS: M, F } = K, H = head(K);
      K.shell({ mask: K.mask([GR.head]), cuts: [F.above(H.brow - 0.005)], off: 0.02, relax: [8, 0.55], tag: K.look(K.c1, M.cloth), paint: (c) => K.look(c.x >= H.hc.x ? K.c1 : K.c2, M.cloth) });
      headBand(K, H.brow - 0.01, H.brow + 0.03, 0.03, K.look(K.c2, M.cloth));
      for (const [s, col] of [[-1, K.c1], [0, K.c2], [1, K.c1]]) {
        const p = V3(H.hc.x + s * H.hs.x * 0.3, H.top - 0.01, H.cz - (s ? 0 : 0.06));
        const d = s ? V3(s * 0.8, 0.8, 0) : V3(0, 0.6, -0.9);
        let q = p.clone(), dd = d.clone().normalize();
        for (let i = 0; i < 3; i++) { const r = 0.06 * (1 - i / 3.2), l = 0.09; K.deco(cyl(r * 0.7, r, l, 6), K.aim(q.clone().addScaledVector(dd, l / 2), dd), H.bone, K.look(col, M.cloth, true)); q.addScaledVector(dd, l * 0.95); dd = dd.clone().add(V3(0, -0.45, 0)).normalize(); }
        K.deco(ball(0.03, 6, 4), K.m4(q.clone().addScaledVector(dd, 0.02)), H.bone, K.look(0xffd36b, M.gold, true));
      }
    },
  },

  // ============================================================ PEITORAIS
  armor: {
    // 4.17: blusa sem mangas com gola e gravata + saia pregueada com barra colorida (conjunto da Diva)
    diva(K, o) {
      const { L, F, MATS: M } = K, top = K.look(K.c1, M.cloth), acc = K.look(K.c2, M.cloth), blk = K.look(0x1e2024, M.cloth);
      torso(K, { sleeve: 0.06, bottom: L.waist - 0.03, off: 0.012, relax: [6, 0.55], tag: top, neckR: 0.09 });
      const [A, B] = neckAxis(K);
      K.shell({ mask: K.mask([GR.neck, GR.torso]), cuts: [F.below(L.neck + 0.015), F.above(L.neck - 0.05), F.tube(A, B, 0.12)], off: 0.02, relax: [4, 0.5], tag: top });
      K.shell({ mask: K.mask([GR.neck, GR.torso]), cuts: [F.below(L.neck + 0.022), F.above(L.neck + 0.008), F.tube(A, B, 0.12)], off: 0.026, relax: [4, 0.5], tag: acc });
      // gravata: nó na gola e a lâmina deitada no peito até a cintura
      const tieAt = (y, w, h, lift, spin = 0) => {
        const pt = bodyPoint(K, [GR.torso, GR.neck], y, 0); if (!pt) return;
        const n = pt.n.clone().setX(0).normalize(), up = V3(0, 1, 0).addScaledVector(n, -n.y).normalize(), x = V3().crossVectors(up, n).normalize();
        const m = new THREE.Matrix4().makeBasis(x, up, n).multiply(new THREE.Matrix4().makeRotationZ(spin)); m.setPosition(pt.p.clone().addScaledVector(n, lift));
        K.deco(box(w, h, 0.012), m, () => pt.sk, acc);
      };
      tieAt(L.neck - 0.045, 0.04, 0.035, 0.026);
      const y0 = L.neck - 0.07, y1 = L.waist + 0.0, n = 6;
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, y = y0 + (y1 - y0) * t; tieAt(y, 0.034 + 0.018 * t, (y0 - y1) / n * 1.15, 0.02 + 0.004 * t); }
      tieAt(y1 - 0.008, 0.036, 0.036, 0.022, PI / 4);
      // saia: pregas (ondas) e barra colorida
      const sk0 = L.waist - 0.04, sk1 = L.knee + 0.2;
      skirt(K, { top: sk0, bottom: sk1, off: 0.022, flare: 0.08, N: 36, thick: 0.01, tag: blk, wave: (t, th) => 0.014 * (0.3 + t) * Math.abs(Math.sin(th * 9)), paint: (c) => (c.y < sk1 + 0.035 ? acc : blk) });
      belt(K, sk0 + 0.005, 0.028, 0.03, blk, null);
    },
    // couraça de placas
    plate(K, o) {
      const { L, F, MATS: M } = K;
      const main = o.gold ? 0xe8c25a : K.c1, metal = K.look(main, M.metal), metal2 = K.look(K.tone(main, 0.8), M.metal);
      const acc = K.look(o.gold ? 0xb8862a : (K.it.color2 != null ? K.c2 : K.tone(main, 1.15)), M.metal);
      torso(K, { sleeve: 0.18, bottom: L.waist - 0.0, off: 0.032, relax: [12, 0.6], tag: metal, offMax: 0.07 });
      // lâminas da cintura
      for (let k = 0; k < 3; k++) { const y1 = L.waist + 0.015 - k * 0.048, y0 = y1 - 0.058; torsoBand(K, y0, y1, 0.036 + k * 0.006, k % 2 ? metal2 : metal, { relax: [6, 0.55] }); }
      // gola
      const [A, B] = neckAxis(K);
      K.shell({ mask: K.mask([GR.neck, GR.torso]), cuts: [F.below(L.neck + 0.01), F.above(L.neck - 0.07), F.tube(A, B, 0.11)], off: 0.04, relax: [4, 0.5], tag: metal2 });
      // braços: placa do braço e cotoveleira
      K.shell({ mask: K.mask([GR.uarm]), cuts: [sleeveFrom(K, 0.25), sleeveCut(K, 0.85)], off: 0.02, relax: [4, 0.5], tag: metal2 });
      for (const s of [1, -1]) pauldron(K, s, [[0.12, 0.05, metal], [0.085, 0.066, acc]]);
      if (o.cracks || K.glow) { const gl = K.look(K.glow || 0xff5a1f, M.glow, true); for (let i = 0; i < 7; i++) { const pt = bodyPoint(K, [GR.torso], L.waist + 0.05 + i * 0.03, -0.6 + (i % 4) * 0.4); onSurf(K, pt, box(0.012, 0.05, 0.006), 0.036, gl, { spin: i }); } }
      if (o.studs) for (let i = 0; i < 6; i++) onSurf(K, bodyPoint(K, [GR.torso], L.chest - 0.02 + (i % 2) * 0.05, (i - 2.5) * 0.35), ball(0.012, 5, 3), 0.034, acc);
      if (o.spikes) for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const S = K.ax[s].arm.clone().add(V3(0.04 * s, 0.1, -0.02 + i * 0.03)); K.deco(cone(0.022, 0.09, 4), K.aim(S, V3(s * 0.4, 1, 0)), (p) => K.near(p, K.mask([GR.uarm, GR.torso], s)), acc); }
      if (o.tabard) skirt(K, { top: L.waist - 0.02, bottom: L.knee + 0.05, off: 0.04, flare: 0.04, arc: [-0.5, 0.5], N: 4, tag: K.look(K.it.color2 != null ? K.c2 : 0xc0392b, M.cloth), thick: 0.008 });
      if (o.rock) for (let i = 0; i < 8; i++) onSurf(K, bodyPoint(K, [GR.torso], L.waist + 0.04 + (i % 3) * 0.06, -1 + i * 0.3), rock(0.028), 0.03, K.look(K.tone(K.c1, 0.75), M.wood, true));
      if (o.wings) for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const pt = bodyPoint(K, [GR.torso], L.chest + 0.02, PI + s * 0.35); if (pt) feather(K, pt.p.clone().add(V3(0, 0, -0.04)), V3(s * (0.8 - i * 0.12), 0.6 + i * 0.25, -0.5), 0.22 - i * 0.03, K.look(0xf8f4ec, M.bone, true), () => pt.sk, 0.05); }
      belt(K, L.waist - 0.04 - 0.11, 0.032, 0.05, K.look(0x3a2a1e, M.leather), K.look(o.gold ? 0xe8c25a : 0xc8b070, M.gold, true));
    },
    // escamas (couraça com fileiras de escamas)
    scale(K, o) {
      const { L, MATS: M } = K, main = o.gold ? 0xe8d8a0 : K.c1;
      const base = K.look(K.tone(main, 0.7), M.metal), sc = [K.look(main, M.metal, false, 3), K.look(K.tone(main, 0.85), M.metal, false, 3)];
      torso(K, { sleeve: 0.3, bottom: L.waist - 0.05, off: 0.022, relax: [10, 0.6], tag: base });
      const rows = 7, y0 = L.waist - 0.03, y1 = L.chest + 0.05;
      for (let r = 0; r < rows; r++) { const y = y1 - (r * (y1 - y0)) / (rows - 1), n = 14; for (let i = 0; i < n; i++) { const th = (i / n) * TAU + (r % 2) * (PI / n); const pt = bodyPoint(K, [GR.torso, GR.hips], y, th, 0.025); if (!pt) continue; const g = new THREE.SphereGeometry(0.04, 5, 2, 0, TAU, 0, PI / 2); g.scale(1, 0.35, 1.25); onSurf(K, pt, g, 0.022, sc[(r + i) % 2], { m: scaleM(K, pt, 0.024) }); } }
      for (const s of [1, -1]) pauldron(K, s, [[0.11, 0.045, sc[0]], [0.07, 0.058, K.look(K.it.color2 != null ? K.c2 : K.tone(main, 1.15), M.metal)]]);
      belt(K, L.waist - 0.07, 0.03, 0.04, K.look(0x3a2a1e, M.leather), K.look(K.it.color2 != null ? K.c2 : 0xc8b070, M.gold, true));
    },
    // cota de malha (anéis pequenos em faixas)
    mail(K, o) {
      const { L, MATS: M } = K, a = K.look(K.c1, M.metal), b = K.look(K.tone(K.c1, 0.78), M.metal);
      torso(K, { sleeve: 0.55, bottom: L.hips - 0.1, off: 0.016, relax: [8, 0.55], tag: a, bands: [[(x, y) => y, lin(L.hips - 0.1, L.neck, Math.round((L.neck - L.hips + 0.1) / 0.02))]], paint: (c) => (Math.floor(c.y / 0.02 + 0.5) % 2 ? a : b) });
      const sk0 = L.hips - 0.06, sk1 = L.knee + 0.16;
      skirt(K, { top: sk0, bottom: sk1, off: 0.03, flare: 0.03, rows: lin(0, 1, Math.round((sk0 - sk1) / 0.02) + 1), tag: (j) => (j % 2 ? a : b), thick: 0.008 });
      belt(K, L.waist - 0.04, 0.03, 0.03, K.look(0x5a3a22, M.leather), K.look(0xc8b070, M.gold, true));
    },
    // gibão de couro (com amarração e ombreiras de couro)
    jerkin(K, o) {
      const { L, MATS: M } = K, leather = K.look(K.c1, M.leather), dk = K.look(K.tone(K.c1, 0.7), M.leather);
      torso(K, { sleeve: 0.22, bottom: L.hips - 0.06, off: 0.018, relax: [8, 0.55], tag: leather });
      skirt(K, { top: L.hips - 0.02, bottom: L.hips - 0.17, off: 0.032, flare: 0.03, tag: leather, thick: 0.01, wave: (t, th) => 0 });
      for (let i = 0; i < 4; i++) { const y = L.chest + 0.03 - i * 0.045; const pt = bodyPoint(K, [GR.torso], y, 0); for (const s of [1, -1]) onSurf(K, pt, box(0.07, 0.01, 0.008), 0.02, K.look(K.it.color2 != null ? K.c2 : 0x3a2a1e, M.leather, true), { m: K.aim(pt.p.clone().addScaledVector(pt.n, 0.02), pt.n, 1, s * 0.6) }); }
      for (const s of [1, -1]) pauldron(K, s, [[0.1, 0.034, dk]]);
      belt(K, L.waist - 0.05, 0.035, 0.03, K.look(0x2a1a12, M.leather), K.look(0xc8b070, M.gold, true));
    },
    // túnica (manga curta e barra até a coxa) — também gibões de pelo/penas e casacos leves
    tunic(K, o) {
      const { L, MATS: M } = K, cloth = K.look(o.gold ? 0xc8a050 : K.c1, o.fur ? M.fur : M.cloth), trim = K.look(K.it.color2 != null ? K.c2 : K.tone(K.c1, 0.68), M.cloth);
      torso(K, { sleeve: o.long ? 1.85 : 0.6, bottom: L.hips - 0.05, off: 0.014, relax: [6, 0.55], tag: cloth });
      skirt(K, { top: L.hips - 0.02, bottom: o.long ? L.knee - 0.05 : L.knee + 0.17, off: o.long ? 0.04 : 0.03, flare: 0.05, tag: cloth, thick: 0.008, arc: o.long ? [0.25, TAU - 0.25] : null });
      K.shell({ mask: K.mask([GR.uarm, GR.farm]), cuts: [sleeveFrom(K, o.long ? 1.72 : 0.5), sleeveCut(K, o.long ? 1.85 : 0.6)], off: 0.02, relax: [2, 0.5], tag: trim });
      belt(K, L.waist - 0.04, 0.035, 0.03, K.look(0x4a3020, M.leather), K.look(0xc8b070, M.gold, true));
      if (o.fur) for (let i = 0; i < 10; i++) { const th = (i / 10) * TAU; const pt = bodyPoint(K, [GR.torso, GR.neck], L.neck - 0.04, th, 0.03); onSurf(K, pt, rock(0.035), 0.012, K.look(0xf4f0e8, M.fur, true)); }
      if (o.feathers) for (let r = 0; r < 2; r++) for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const pt = bodyPoint(K, [GR.torso], L.chest + 0.02 - r * 0.06, s * (0.4 + i * 0.35)); if (pt) feather(K, pt.p.clone().addScaledVector(pt.n, 0.02), V3(s * 0.2, -1, 0.15), 0.1, K.look(r ? 0xf0e0c0 : K.c1, M.cloth, true), () => pt.sk, 0.03); }
      if (o.gold) for (const s of [1, -1]) pauldron(K, s, [[0.1, 0.03, K.look(0xe8c25a, M.gold)]]);
    },
    // manto/robe longo de mago (mangas de sino, saia até os pés, faixa na frente)
    robe(K, o) {
      const { L, F, MATS: M } = K, cloth = K.look(o.gold ? 0x8a2a2a : K.c1, M.cloth), trimCol = o.gold ? 0xe8c25a : K.it.color2 != null ? K.c2 : 0xe2b33b, trim = K.look(trimCol, M.cloth);
      torso(K, { sleeve: 1.6, bottom: L.hips - 0.05, off: 0.014, relax: [6, 0.55], tag: cloth });
      for (const s of [1, -1]) bellSleeve(K, s, cloth, { from: 0.55, to: 0.1, flare: 0.07 });
      skirt(K, { top: L.hips - 0.02, bottom: L.ankle + 0.04, off: 0.03, flare: 0.12, tag: cloth, thick: 0.01 });
      skirt(K, { top: L.hips - 0.02, bottom: L.ankle + 0.035, off: 0.037, flare: 0.12, arc: [-0.12, 0.12], N: 2, tag: trim, thick: 0.006 });
      // faixa da frente no peito e gola
      K.shell({ mask: K.mask([GR.torso, GR.hips, GR.neck]), cuts: [F.plane(V3(0, 0, K.bp.Spine1.z), V3(0, 0, 1)), (x) => 0.03 - Math.abs(x), neckline(K), F.above(L.hips - 0.05)], off: 0.02, relax: [3, 0.5], tag: trim });
      const [A, B] = neckAxis(K);
      K.shell({ mask: K.mask([GR.neck, GR.torso]), cuts: [F.below(L.neck + 0.0), F.above(L.neck - 0.06), F.tube(A, B, 0.12)], off: 0.024, relax: [4, 0.5], tag: trim });
      belt(K, L.waist - 0.03, 0.04, 0.028, trim, null);
      if (o.stars) for (let i = 0; i < 14; i++) { const th = i * 2.4, y = L.knee - 0.2 + (i % 5) * 0.12; const pt = bodyPoint(K, [GR.torso, GR.hips], Math.max(L.hips + 0.02, Math.min(L.chest, y + 0.5)), th, 0.03); onSurf(K, pt, gem(0.016), 0.022, K.look(K.glow || 0xfff4c0, M.glow, true)); }
      if (o.sun) { const pt = bodyPoint(K, [GR.torso], L.chest, 0); onSurf(K, pt, cyl(0.05, 0.05, 0.012, 12), 0.022, K.look(0xffd36b, M.gold, true), { dir: pt?.n }); for (let i = 0; i < 8; i++) if (pt) K.deco(cone(0.012, 0.035, 3), K.aim(pt.p.clone().addScaledVector(pt.n, 0.03).add(V3(Math.cos(i * PI / 4) * 0.065, Math.sin(i * PI / 4) * 0.065, 0)), V3(Math.cos(i * PI / 4), Math.sin(i * PI / 4), 0)), () => pt.sk, K.look(0xffd36b, M.gold, true)); }
      if (o.leaves) for (let i = 0; i < 10; i++) { const pt = bodyPoint(K, [GR.torso, GR.neck], L.neck - 0.03 - (i % 2) * 0.03, (i / 10) * TAU, 0.03); const g = gem(0.025); g.scale(1, 0.35, 1.8); onSurf(K, pt, g, 0.02, K.look(i % 2 ? 0x7dcc6a : 0x5aa84a, M.cloth, true)); }
      if (o.scales) for (let i = 0; i < 10; i++) { const pt = bodyPoint(K, [GR.torso], L.chest - 0.05 + (i % 3) * 0.04, -0.8 + i * 0.18); const g = new THREE.SphereGeometry(0.03, 5, 2, 0, TAU, 0, PI / 2); g.scale(1, 0.35, 1.2); onSurf(K, pt, g, 0.016, K.look(0xbfe6ff, M.shell, false, 3), { m: scaleM(K, pt, 0.016) }); }
      if (o.gold) for (const s of [1, -1]) pauldron(K, s, [[0.1, 0.032, K.look(0xe8c25a, M.gold)]]);
    },
    // colete (sem mangas, aberto na frente, bolsos)
    vest(K, o) {
      const { L, F, MATS: M } = K, cloth = K.look(K.c1, M.cloth), shirt = K.look(K.it.color2 != null ? K.c2 : 0xe8e0d0, M.cloth);
      torso(K, { sleeve: 0.45, bottom: L.hips - 0.03, off: 0.01, relax: [5, 0.5], tag: shirt });
      torso(K, { sleeve: 0.06, bottom: L.hips - 0.06, off: 0.02, relax: [8, 0.55], tag: cloth, neckR: 0.1, cuts: [F.max(F.neg(F.plane(V3(0, 0, K.bp.Spine1.z + 0.02), V3(0, 0, 1))), (x) => Math.abs(x) - 0.035)] });
      for (const s of [1, -1]) { const pt = bodyPoint(K, [GR.torso, GR.hips], L.waist - 0.02, s * 0.55); onSurf(K, pt, box(0.07, 0.06, 0.012), 0.024, K.look(K.tone(K.c1, 0.75), M.cloth, true)); }
      for (let i = 0; i < 4; i++) onSurf(K, bodyPoint(K, [GR.torso], L.chest + 0.02 - i * 0.05, 0.3), ball(0.01, 5, 3), 0.024, K.look(0xd8c8a0, M.bone, true));
    },
    // retalhos coloridos costurados
    patch(K, o) {
      const { L, MATS: M } = K, cols = [K.c1, K.c2, K.color(0xffd36b), K.color(0x5fc8e8), K.color(0x7dcc6a), K.color(0xff7a3d)];
      const cell = (c) => { const ix = Math.floor((c.x + 1) / 0.07), iy = Math.floor(c.y / 0.07), iz = Math.floor((c.z + 1) / 0.09); return K.look(cols[(ix * 7 + iy * 3 + iz * 5) % cols.length], M.cloth); };
      torso(K, { sleeve: 0.6, bottom: L.hips - 0.06, off: 0.016, relax: [6, 0.55], tag: K.look(K.c1, M.cloth), paint: cell });
      skirt(K, { top: L.hips - 0.03, bottom: L.knee + 0.2, off: 0.03, flare: 0.04, tag: K.look(K.c1, M.cloth), thick: 0.008, paint: cell });
      for (let i = 0; i < 6; i++) onSurf(K, bodyPoint(K, [GR.torso], L.waist + 0.02 + (i % 3) * 0.07, -1.2 + i * 0.5), box(0.05, 0.05, 0.008), 0.02, K.look(cols[(i + 2) % cols.length], M.cloth, true), { spin: 0.4 * i });
      belt(K, L.waist - 0.04, 0.03, 0.028, K.look(0x5a3a22, M.leather), K.look(0xc8b070, M.gold, true));
    },
    // casca de árvore
    bark(K, o) {
      const { L, MATS: M } = K, wood = K.look(K.c1, M.wood), dk = K.look(K.tone(K.c1, 0.7), M.wood, true);
      torso(K, { sleeve: 0.2, bottom: L.hips - 0.06, off: 0.03, relax: [10, 0.6], tag: wood });
      for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) { const th = (i / 12) * TAU + r * 0.2; const pt = bodyPoint(K, [GR.torso, GR.hips], L.waist - 0.02 + r * 0.075, th, 0.025); onSurf(K, pt, box(0.035, 0.09, 0.016), 0.03, r % 2 ? dk : K.look(K.tone(K.c1, 0.85), M.wood, true), { m: K.aim(pt.p.clone().addScaledVector(pt.n, 0.03), V3(0, 1, 0), 1, Math.atan2(pt.n.x, pt.n.z)) }); }
      for (const s of [1, -1]) { pauldron(K, s, [[0.11, 0.05, dk]]); K.deco(rock(0.06), K.m4(K.ax[s].arm.clone().add(V3(0.05 * s, 0.07, 0))), (p) => K.near(p, K.mask([GR.uarm, GR.torso], s)), dk); }
      for (let i = 0; i < 7; i++) { const pt = bodyPoint(K, [GR.torso], L.waist + 0.03 + (i % 4) * 0.05, -1.2 + i * 0.4); const g = gem(0.03); g.scale(1, 0.35, 1.7); onSurf(K, pt, g, 0.036, K.look(K.c2, M.cloth, true), { spin: i }); }
      skirt(K, { top: L.hips - 0.03, bottom: L.hips - 0.18, off: 0.04, flare: 0.03, tag: dk, thick: 0.012, N: 12 });
    },
    // casaco longo aberto atrás (abas), gola alta
    coat(K, o) {
      const { L, F, MATS: M } = K, cloth = K.look(K.c1, M.leather), trim = K.look(K.it.color2 != null ? K.c2 : K.tone(K.c1, 0.7), M.leather);
      torso(K, { sleeve: 1.88, bottom: L.hips - 0.06, off: 0.016, relax: [6, 0.55], tag: cloth, neckR: 0.095 });
      K.shell({ mask: K.mask([GR.farm, GR.hand]), cuts: [sleeveFrom(K, 1.7), sleeveCut(K, 1.88)], off: 0.026, relax: [2, 0.5], tag: trim });
      skirt(K, { top: L.hips - 0.03, bottom: o.long ? L.knee - 0.12 : L.knee + 0.02, off: 0.044, flare: 0.08, arc: [0.3, TAU - 0.3], tag: cloth, thick: 0.01 });
      const [A, B] = neckAxis(K);
      K.shell({ mask: K.mask([GR.neck, GR.torso]), cuts: [F.below(L.neck + 0.03), F.above(L.neck - 0.07), F.tube(A, B, 0.13), F.neg(F.plane(V3(0, 0, K.bp.Neck.z + 0.05), V3(0, 0, 1)))], off: 0.035, relax: [4, 0.5], tag: trim });
      for (let i = 0; i < 4; i++) onSurf(K, bodyPoint(K, [GR.torso], L.chest + 0.02 - i * 0.055, 0.12), ball(0.012, 5, 3), 0.02, K.look(0xc8b070, M.gold, true));
      belt(K, L.waist - 0.04, 0.035, 0.03, K.look(0x2a1a12, M.leather), K.look(0xc8b070, M.gold, true));
    },
    // conchas gigantes
    shells(K, o) {
      const { L, MATS: M } = K, base = K.look(K.c1, M.shell), acc = K.look(K.c2, M.shell, true);
      torso(K, { sleeve: 0.2, bottom: L.hips - 0.06, off: 0.026, relax: [10, 0.6], tag: base });
      for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) { const th = (i / 8) * TAU + r * 0.39; const pt = bodyPoint(K, [GR.torso, GR.hips], L.waist + r * 0.08, th, 0.025); const g = new THREE.SphereGeometry(0.05, 6, 2, 0, TAU, 0, PI / 2); g.scale(1, 0.4, 1); onSurf(K, pt, g, 0.026, K.smooth((r + i) % 2 ? acc : K.look(K.tone(K.c1, 1.12), M.shell, true)), { m: scaleM(K, pt, 0.026) }); }
      for (const s of [1, -1]) { pauldron(K, s, [[0.11, 0.05, acc]]); const S = K.ax[s].arm.clone().add(V3(0.04 * s, 0.09, 0)); K.deco(cone(0.075, 0.12, 7), K.aim(S, V3(s * 0.7, 1, 0), 1, 0.3), (p) => K.near(p, K.mask([GR.uarm, GR.torso], s)), acc); }
      skirt(K, { top: L.hips - 0.03, bottom: L.hips - 0.16, off: 0.04, flare: 0.03, tag: base, thick: 0.012 });
    },
    // arreio de couro em X (sem camisa)
    harness(K, o) {
      const { L, F, MATS: M } = K, strap = K.look(K.c1, M.leather), metal = K.look(K.c2, M.metal, true);
      const T = K.mask([GR.torso, GR.hips, GR.neck]);
      for (const s of [1, -1]) {
        const n = V3(1, s * 0.9, 0).normalize(), p = V3(0, L.chest - 0.02, 0);
        K.shell({ mask: T, cuts: [F.min((x, y, z) => 0.022 - Math.abs((x - p.x) * n.x + (y - p.y) * n.y)), F.below(L.shoulder + 0.03), F.above(L.waist - 0.04)], off: 0.014, relax: [3, 0.5], tag: strap });
      }
      belt(K, L.waist - 0.03, 0.045, 0.022, strap, metal);
      for (const z of [1, -1]) { const pt = bodyPoint(K, [GR.torso], L.chest - 0.02, z > 0 ? 0 : PI); onSurf(K, pt, ring(0.03, 0.009, 10), 0.02, metal, { dir: V3(0, 1, 0) }); }
      for (const s of [1, -1]) { pauldron(K, s, [[0.1, 0.035, strap]]); for (let i = 0; i < 2; i++) K.deco(cone(0.02, 0.07, 4), K.aim(K.ax[s].arm.clone().add(V3(0.05 * s, 0.085, -0.015 + i * 0.03)), V3(s * 0.4, 1, 0)), (p) => K.near(p, K.mask([GR.uarm, GR.torso], s)), metal); }
    },
    // avental de trabalho
    apron(K, o) {
      const { L, F, MATS: M } = K, shirt = K.look(0xd8c8a8, M.cloth), ap = K.look(K.c1, M.leather), strap = K.look(K.it.color2 != null ? K.c2 : K.tone(K.c1, 0.6), M.leather);
      torso(K, { sleeve: 0.85, bottom: L.hips - 0.05, off: 0.01, relax: [5, 0.5], tag: shirt });
      K.shell({ mask: K.mask([GR.torso, GR.hips, GR.thigh]), cuts: [F.plane(V3(0, 0, K.bp.Spine1.z + 0.03), V3(0, 0, 1)), F.below(L.chest + 0.04), F.above(L.hips - 0.06), (x) => 0.12 - Math.abs(x)], off: 0.02, relax: [5, 0.55], tag: ap });
      skirt(K, { top: L.hips - 0.03, bottom: L.knee + 0.04, off: 0.03, flare: 0.03, arc: [-0.8, 0.8], N: 6, tag: ap, thick: 0.01 });
      for (const s of [1, -1]) K.shell({ mask: K.mask([GR.torso, GR.neck]), cuts: [F.tube(V3(s * 0.05, L.chest + 0.04, 0.1), V3(s * 0.035, L.neck + 0.1, -0.1), 0.017), F.above(L.chest + 0.02)], off: 0.018, relax: [2, 0.5], tag: strap });
      belt(K, L.waist - 0.02, 0.03, 0.024, strap, null);
      const pt = bodyPoint(K, [GR.torso, GR.hips], L.waist - 0.06, 0); onSurf(K, pt, box(0.12, 0.08, 0.01), 0.026, strap);
      if (K.id === 'avental_chamuscado') for (let i = 0; i < 5; i++) onSurf(K, bodyPoint(K, [GR.torso, GR.hips], L.waist + 0.08 - i * 0.06, -0.3 + (i % 3) * 0.3), new THREE.CircleGeometry(0.02 + (i % 2) * 0.012, 6), 0.023, K.look(0x1a1210, M.dark, true), { dir: V3(0, 0, 1) });
    },
    // cristais brilhando
    crystal(K, o) {
      const { L, MATS: M } = K, base = K.look(K.c1, M.metal), cr = K.look(K.glow || K.c2, M.glow, true);
      torso(K, { sleeve: 0.2, bottom: L.waist - 0.03, off: 0.028, relax: [10, 0.6], tag: base });
      for (let k = 0; k < 2; k++) torsoBand(K, L.waist - 0.02 - k * 0.05 - 0.05, L.waist - 0.02 - k * 0.05, 0.034 + k * 0.006, K.look(K.tone(K.c1, 0.8), M.metal));
      for (let i = 0; i < 7; i++) { const pt = bodyPoint(K, [GR.torso], L.chest - 0.04 + (i % 3) * 0.04, -0.9 + i * 0.3); const g = gem(0.03); g.scale(0.7, 1.6, 0.7); onSurf(K, pt, g, 0.04, cr, { spin: i }); }
      for (const s of [1, -1]) { pauldron(K, s, [[0.11, 0.05, base]]); for (let i = 0; i < 3; i++) { const g = gem(0.03); g.scale(0.6, 2, 0.6); K.deco(g, K.aim(K.ax[s].arm.clone().add(V3((0.05 + i * 0.012) * s, 0.1, -0.025 + i * 0.025)), V3(s * (0.3 + i * 0.2), 1, -0.2 + i * 0.2)), (p) => K.near(p, K.mask([GR.uarm, GR.torso], s)), cr); } }
    },
    // penas em camadas
    feathers(K, o) {
      const { L, MATS: M } = K, base = K.look(K.c1, M.leather), f1 = K.look(K.c1, M.cloth, true), f2 = K.look(K.c2, M.cloth, true);
      torso(K, { sleeve: 0.3, bottom: L.hips - 0.06, off: 0.018, relax: [8, 0.55], tag: base });
      for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) { const th = (i / 12) * TAU + (r % 2) * 0.26; const pt = bodyPoint(K, [GR.torso, GR.hips], L.chest - r * 0.07, th, 0.025); if (!pt) continue; feather(K, pt.p.clone().addScaledVector(pt.n, 0.022), pt.n.clone().multiplyScalar(0.25).add(V3(0, -1, 0)), 0.1, r % 2 ? f2 : f1, () => pt.sk, 0.032, Math.atan2(pt.n.x, pt.n.z)); }
      for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const S = K.ax[s].arm.clone().add(V3(0.05 * s, 0.07, -0.04 + i * 0.027)); feather(K, S, V3(s * 1, -0.4, 0), 0.16, i % 2 ? f2 : f1, (p) => K.near(p, K.mask([GR.uarm, GR.torso], s)), 0.035); }
      skirt(K, { top: L.hips - 0.03, bottom: L.hips - 0.16, off: 0.03, flare: 0.04, tag: f1, thick: 0.01 });
    },
  },

  // ============================================================ LUVAS
  gloves: {
    // 4.17: mangas soltas longas (presas acima do cotovelo, boca larga no pulso) com faixas coloridas
    armsleeves(K, o) {
      const { MATS: M } = K, blk = K.look(K.c1, M.cloth), acc = K.look(K.c2, M.cloth);
      K.shell({ mask: K.mask([GR.uarm, GR.farm, GR.hand]), cuts: [sleeveFrom(K, 0.72), sleeveCut(K, 1.75)], off: 0.016, relax: [3, 0.5], tag: blk });
      K.shell({ mask: K.mask([GR.uarm, GR.farm]), cuts: [sleeveFrom(K, 0.7), sleeveCut(K, 0.78)], off: 0.024, relax: [3, 0.5], tag: acc });
      for (const s of [1, -1]) { bellSleeve(K, s, blk, { from: 0.5, to: 0.25, flare: 0.07 }); }
      for (const s of [1, -1]) { const pt = limbPoint(K, 'fore', s, 0.55, PI / 2, [GR.farm]); onSurf(K, pt, box(0.012, 0.03, 0.1), 0.03, K.look(K.c2, M.glow, true), { m: pt ? K.aim(pt.p.clone().addScaledVector(pt.n, 0.03), pt.n, 1, 0).multiply(new THREE.Matrix4().makeRotationX(PI / 2)) : null }); }
    },
    mitts(K, o) {
      const { MATS: M } = K, main = K.look(K.c1, M.leather), cuff = K.look(K.c2, M.leather);
      glove(K, 0.62, 0.012, main, { relax: [6, 0.55] });
      foreBand(K, 0.6, 0.78, 0.022, cuff);
    },
    wraps(K, o) {
      const { MATS: M } = K, a = K.look(K.c1, M.cloth), b = K.look(K.c2, M.cloth);
      const wf = (x, y, z) => armPos(K)(x, y, z) * 0.24 + (z - K.ax[x >= 0 ? 1 : -1].fore.z) * 0.6;
      K.shell({ mask: K.mask([GR.hand, GR.farm]), cuts: [only(K, [GR.farm, GR.uarm], along(K, 'fore', 0.35), 1), only(K, [GR.hand], (x, y, z) => -along(K, 'hand', 0.5)(x, y, z), 1)], bands: [[wf, lin(0.2, 0.7, 26)]], off: 0.01, relax: [3, 0.5], tag: a,
        paint: (c) => (Math.floor(wf(c.x, c.y, c.z) / 0.02) % 2 ? a : b) });
      foreBand(K, 0.33, 0.42, 0.016, b);
    },
    gauntlet(K, o) {
      const { MATS: M, F } = K, metal = K.look(K.c1, M.metal), dk = K.look(K.tone(K.c1, 0.8), M.metal);
      glove(K, 0.5, 0.013, metal, { relax: [3, 0.5] });
      foreBand(K, 0.42, 0.82, 0.032, dk, { relax: [4, 0.55] });
      for (const s of [1, -1]) {
        const a = K.ax[s], kn = a.hand.clone().lerp(a.handEnd, 0.42);
        K.shell({ mask: K.mask([GR.hand], s), cuts: [F.ball(kn, 0.05), F.plane(a.hand, V3(s, 0, 0))], off: 0.024, relax: [3, 0.5], tag: K.look(K.glow || K.c2, K.glow ? M.glow : M.metal) });
      }
    },
    claws(K, o) {
      const { MATS: M } = K, main = K.look(K.c1, M.leather), claw = K.look(K.c2, M.bone, true);
      glove(K, 0.6, 0.012, main, { relax: [4, 0.5] });
      foreBand(K, 0.55, 0.75, 0.024, K.look(K.tone(K.c1, 0.75), M.leather));
      for (const s of [1, -1]) {
        const a = K.ax[s], dir = a.handEnd.clone().sub(a.hand).normalize();
        for (let i = 0; i < 3; i++) {
          const tip = a.handEnd.clone().add(V3(0, 0, (i - 1) * 0.022)).addScaledVector(dir, -0.012);
          K.deco(cone(0.011, 0.075, 4), K.aim(tip.clone().addScaledVector(dir, 0.03).add(V3(0, 0, 0.004)), dir.clone().add(V3(0, 0, 0.25))), (p) => K.near(p, K.mask([GR.hand], s)), claw);
        }
      }
    },
    bracer(K, o) {
      const { MATS: M } = K, main = K.look(K.c1, M.leather), acc = K.look(K.glow || K.c2, K.glow ? M.glow : M.metal, true);
      glove(K, 0.92, 0.01, K.look(K.tone(K.c1, 0.8), M.leather), { fingers: false, tipT: 0.5 });
      foreBand(K, 0.25, 0.9, 0.03, main, { relax: [5, 0.55] });
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const pt = limbPoint(K, 'fore', s, 0.38 + i * 0.2, PI / 2, [GR.farm]); onSurf(K, pt, box(0.03, 0.018, 0.01), 0.032, acc, { spin: 0 }); }
    },
    knuckles(K, o) {
      const { MATS: M } = K, main = K.look(K.c1, M.leather), stud = K.look(K.glow || K.c2, K.glow ? M.glow : M.metal, true);
      glove(K, 0.62, 0.014, main, { relax: [5, 0.55] });
      foreBand(K, 0.6, 0.8, 0.026, K.look(K.c2, M.metal));
      for (const s of [1, -1]) { const a = K.ax[s]; for (let i = 0; i < 4; i++) { const p = a.hand.clone().lerp(a.handEnd, 0.55).add(V3(s * 0.028, 0, (i - 1.5) * 0.018)); K.deco(box(0.016, 0.02, 0.016), K.aim(p, V3(s, 0, 0)), (q) => K.near(q, K.mask([GR.hand], s)), stud); } }
    },
  },

  // ============================================================ PERNEIRAS
  legs: {
    // 4.17: meias longas até a coxa com faixa colorida no alto
    thighhigh(K, o) {
      const { L, MATS: M } = K, top = L.knee + 0.24;
      pants(K, top, L.ankle - 0.01, 0.006, K.look(K.c1, M.cloth));
      legBand(K, top - 0.035, top, 0.012, K.look(K.c2, M.cloth));
    },
    trousers(K, o) {
      const { L, MATS: M } = K;
      pants(K, L.waist + 0.005, L.ankle + 0.03, 0.009, K.look(K.c1, M.cloth));
      legBand(K, L.ankle + 0.03, L.ankle + 0.06, 0.013, K.look(K.c2, M.cloth));
      pants(K, L.waist + 0.005, L.waist - 0.03, 0.016, K.look(0x3a2a1e, M.leather));
      kneePatch(K, K.look(K.tone(K.c1, 0.8), M.cloth));
    },
    shorts(K, o) {
      const { L, MATS: M } = K;
      pants(K, L.waist + 0.005, L.knee + 0.14, 0.012, K.look(K.c1, M.cloth));
      legBand(K, L.knee + 0.14, L.knee + 0.17, 0.016, K.look(K.c2, M.cloth));
      pants(K, L.waist + 0.005, L.waist - 0.03, 0.018, K.look(K.c2, M.cloth));
    },
    kilt(K, o) {
      const { L, MATS: M } = K, a = K.look(K.c1, M.cloth), b = K.look(K.tone(K.c1, 0.82), M.cloth);
      const U = K.under; // debaixo de um casaco aberto: saiote justo, por dentro das abas
      skirt(K, { top: L.waist + 0.0, bottom: L.knee + 0.09, off: U ? 0.01 : 0.022, flare: U ? Math.min(0.03, U.flare * 0.4) : 0.07, N: 18, tag: a, paint: (c) => (Math.floor((Math.atan2(c.x, c.z) + PI) / (TAU / 18)) % 2 ? a : b), thick: 0.01 });
      pants(K, L.waist + 0.01, L.waist - 0.035, 0.034, K.look(K.c2, M.leather));
      const pt = bodyPoint(K, [GR.hips, GR.torso], L.waist - 0.012, 0); onSurf(K, pt, box(0.06, 0.05, 0.015), 0.038, K.look(K.c2, M.metal, true));
    },
    greaves(K, o) {
      const { L, MATS: M } = K;
      pants(K, L.waist + 0.005, L.ankle + 0.03, 0.009, K.look(K.tone(K.c1, 0.55), M.cloth));
      shinPlate(K, 0.028, K.look(K.c1, M.metal));
      kneeCop(K, 0.035, K.look(K.c2, M.metal));
      for (const s of [1, -1]) K.shell({ mask: K.mask([GR.thigh], s), cuts: [K.F.plane(K.ax[s].up.clone().add(V3(0, 0, 0.0)), V3(0, 0, 1)), along(K, 'thigh', 0.3), K.F.neg(along(K, 'thigh', 0.85))], off: 0.022, relax: [5, 0.55], tag: K.look(K.tone(K.c1, 0.85), M.metal) });
      pants(K, L.waist + 0.005, L.waist - 0.03, 0.016, K.look(0x3a2a1e, M.leather));
    },
    puffy(K, o) {
      const { L, MATS: M } = K;
      const amp = K.under ? 0.012 : 0.03; // debaixo de um casaco aberto: menos bufante (fica por dentro das abas)
      const bump = (x, y) => 0.01 + amp * Math.sin(clamp((y - L.ankle) / (L.waist - L.ankle), 0, 1) * PI) ** 0.7;
      pants(K, L.waist + 0.005, L.ankle + 0.03, bump, K.look(K.c1, M.cloth), { relax: [10, 0.6], offMax: (x, y) => bump(x, y) + 0.02 });
      legBand(K, L.ankle + 0.02, L.ankle + 0.06, 0.016, K.look(K.c2, M.cloth));
      pants(K, L.waist + 0.005, L.waist - 0.035, 0.03, K.look(K.c2, M.cloth));
      if (K.glow) legBand(K, L.knee + 0.08, L.knee + 0.1, 0.045, K.look(K.glow, M.glow), { relax: [3, 0.5] });
    },
    furred(K, o) {
      const { L, MATS: M } = K, fur = K.look(K.c2, M.fur, true);
      pants(K, L.waist + 0.005, L.ankle + 0.03, 0.012, K.look(K.c1, M.leather));
      for (const s of [1, -1]) for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const pt = limbPoint(K, 'shin', s, 0.45 + r * 0.17, (i / 6) * TAU + r * 0.5, [GR.shin]); onSurf(K, pt, rock(0.035), 0.012, fur); }
      pants(K, L.waist + 0.005, L.waist - 0.03, 0.02, K.look(K.tone(K.c1, 0.7), M.leather));
    },
    plated(K, o) {
      const { L, MATS: M } = K, dk = K.look(K.tone(K.c1, 0.6), M.leather), pl = K.look(K.c1, M.metal), pl2 = K.look(K.c2, M.metal);
      pants(K, L.waist + 0.005, L.ankle + 0.03, 0.01, dk);
      for (const s of [1, -1]) for (let k = 0; k < 3; k++) K.shell({ mask: K.mask([GR.thigh], s), cuts: [K.F.plane(K.ax[s].up.clone().add(V3(0, 0, -0.01)), V3(0, 0, 1)), along(K, 'thigh', 0.18 + k * 0.22), K.F.neg(along(K, 'thigh', 0.42 + k * 0.22))], off: 0.022 + k * 0.004, relax: [4, 0.5], tag: k % 2 ? pl2 : pl });
      shinPlate(K, 0.026, pl);
      kneeCop(K, 0.034, pl2);
      pants(K, L.waist + 0.005, L.waist - 0.03, 0.018, K.look(0x2a1a12, M.leather));
    },
    striped(K, o) {
      const { L, MATS: M } = K, a = K.look(K.c1, M.cloth), b = K.look(K.c2, M.cloth);
      pants(K, L.waist + 0.005, L.ankle + 0.03, 0.01, a, { bands: [[(x, y) => y, lin(0.07, 1.4, 20)]], paint: (c) => (Math.floor(c.y / 0.07) % 2 ? a : b) });
      pants(K, L.waist + 0.005, L.waist - 0.03, 0.016, K.look(0x2a2a30, M.leather));
    },
  },

  // ============================================================ BOTAS
  boots: {
    // 4.17: botas altas acima do joelho, sola e faixa coloridas
    thighboots(K, o) {
      const { L, MATS: M } = K, top = L.knee + 0.07, blk = K.look(K.c1, M.leather), acc = K.look(K.c2, M.leather);
      bootShell(K, top, 0.018, blk);
      legBand(K, top - 0.035, top, 0.026, acc);
      sole(K, 0.026, acc, 0.035);
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const pt = limbPoint(K, 'shin', s, 0.25 + i * 0.22, 0, [GR.shin]); onSurf(K, pt, box(0.03, 0.006, 0.006), 0.022, acc); }
    },
    boots(K, o) {
      const { L, MATS: M } = K, top = L.ankle + 0.13;
      bootShell(K, top, 0.018, K.look(K.c1, M.leather));
      legBand(K, top - 0.03, top, 0.026, K.look(K.c2, M.leather));
      sole(K, 0.026, K.look(K.tone(K.c1, 0.4), M.leather));
    },
    tall(K, o) {
      const { L, MATS: M } = K, top = L.knee - 0.04;
      bootShell(K, top, 0.02, K.look(K.c1, M.leather));
      legBand(K, top - 0.05, top, 0.03, K.look(K.tone(K.c1, 0.85), M.leather));
      sole(K, 0.028, K.look(K.tone(K.c1, 0.4), M.leather));
      for (const s of [1, -1]) { const pt = limbPoint(K, 'shin', s, 0.82, PI / 2, [GR.shin]); onSurf(K, pt, box(0.035, 0.03, 0.01), 0.024, K.look(K.c2, M.metal, true)); }
      legBand(K, L.ankle + 0.03, L.ankle + 0.05, 0.026, K.look(K.c2, M.leather));
    },
    patchboots(K, o) {
      STY.boots.boots(K, o);
      const { MATS: M } = K;
      for (const s of [1, -1]) { onSurf(K, limbPoint(K, 'shin', s, 0.9, 0.4, [GR.shin]), box(0.04, 0.035, 0.008), 0.022, K.look(K.c2, M.cloth, true)); const t = footPoint(K, s, 'toe'); K.deco(box(0.035, 0.03, 0.01), K.aim(t.clone().add(V3(0, 0.035, -0.02)), V3(0, 0.7, 1)), (p) => K.near(p, K.mask([GR.foot], s)), K.look(0x5fc8e8, M.cloth, true)); }
    },
    sandals(K, o) {
      const { L, MATS: M } = K, strap = K.look(K.c2, M.leather);
      sole(K, 0.03, K.look(K.c1, M.wood), 0.025);
      for (const s of [1, -1]) { const a = K.ax[s]; for (const t of [0.35, 0.7]) K.shell({ mask: K.mask([GR.foot], s), cuts: [(x, y, z) => 0.014 - Math.abs(z - (a.foot.z + (a.toeEnd.z - a.foot.z) * t))], off: 0.012, relax: [2, 0.5], tag: strap }); }
      legBand(K, L.ankle - 0.005, L.ankle + 0.02, 0.014, strap);
    },
    clogs(K, o) {
      const { L, MATS: M } = K, wood = K.look(K.c1, M.wood);
      bootShell(K, L.ankle + 0.01, 0.03, wood, { relax: [12, 0.6] });
      sole(K, 0.04, K.look(K.tone(K.c1, 0.7), M.wood), 0.03);
      for (const s of [1, -1]) { const t = footPoint(K, s, 'toe'); K.deco(box(0.09, 0.02, 0.06), K.aim(t.clone().add(V3(0, 0.06, -0.07)), V3(0, 1, 0.3)), (p) => K.near(p, K.mask([GR.foot], s)), K.look(K.c2, M.leather, true)); }
    },
    curled(K, o) {
      const { L, MATS: M } = K, cloth = K.look(K.c1, M.cloth), tip = K.look(K.glow || K.c2, K.glow ? M.glow : M.metal, true);
      bootShell(K, L.ankle + 0.02, 0.014, cloth, { relax: [6, 0.55] });
      legBand(K, L.ankle - 0.0, L.ankle + 0.025, 0.02, K.look(K.c2, M.cloth));
      for (const s of [1, -1]) {
        const t = footPoint(K, s, 'toe'), skin = (p) => K.near(p, K.mask([GR.foot], s));
        horn(K, t.clone().add(V3(0, 0.035, -0.03)), V3(0, 0.15, 1), V3(0, 1.6, -0.6), 0.13, 0.03, cloth, skin, 3);
        K.deco(ball(0.022, 6, 4), K.m4(t.clone().add(V3(0, 0.13, 0.05))), skin, tip);
      }
    },
    fur(K, o) {
      const { L, MATS: M } = K, top = L.ankle + 0.12;
      bootShell(K, top, 0.02, K.look(K.c1, M.leather));
      sole(K, 0.028, K.look(K.tone(K.c1, 0.45), M.leather));
      for (const s of [1, -1]) for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) { const pt = limbPoint(K, 'shin', s, 0.72 + r * 0.08, (i / 7) * TAU + r * 0.45, [GR.shin]); onSurf(K, pt, rock(0.036), 0.018, K.look(K.c2, M.fur, true)); }
    },
    sabatons(K, o) {
      const { L, MATS: M } = K, top = L.ankle + 0.11, metal = K.look(K.c1, M.metal), lame = K.look(K.tone(K.c1, 0.8), M.metal);
      bootShell(K, top, 0.02, metal, { relax: [6, 0.55] });
      for (const s of [1, -1]) { const a = K.ax[s]; for (let k = 0; k < 3; k++) { const z0 = a.foot.z + 0.02 + k * 0.035; K.shell({ mask: K.mask([GR.foot], s), cuts: [(x, y, z) => z - z0, (x, y, z) => z0 + 0.04 - z, K.F.above(0.03)], off: 0.028 + k * 0.004, relax: [3, 0.5], tag: K.glow && k === 1 ? K.look(K.glow, M.glow) : k % 2 ? lame : metal }); } }
      legBand(K, top - 0.025, top, 0.03, K.look(K.c2, M.metal));
      sole(K, 0.03, K.look(K.tone(K.c1, 0.45), M.metal));
    },
    spiked(K, o) {
      STY.boots.boots(K, o);
      const { MATS: M } = K, sp = K.look(K.glow || K.c2, K.glow ? M.glow : M.metal, true);
      for (const s of [1, -1]) { const skin = (p) => K.near(p, K.mask([GR.foot, GR.shin], s)), t = footPoint(K, s, 'toe'), h = footPoint(K, s, 'heel'); for (let i = 0; i < 3; i++) K.deco(cone(0.016, 0.06, 4), K.aim(t.clone().add(V3((i - 1) * 0.03, 0.05, -0.04)), V3((i - 1) * 0.3, 0.6, 1)), skin, sp); K.deco(cone(0.02, 0.07, 4), K.aim(h.clone().add(V3(0, 0.06, -0.02)), V3(0, 0.3, -1)), skin, sp); }
    },
    winged(K, o) {
      STY.boots.boots(K, o);
      const { MATS: M } = K, w = K.look(K.c2, M.cloth, true);
      for (const s of [1, -1]) { const pt = limbPoint(K, 'shin', s, 0.82, PI / 2, [GR.shin]); if (!pt) continue; for (let i = 0; i < 3; i++) feather(K, pt.p.clone().add(V3(s * 0.025, 0, -0.01)), V3(s * 0.5, 0.5 + i * 0.3, -1), 0.13 - i * 0.025, w, () => pt.sk, 0.03); }
    },
  },
};
// remendo no joelho (calça comum)
function kneePatch(K, tag) {
  for (const s of [1, -1]) { const a = K.ax[s]; K.shell({ mask: K.mask([GR.shin, GR.thigh], s), cuts: [K.F.ball(a.knee.clone().add(V3(0, 0.0, 0.05)), 0.05), K.F.plane(a.knee, V3(0, 0, 1))], off: 0.014, relax: [2, 0.5], tag }); }
}
// matriz de escama: deitada na superfície, apontando para baixo
function scaleM(K, pt, lift) {
  const n = pt.n.clone().normalize(), down = V3(0, -1, 0).addScaledVector(n, n.y).normalize();
  const x = V3().crossVectors(down, n).normalize();
  const m = new THREE.Matrix4().makeBasis(x, n, down.clone().negate());
  m.setPosition(pt.p.clone().addScaledVector(n, lift).addScaledVector(down, 0.01));
  return m;
}

// ---------------------------------------------------------------- entrada: qual estilo cada peça usa e como montar
export function armorStyle(id, it, slot) {
  if (!it) return null;
  let style = BY_ID[id] || (it.model ? (it.model.startsWith('sig_') ? it.model.slice(4) : BY_MODEL[it.model]) : null);
  const table = STY[slot] || {};
  if (!style || !table[style]) style = { helmet: 'helm', armor: 'tunic', gloves: 'mitts', legs: 'trousers', boots: 'boots' }[slot];
  return { style, opt: OPT[id] || {} };
}
export function buildArmorStyle(K, slot, style, o) {
  const fn = (STY[slot] || {})[style];
  if (fn) fn(K, o);
}
export const armorStyleNames = () => Object.fromEntries(Object.entries(STY).map(([k, v]) => [k, Object.keys(v)]));

// 4.13: ajudantes usados pelos cabelos e partes de raça (js/content/heroLookStyles.js)
export const AH = { head, headPoint, headBand, dome, faceOpen, horn, feather, flower, mixMaps, sstep, lin, clamp, GR, V3, PI, TAU, box, cone, cyl, ball, gem, rock, ring, bodyPoint, limbPoint, onSurf };
