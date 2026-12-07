// boat3d.js — modelos 3D dos barcos (Atualização 4.6). Um único construtor monta qualquer barco a partir
// da configuração (casco, cores, vela, emblema, carranca e bandeira), igual para os barcos prontos e o
// personalizado. Também desenha a prévia 2D (SVG) usada no estaleiro.
import * as THREE from './lib/three.module.min.js';
import { Batcher, vcMat } from './models.js';
import { HULLS, BOAT_COLORS, SAIL_COLORS, EMBLEMS, FIGUREHEADS, FLAG_COLORS, parseBoatCfg } from './content/boats.js';

const DECK = 0xb08458;
// Casco em seções: largura ao longo do comprimento, fundo em "V" e popa reta. Frente = +z.
function hullGeo(L, Bm, D) {
  const S = 10, pos = [];
  const sec = [];
  for (let i = 0; i <= S; i++) {
    const t = i / S, z = -L / 2 + t * L;
    const w = (Bm / 2) * (t < 0.12 ? 0.78 + t * 1.6 : t > 0.62 ? Math.max(0.02, Math.cos(((t - 0.62) / 0.38) * Math.PI / 2) ** 0.8) : 0.98);
    const rise = t > 0.7 ? (t - 0.7) * D * 1.4 : 0; // proa sobe
    const top = 0.5 + rise, bot = -D + (t > 0.75 ? (t - 0.75) * D * 2.6 : 0) + (t < 0.08 ? (0.08 - t) * D * 2 : 0);
    sec.push([[-w, top, z], [-w * 0.82, bot * 0.45 + top * 0.1, z], [0, bot, z], [w * 0.82, bot * 0.45 + top * 0.1, z], [w, top, z]]);
  }
  const tri = (a, b, c) => pos.push(...a, ...b, ...c);
  for (let i = 0; i < S; i++) for (let k = 0; k < 4; k++) {
    const a = sec[i][k], b = sec[i][k + 1], c = sec[i + 1][k], d = sec[i + 1][k + 1];
    tri(a, c, b); tri(b, c, d);
  }
  // popa (espelho reto)
  const s0 = sec[0]; for (let k = 0; k < 4; k++) tri(s0[k], s0[k + 1], [0, s0[0][1], s0[0][2]]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
// Largura do casco num ponto t (0 = popa, 1 = proa) — para pôr escudos, remos e canhões no lugar certo
const halfW = (Bm, t) => (Bm / 2) * (t < 0.12 ? 0.78 + t * 1.6 : t > 0.62 ? Math.max(0.02, Math.cos(((t - 0.62) / 0.38) * Math.PI / 2) ** 0.8) : 0.98);

function star(r1, r2, n = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, r = i % 2 ? r2 : r1; const x = Math.sin(a) * r, y = Math.cos(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  return new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false });
}
// Emblema pintado na vela (plano XY, de frente para +z)
function emblem(B, kind, col, x, y, z, s) {
  const dark = 0x1a1a22;
  switch (kind) {
    case 'sol': B.cyl(0.42 * s, 0.42 * s, 0.04, 12, col, x, y, z, Math.PI / 2); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; B.box(0.1 * s, 0.32 * s, 0.04, col, x + Math.sin(a) * 0.62 * s, y + Math.cos(a) * 0.62 * s, z, 0, 0, -a); } break;
    case 'lua': B.geo(new THREE.TorusGeometry(0.45 * s, 0.13 * s, 4, 14, Math.PI * 1.25), col, x, y, z, 0, 0, 0.9); break;
    case 'ancora': B.box(0.1 * s, 1.0 * s, 0.04, col, x, y, z); B.box(0.6 * s, 0.1 * s, 0.04, col, x, y + 0.32 * s, z); B.geo(new THREE.TorusGeometry(0.36 * s, 0.06 * s, 4, 12, Math.PI), col, x, y - 0.3 * s, z, 0, 0, Math.PI); B.geo(new THREE.TorusGeometry(0.12 * s, 0.04 * s, 4, 10), col, x, y + 0.56 * s, z); break;
    case 'caveira': B.cyl(0.36 * s, 0.36 * s, 0.04, 10, col, x, y + 0.1 * s, z, Math.PI / 2); B.box(0.42 * s, 0.26 * s, 0.04, col, x, y - 0.22 * s, z); B.box(0.12 * s, 0.12 * s, 0.05, dark, x - 0.13 * s, y + 0.12 * s, z + 0.01); B.box(0.12 * s, 0.12 * s, 0.05, dark, x + 0.13 * s, y + 0.12 * s, z + 0.01); B.box(1.1 * s, 0.09 * s, 0.03, col, x, y - 0.5 * s, z, 0, 0, 0.5); B.box(1.1 * s, 0.09 * s, 0.03, col, x, y - 0.5 * s, z, 0, 0, -0.5); break;
    case 'estrela': B.geo(star(0.6 * s, 0.25 * s), col, x, y, z); break;
    case 'onda': for (let i = 0; i < 3; i++) B.geo(new THREE.TorusGeometry(0.22 * s, 0.06 * s, 4, 10, Math.PI), col, x - 0.45 * s + i * 0.45 * s, y + (i % 2 ? 0.08 : -0.08) * s, z); break;
    case 'dragao': B.box(0.5 * s, 0.24 * s, 0.04, col, x, y, z, 0, 0, 0.2); B.cone(0.16 * s, 0.4 * s, 3, col, x + 0.36 * s, y + 0.12 * s, z, 0, 0, -1.6); for (const k of [-1, 1]) B.cone(0.22 * s, 0.7 * s, 3, col, x - 0.05 * s, y + 0.32 * s, z, 0, 0, k * 0.5 + 0.2); B.box(0.6 * s, 0.08 * s, 0.04, col, x - 0.5 * s, y - 0.12 * s, z, 0, 0, -0.3); break;
    case 'coroa': B.box(0.8 * s, 0.32 * s, 0.04, col, x, y - 0.15 * s, z); for (const k of [-1, 0, 1]) B.cone(0.14 * s, 0.4 * s, 4, col, x + k * 0.3 * s, y + 0.2 * s, z); break;
    case 'rosa': for (let i = 0; i < 4; i++) B.cone(0.13 * s, 0.6 * s, 3, col, x + Math.sin(i * Math.PI / 2) * 0.32 * s, y + Math.cos(i * Math.PI / 2) * 0.32 * s, z, 0, 0, -i * Math.PI / 2); B.geo(new THREE.TorusGeometry(0.42 * s, 0.04 * s, 4, 16), col, x, y, z); break;
  }
}
// Carranca na proa (olhando para +z)
function figurehead(B, kind, col, x, y, z) {
  const gold = 0xd4a017, dark = 0x1a1a22;
  switch (kind) {
    case 'dragao': B.cyl(0.14, 0.22, 1.0, 6, col, x, y + 0.3, z, -0.6); B.box(0.34, 0.3, 0.6, col, x, y + 0.75, z + 0.42); B.box(0.28, 0.1, 0.5, col, x, y + 0.58, z + 0.5); for (const k of [-1, 1]) B.cone(0.06, 0.4, 4, gold, x + k * 0.1, y + 1.0, z + 0.2, -0.7); B.box(0.06, 0.06, 0.04, 0xff4a2a, x + 0.12, y + 0.82, z + 0.66); B.box(0.06, 0.06, 0.04, 0xff4a2a, x - 0.12, y + 0.82, z + 0.66); break;
    case 'sereia': B.cone(0.16, 0.7, 6, 0x2a9a9a, x, y + 0.1, z, -0.4); B.cyl(0.13, 0.16, 0.5, 6, 0xe8c0a0, x, y + 0.55, z + 0.18, -0.5); B.ico(0.15, 0xe8c0a0, x, y + 0.88, z + 0.34); B.ico(0.16, 0xe8c547, x, y + 0.92, z + 0.28, 1, 1.1, 1); break;
    case 'leao': B.dodeca(0.36, gold, x, y + 0.45, z + 0.2); B.box(0.28, 0.3, 0.3, 0xe0b060, x, y + 0.45, z + 0.42); B.box(0.12, 0.08, 0.06, dark, x, y + 0.38, z + 0.58); break;
    case 'aguia': B.ico(0.22, 0xf0ece0, x, y + 0.6, z + 0.3); B.cone(0.08, 0.3, 4, gold, x, y + 0.56, z + 0.56, Math.PI / 2); for (const k of [-1, 1]) B.box(0.7, 0.06, 0.3, 0x6a4a2a, x + k * 0.4, y + 0.42, z + 0.1, 0, 0, k * -0.5); break;
    case 'cisne': B.geo(new THREE.TorusGeometry(0.35, 0.07, 4, 10, Math.PI * 0.9), 0xffffff, x, y + 0.4, z + 0.2, 0, Math.PI / 2, 0); B.ico(0.13, 0xffffff, x, y + 0.75, z + 0.3); B.cone(0.05, 0.2, 4, 0xe07a3a, x, y + 0.72, z + 0.48, Math.PI / 2); break;
    case 'caveira': B.ico(0.3, 0xf0ece0, x, y + 0.5, z + 0.25); B.box(0.1, 0.1, 0.04, dark, x - 0.1, y + 0.55, z + 0.52); B.box(0.1, 0.1, 0.04, dark, x + 0.1, y + 0.55, z + 0.52); break;
  }
}

// Monta o barco. userData: deck (altura do convés), len, sails, flag
export function buildBoat(cfgStr) {
  const c = parseBoatCfg(cfgStr), H = HULLS[c.hull];
  const wood = BOAT_COLORS[c.wood][0], trim = BOAT_COLORS[c.trim][0], sail = SAIL_COLORS[c.sail][0], flagC = FLAG_COLORS[c.flag][0];
  const L = H.len, Bm = H.beam, D = 0.45 + Bm * 0.25;
  const root = new THREE.Group(); root.name = 'boat';
  const B = new Batcher();
  B.geo(hullGeo(L, Bm, D), wood);
  // faixa colorida e amurada
  for (const k of [-1, 1]) {
    for (let i = 0; i < 8; i++) { const t0 = 0.04 + i * 0.1, t = t0 + 0.05, w = halfW(Bm, t) * 1.01, w2 = halfW(Bm, t0 + 0.1) * 1.01; const z = -L / 2 + t * L; const ang = Math.atan2(w2 - halfW(Bm, t0) * 1.01, L * 0.1); B.box(0.08, 0.16, L * 0.105, trim, k * w, 0.38 + (t > 0.7 ? (t - 0.7) * D * 1.4 : 0), z, 0, -k * ang, 0); }
  }
  B.box(Bm * 0.86, 0.1, L * 0.64, DECK, 0, 0.42, -L * 0.06); // convés
  for (let i = 0; i < 6; i++) B.box(Bm * 0.86, 0.02, 0.05, 0x8a6440, 0, 0.48, -L * 0.36 + i * L * 0.11);
  // castelo de popa (caravela/galeão) e cabine
  if (H.id === 'caravela' || H.id === 'galeao') {
    B.box(Bm * 0.82, 1.0, L * 0.2, wood, 0, 0.95, -L * 0.36); B.box(Bm * 0.86, 0.08, L * 0.21, trim, 0, 1.48, -L * 0.36);
    for (const k of [-1, 1]) B.box(0.06, 0.3, L * 0.2, trim, k * Bm * 0.42, 1.65, -L * 0.36);
    B.box(0.5, 0.4, 0.06, 0xffe08a, 0, 1.0, -L * 0.465); // janela da popa (luz)
  }
  if (H.id === 'saveiro') B.box(Bm * 0.6, 0.6, L * 0.18, wood, 0, 0.75, -L * 0.3);
  // leme (roda) e lanterna
  const helmZ = -L * 0.3, helmY = H.id === 'caravela' || H.id === 'galeao' ? 1.52 : 0.47;
  if (H.id !== 'bote') { B.box(0.12, 0.8, 0.12, 0x5b3a22, 0, helmY + 0.4, helmZ + 0.6); B.geo(new THREE.TorusGeometry(0.34, 0.04, 4, 10), 0x6a4a2a, 0, helmY + 0.9, helmZ + 0.64); }
  B.box(0.2, 0.3, 0.2, 0x2a2a30, 0, helmY + 0.5, -L * 0.48); B.box(0.14, 0.2, 0.14, 0xffd36b, 0, helmY + 0.5, -L * 0.48);
  // remos, escudos, canhões
  if (H.oars) for (const k of [-1, 1]) for (let i = 0; i < (H.id === 'bote' ? 1 : 5); i++) { const t = H.id === 'bote' ? 0.45 : 0.25 + i * 0.1, z = -L / 2 + t * L; B.cyl(0.04, 0.04, 2.4, 4, 0x8a6440, k * (halfW(Bm, t) + 0.6), 0.2, z, 0, 0, k * 1.1); B.box(0.06, 0.4, 0.16, 0x8a6440, k * (halfW(Bm, t) + 1.55), -0.25, z, 0, 0, k * 1.1); }
  if (H.shields) for (const k of [-1, 1]) for (let i = 0; i < 6; i++) { const t = 0.2 + i * 0.09, z = -L / 2 + t * L; B.cyl(0.3, 0.3, 0.06, 8, i % 2 ? trim : flagC, k * (halfW(Bm, t) + 0.05), 0.55, z, 0, 0, Math.PI / 2); B.ico(0.07, 0xc8c8d0, k * (halfW(Bm, t) + 0.09), 0.55, z); }
  if (H.id === 'galeao') for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { const t = 0.3 + i * 0.1, z = -L / 2 + t * L; B.cyl(0.11, 0.13, 0.7, 6, 0x2a2a30, k * (halfW(Bm, t) + 0.15), 0.1, z, 0, 0, Math.PI / 2); B.box(0.04, 0.32, 0.32, 0x1a1a22, k * (halfW(Bm, t) + 0.02), 0.1, z); }
  // carranca
  const fig = FIGUREHEADS[c.figure][0];
  if (fig !== 'nada') figurehead(B, fig, trim, 0, 0.5 + 0.3 * D * 1.4, L / 2 - 0.3);
  // mastros
  const masts = H.masts, mastH = 2.6 + L * 0.42, sailZ = masts === 1 ? [L * 0.05] : masts === 2 ? [L * 0.18, -L * 0.1] : [L * 0.24, 0, -L * 0.22];
  const sailParts = [];
  sailZ.forEach((z, i) => {
    const h = mastH * (i === 0 && masts === 3 ? 0.86 : i === 0 || masts === 1 ? 1 : 0.92);
    B.cyl(0.08 + L * 0.006, 0.11 + L * 0.008, h, 6, 0x5b3a22, 0, 0.4 + h / 2, z);
    B.box(Bm * 0.9 + L * 0.12, 0.08, 0.08, 0x5b3a22, 0, 0.4 + h * 0.9, z); // verga
    if (masts > 1) B.box(0.5, 0.25, 0.5, 0x5b3a22, 0, 0.4 + h * 0.75, z); // cesto da gávea
    sailParts.push({ z, h, w: Bm * 0.85 + L * 0.11 });
  });
  // bandeira no topo do mastro principal
  const mainH = sailParts[0].h;
  const hull = B.build(vcMat); root.add(hull);
  // velas: malha própria (enfunam com o vento); emblema na vela principal
  const sailMat = new THREE.MeshLambertMaterial({ color: sail, flatShading: true, side: THREE.DoubleSide });
  const sails = [];
  sailParts.forEach((s, i) => {
    const sh = s.h * 0.62, g = new THREE.PlaneGeometry(s.w, sh, 4, 3);
    const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k) / (s.w / 2), y = p.getY(k) / (sh / 2); p.setZ(k, (1 - x * x) * (1 - y * y * 0.4) * 0.45); }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, sailMat); m.position.set(0, 0.4 + s.h * 0.9 - sh / 2 - 0.05, s.z + 0.12); m.castShadow = true;
    root.add(m); sails.push(m);
    if (i === 0 && EMBLEMS[c.emblem][0] !== 'nada') {
      const E = new Batcher(); const col = c.sail === 0 || c.sail === 1 || c.sail === 5 ? (trim === sail ? 0x2a2a30 : trim) : 0xf4ecd8;
      emblem(E, EMBLEMS[c.emblem][0], col, 0, 0, 0.47, Math.min(1.6, sh * 0.3));
      const em = E.build(vcMat, { cast: false }); if (em) { em.position.z = 0; m.add(em); }
    }
  });
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.6, 3, 1), new THREE.MeshLambertMaterial({ color: flagC, side: THREE.DoubleSide, flatShading: true }));
  flag.geometry.translate(-0.55, 0, 0); flag.position.set(0, 0.4 + mainH + 0.2, sailParts[0].z); flag.rotation.y = Math.PI / 2; root.add(flag);
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  root.userData = { deck: 0.47, helmY, helmZ, len: L, sails, flag, hull: H, cfg: cfgStr, t: Math.random() * 10 };
  return root;
}
// Animação: velas enfunam com a velocidade, bandeira tremula, casco balança
export function animateBoat(b, speed, dt) {
  const u = b.userData; u.t += dt;
  const wind = Math.min(1, speed / 18);
  for (const s of u.sails) s.scale.z = 0.4 + wind * 0.9 + Math.sin(u.t * 3) * 0.05;
  if (u.flag) { u.flag.rotation.y = Math.PI / 2 + Math.sin(u.t * 6) * 0.25 + 0.5 * wind; u.flag.scale.x = 0.9 + Math.sin(u.t * 9) * 0.1; }
}
export function disposeBoat(b) { b.traverse((o) => { o.geometry?.dispose?.(); if (o.material && o.material !== vcMat) o.material.dispose?.(); }); }

// ------------------------------------------------------------------ prévia 2D (estaleiro)
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
const EMB_TXT = { nada: '', sol: '☀', lua: '☾', ancora: '⚓', caveira: '☠', estrela: '★', onda: '≋', dragao: '🐉', coroa: '♛', rosa: '✦' };
const FIG_TXT = { nada: '', dragao: '🐉', sereia: '🧜', leao: '🦁', aguia: '🦅', cisne: '🦢', caveira: '💀' };
export function boatSVG(cfgStr, w = 260) {
  const c = parseBoatCfg(cfgStr), H = HULLS[c.hull];
  const wood = hex(BOAT_COLORS[c.wood][0]), trim = hex(BOAT_COLORS[c.trim][0]), sail = hex(SAIL_COLORS[c.sail][0]), flag = hex(FLAG_COLORS[c.flag][0]);
  const L = 60 + H.len * 12, x0 = 130 - L / 2, x1 = 130 + L / 2, deck = 120, hullB = 150;
  const masts = H.masts, mh = 50 + H.len * 6;
  const mx = masts === 1 ? [130] : masts === 2 ? [150, 110] : [160, 128, 96];
  let s = `<svg viewBox="0 0 260 180" width="${w}" xmlns="http://www.w3.org/2000/svg" class="boatsvg">`;
  s += `<rect x="0" y="0" width="260" height="180" fill="#bfe6ff"/><path d="M0 150 Q65 142 130 150 T260 150 V180 H0Z" fill="#2f8fd0"/>`;
  mx.forEach((x, i) => {
    const h = mh * (i === 0 ? 1 : 0.9);
    s += `<rect x="${x - 2}" y="${deck - h}" width="4" height="${h}" fill="#5b3a22"/>`;
    s += `<path d="M${x - 22} ${deck - h + 6} Q${x + 6} ${deck - h * 0.55} ${x - 22} ${deck - h * 0.32} Z" fill="${sail}" stroke="#0003"/>`;
    s += `<path d="M${x + 2} ${deck - h + 6} L${x + 2} ${deck - h * 0.3} Q${x + 34} ${deck - h * 0.62} ${x + 26} ${deck - h + 6} Z" fill="${sail}" stroke="#0003"/>`;
    if (i === 0 && EMB_TXT[EMBLEMS[c.emblem][0]]) s += `<text x="${x + 14}" y="${deck - h * 0.58}" font-size="${12 + H.len}" text-anchor="middle" fill="${trim}">${EMB_TXT[EMBLEMS[c.emblem][0]]}</text>`;
    if (i === 0) s += `<path d="M${x} ${deck - h} l-18 5 l18 5 Z" fill="${flag}"/>`;
  });
  s += `<path d="M${x0} ${deck - 4} L${x1 + 10} ${deck - 12} Q${x1 - 8} ${hullB} ${x1 - 30} ${hullB} L${x0 + 12} ${hullB} Q${x0} ${hullB - 10} ${x0} ${deck - 4} Z" fill="${wood}" stroke="#0004"/>`;
  s += `<path d="M${x0} ${deck + 2} L${x1 + 4} ${deck - 5}" stroke="${trim}" stroke-width="5"/>`;
  if (H.id === 'caravela' || H.id === 'galeao') s += `<rect x="${x0}" y="${deck - 22}" width="${L * 0.2}" height="20" fill="${wood}" stroke="${trim}" stroke-width="2"/>`;
  if (H.shields) for (let i = 0; i < 6; i++) s += `<circle cx="${x0 + 20 + i * (L - 40) / 5}" cy="${deck + 8}" r="6" fill="${i % 2 ? trim : flag}" stroke="#0005"/>`;
  if (H.id === 'galeao') for (let i = 0; i < 4; i++) s += `<rect x="${x0 + 40 + i * 22}" y="${deck + 14}" width="8" height="6" fill="#1a1a22"/>`;
  if (FIG_TXT[FIGUREHEADS[c.figure][0]]) s += `<text x="${x1 + 8}" y="${deck - 8}" font-size="18" text-anchor="middle">${FIG_TXT[FIGUREHEADS[c.figure][0]]}</text>`;
  return s + '</svg>';
}
