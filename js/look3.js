// look3.js — visual 3.0 do personagem: cosméticos (chapéus, máscaras, capas, acessórios, rostos,
// penteados extras), aura de especialização, efeitos de partículas cosméticos e montarias.
// Tudo aqui é apenas visual (nenhum cosmético dá vantagem em combate).
import * as THREE from './lib/three.module.min.js';
import { mat, glowMat, addMesh } from './models.js';
import { raceSkin } from './content/races.js';
import { buildMount2, animateMount2 } from './mounts3d.js';
import { COSMETICS, CAPE_COLORS, COSMETIC_FX, MOUNTS, SPECS } from './data.js';

const hx = (s) => parseInt(String(s).slice(1), 16);
export const SKIN_COLORS = [0xf6d3b3, 0xf1c27d, 0xd9a066, 0xa86b3d, 0x6b4226, 0xffe0c8, 0x8d5a3b, 0x4a2e1c];
export const HAIR_COLORS = COSMETICS.hairColor.map(([c]) => hx(c));
export const OUTFIT_COLORS = COSMETICS.outfit.map(([c]) => hx(c));
export const HAIR_STYLES = COSMETICS.hairStyle.map(([n]) => n);
// penteado 3.0 → penteado base do modelo (0 curto, 1 longo, 2 espetado, 3 rabo)
// 4.13: penteados novos (10–21) também no boneco antigo
const BASE_STYLE = [0, 1, 3, 1, 0, 0, 0, 1, 2, 1, 0, 1, 1, 0, 0, 1, 0, 0, 2, 0, 0, 3, 0];

// Saves 2.0 usavam paletas menores: converte os índices antigos para os de 3.0 (feito uma única vez na migração)
export { remapOldAppearance } from './eco.js';
export function humanoidOpts(app) {
  const outfit = OUTFIT_COLORS[app.outfit ?? 0] ?? OUTFIT_COLORS[0];
  return { skin: raceSkin(app.race, app.skin ?? 1), hair: HAIR_COLORS[app.hairColor ?? 1] ?? HAIR_COLORS[1], hairStyle: BASE_STYLE[app.hairStyle ?? 0] ?? 0,
    outfit, cape: new THREE.Color(outfit).multiplyScalar(0.65).getHex(), pants: 0x4a3b2c };
}

// Aplica cosméticos ao esqueleto (P = model.userData.parts). Recria só o grupo de cosméticos.
export function applyCosmetics(P, app = {}, extra = {}) {
  if (!P?.head) return;
  P.cos3?.parent?.remove(P.cos3);
  const G = new THREE.Group(); P.head.add(G); P.cos3 = G;
  const hairC = HAIR_COLORS[app.hairColor ?? 1] ?? 0x5a3825, hm = mat(hairC);
  // penteados extras
  if (!P.noHair) switch (app.hairStyle) {
    case 3: for (let i = 0; i < 5; i++) addMesh(G, new THREE.SphereGeometry(0.07, 5, 4), hm, -0.14 + i * 0.07, 0.16, -0.12); break; // ondulado
    case 4: if (P.hairGroup) P.hairGroup.visible = false; addMesh(G, new THREE.SphereGeometry(0.205, 7, 5, 0, Math.PI * 2, 0, 1.3), hm, 0, 0.02, -0.01); break; // raspado
    case 5: for (let i = 0; i < 5; i++) addMesh(G, new THREE.ConeGeometry(0.045, 0.16, 4), hm, 0, 0.24 - i * 0.015, 0.1 - i * 0.07, -0.5 + i * 0.3); break; // moicano
    case 6: addMesh(G, new THREE.SphereGeometry(0.1, 6, 5), hm, 0, 0.2, -0.17); break; // coque
    case 7: for (const s of [-1, 1]) for (let i = 0; i < 4; i++) addMesh(G, new THREE.SphereGeometry(0.045, 5, 4), hm, s * 0.15, -0.05 - i * 0.07, -0.1); break; // tranças
    case 9: addMesh(G, new THREE.TorusGeometry(0.17, 0.02, 4, 12), glowMat(0xffd36b, 0.6), 0, 0.18, 0, Math.PI / 2); break; // real
    // 4.13
    case 10: if (P.hairGroup) P.hairGroup.visible = false; break; // careca
    case 13: for (const s of [-1, 1]) for (let i = 0; i < 3; i++) addMesh(G, new THREE.SphereGeometry(0.06 - i * 0.01, 5, 4), hm, s * (0.2 + i * 0.02), 0.2 - i * 0.08, -0.06); break; // maria-chiquinha
    case 22: for (const s of [-1, 1]) for (let i = 0; i < 6; i++) addMesh(G, new THREE.SphereGeometry(0.085 - i * 0.01, 6, 5), hm, s * (0.22 + i * 0.035), 0.2 - i * 0.13, -0.1); break; // rabos gigantes
    case 14: if (P.hairGroup) P.hairGroup.visible = false; addMesh(G, new THREE.IcosahedronGeometry(0.3, 1), hm, 0, 0.24, -0.04); break; // black power
    case 15: for (let i = 0; i < 9; i++) { const a = -1.9 + i * 0.475; addMesh(G, new THREE.CylinderGeometry(0.022, 0.018, 0.3, 4), hm, Math.sin(a) * 0.19, -0.02, Math.cos(a) * 0.19 - 0.02); } break; // dreads
    case 16: addMesh(G, new THREE.SphereGeometry(0.075, 6, 5), hm, 0, 0.42, -0.06); break; // samurai
    case 17: addMesh(G, new THREE.ConeGeometry(0.12, 0.2, 5), hm, 0, 0.36, 0.1, 0.9, 0, 0); break; // topete
    case 19: for (let i = 0; i < 18; i++) { const a = i * 2.4, y = 0.36 - (i / 18) * 0.3; addMesh(G, new THREE.IcosahedronGeometry(0.06, 0), hm, Math.sin(a) * 0.19, y, Math.cos(a) * 0.19 - 0.02); } break; // cacheado
    case 21: for (let i = 0; i < 5; i++) addMesh(G, new THREE.SphereGeometry(0.05 - i * 0.005, 5, 4), hm, 0, -0.02 - i * 0.09, -0.24 - i * 0.02); break; // trança única
  }
  // rosto
  if (app.face === 1) addMesh(G, new THREE.BoxGeometry(0.16, 0.02, 0.02), mat(0x2b1d14), 0, 0.08, 0.19);
  if (app.face === 2) addMesh(G, new THREE.TorusGeometry(0.04, 0.012, 3, 8, Math.PI), mat(0x6b2a2a), 0, -0.04, 0.19, 0, 0, Math.PI);
  if (app.face === 3) addMesh(G, new THREE.BoxGeometry(0.015, 0.12, 0.01), mat(0xb86a5a), 0.07, 0.02, 0.2, 0, 0, 0.3);
  if (app.face === 4) for (const s of [-1, 1]) addMesh(G, new THREE.BoxGeometry(0.06, 0.02, 0.01), mat(0xc0392b), s * 0.08, 0, 0.2);
  // chapéu (escondido se houver elmo visível)
  const helmet = P.helmet && P.helmet.children.length > 0;
  if (!helmet) switch (app.hat) {
    case 1: addMesh(G, new THREE.CylinderGeometry(0.34, 0.34, 0.03, 10), mat(0x8a6a3a), 0, 0.2, 0); addMesh(G, new THREE.CylinderGeometry(0.17, 0.2, 0.16, 8), mat(0x8a6a3a), 0, 0.28, 0); break;
    case 2: addMesh(G, new THREE.CylinderGeometry(0.36, 0.36, 0.03, 10), mat(0x3a2a6a), 0, 0.2, 0); addMesh(G, new THREE.ConeGeometry(0.2, 0.5, 8), mat(0x3a2a6a), 0, 0.45, -0.03, -0.2); break;
    case 3: for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; addMesh(G, new THREE.IcosahedronGeometry(0.05, 0), mat([0xff9ac8, 0xfff07a, 0x9be7ff][i % 3]), Math.sin(a) * 0.19, 0.17, Math.cos(a) * 0.19); } break;
    case 4: addMesh(G, new THREE.CylinderGeometry(0.3, 0.3, 0.03, 10), mat(0x8a3a2a), 0, 0.2, 0); addMesh(G, new THREE.SphereGeometry(0.08, 6, 5), glowMat(0xffc46b, 1), 0, 0.33, 0); break;
    case 5: addMesh(G, new THREE.TorusGeometry(0.19, 0.02, 4, 12), glowMat(0x9fe8ff, 0.8), 0, 0.16, 0, Math.PI / 2 - 0.2); addMesh(G, new THREE.OctahedronGeometry(0.05, 0), glowMat(0xbfefff, 1), 0, 0.22, 0.17); break;
    case 6: for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; addMesh(G, new THREE.ConeGeometry(0.04, 0.16, 4), glowMat(0xff6a2a, 0.7), Math.sin(a) * 0.17, 0.26, Math.cos(a) * 0.17); } addMesh(G, new THREE.TorusGeometry(0.18, 0.03, 4, 12), mat(0x3a2020), 0, 0.18, 0, Math.PI / 2); break;
  }
  // máscara / acessório
  if (app.mask === 1) addMesh(G, new THREE.BoxGeometry(0.4, 0.09, 0.04), mat(0x9c2f2f), 0, -0.05, 0.18);
  if (app.mask === 2) { addMesh(G, new THREE.ConeGeometry(0.15, 0.2, 4), mat(0xe86a2a), 0, 0, 0.22, Math.PI / 2, 0, Math.PI / 4); for (const s of [-1, 1]) addMesh(G, new THREE.ConeGeometry(0.05, 0.12, 3), mat(0xe86a2a), s * 0.12, 0.2, 0.08); }
  if (app.mask === 3) addMesh(G, new THREE.BoxGeometry(0.34, 0.22, 0.04), glowMat(0xdfe8ff, 0.4), 0, 0.03, 0.2);
  if (app.accessory === 1) for (const s of [-1, 1]) addMesh(G, new THREE.SphereGeometry(0.025, 4, 3), glowMat(0xffd36b, 0.6), s * 0.21, -0.06, 0);
  if (app.accessory === 2) addMesh(G, new THREE.TorusGeometry(0.2, 0.025, 3, 12), mat(0xc0392b), 0, 0.1, 0, Math.PI / 2);
  if (app.accessory === 3) for (const s of [-1, 1]) addMesh(G, new THREE.TorusGeometry(0.05, 0.012, 3, 8), mat(0x6a5a3a), s * 0.07, 0.06, 0.2);
  // capa colorida
  if (P.cape) {
    const c = CAPE_COLORS[app.cape || 0];
    P.cape.traverse((o) => { if (o.isMesh) { if (!o.userData.baseMat) o.userData.baseMat = o.material; o.material = c != null ? mat(c) : o.userData.baseMat; } });
    if (app.cape === 5) P.cape.traverse((o) => { if (o.isMesh) o.material = glowMat(0x2a3a8a, 0.35); });
  }
  // aura de especialização (anel discreto aos pés)
  P.aura3?.parent?.remove(P.aura3); P.aura3 = null;
  if (extra.spec && SPECS[extra.spec] && P.hips?.parent) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.62, 24), new THREE.MeshBasicMaterial({ color: SPECS[extra.spec].aura, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; P.hips.parent.add(ring); P.aura3 = ring;
  }
  return COSMETIC_FX[app.fx || 0] || null;
}

// ---------------------------------------------------------------- montarias
export function buildMount(id) { return buildMount2(id); }
export function buildMountOld(id) {
  const M = MOUNTS[id]; if (!M) return null;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const c = M.color, m = M.ghost ? new THREE.MeshLambertMaterial({ color: c, transparent: true, opacity: 0.75, emissive: c, emissiveIntensity: 0.35, flatShading: true }) : mat(c);
  const mn = M.glow ? glowMat(M.mane, 0.7) : mat(M.mane);
  const legs = [];
  const quad = (len, h, w, legH, neck) => {
    addMesh(body, new THREE.BoxGeometry(w, h, len), m, 0, legH + h / 2, 0);
    const head = new THREE.Group(); head.position.set(0, legH + h * 0.8, len / 2); body.add(head);
    if (neck) addMesh(head, new THREE.BoxGeometry(w * 0.5, neck, w * 0.5), m, 0, neck / 2, 0.05, 0.5);
    addMesh(head, new THREE.BoxGeometry(w * 0.55, w * 0.5, w * 0.95), m, 0, (neck || 0) * 0.9, 0.3);
    for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const g = new THREE.Group(); g.position.set(x * w * 0.35, legH, z * len * 0.38); body.add(g);
      addMesh(g, new THREE.BoxGeometry(w * 0.22, legH, w * 0.22), m, 0, -legH / 2, 0); legs.push(g);
    }
    return head;
  };
  let seat = 1.2;
  switch (M.model) {
    case 'horse': { const h = quad(1.7, 0.6, 0.6, 0.85, 0.5); addMesh(h, new THREE.BoxGeometry(0.08, 0.5, 0.35), mn, 0, 0.5, -0.05); addMesh(body, new THREE.BoxGeometry(0.1, 0.1, 0.6), mn, 0, 1.25, -0.95, 0.6); seat = 1.55; break; }
    case 'wolf': { const h = quad(1.4, 0.5, 0.5, 0.6, 0.2); for (const s of [-1, 1]) addMesh(h, new THREE.ConeGeometry(0.07, 0.18, 3), m, s * 0.12, 0.42, 0.25); addMesh(body, new THREE.ConeGeometry(0.1, 0.6, 4), mn, 0, 0.95, -0.85, -1.2); seat = 1.2; break; }
    case 'boar': { const h = quad(1.3, 0.6, 0.65, 0.45, 0); for (const s of [-1, 1]) addMesh(h, new THREE.ConeGeometry(0.035, 0.2, 3), mat(0xf0e8d0), s * 0.12, -0.05, 0.6, -1.2); addMesh(body, new THREE.BoxGeometry(0.1, 0.15, 1.0), mn, 0, 1.12, 0); seat = 1.15; break; }
    case 'fox': { const h = quad(1.3, 0.45, 0.45, 0.6, 0.15); for (const s of [-1, 1]) addMesh(h, new THREE.ConeGeometry(0.08, 0.22, 3), m, s * 0.11, 0.38, 0.2); addMesh(body, new THREE.ConeGeometry(0.16, 0.8, 5), mn, 0, 0.95, -0.9, -1.1); seat = 1.15; break; }
    case 'lizard': { const h = quad(1.8, 0.4, 0.6, 0.4, 0); addMesh(body, new THREE.ConeGeometry(0.18, 1.2, 5), m, 0, 0.6, -1.4, -1.45); for (let i = 0; i < 5; i++) addMesh(body, new THREE.ConeGeometry(0.06, 0.18, 3), mn, 0, 0.88, 0.6 - i * 0.3); seat = 1.05; addMesh(h, new THREE.BoxGeometry(0.4, 0.1, 0.3), mn, 0, -0.1, 0.45); break; }
    case 'stag': { const h = quad(1.5, 0.55, 0.5, 0.95, 0.45); for (const s of [-1, 1]) { addMesh(h, new THREE.CylinderGeometry(0.02, 0.03, 0.5, 4), mn, s * 0.12, 0.8, 0.2, 0, 0, s * -0.4); addMesh(h, new THREE.CylinderGeometry(0.015, 0.02, 0.25, 4), mn, s * 0.25, 0.95, 0.25, 0.4, 0, s * -0.9); } seat = 1.55; break; }
    case 'beetle': { addMesh(body, new THREE.SphereGeometry(0.75, 8, 6), m, 0, 0.75, 0, 0, 0, 0); body.children[0].scale.set(1, 0.6, 1.3); addMesh(body, new THREE.SphereGeometry(0.3, 6, 5), mn, 0, 0.7, 0.95); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const g = new THREE.Group(); g.position.set(s * 0.6, 0.5, -0.4 + i * 0.4); body.add(g); addMesh(g, new THREE.BoxGeometry(0.45, 0.07, 0.07), mn, s * 0.2, -0.15, 0, 0, 0, s * 0.6); legs.push(g); } seat = 1.3; break; }
  }
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  root.userData = { legs, body, seat, glow: M.glow };
  return root;
}
export function animateMount(mt, speed, time, dt) { return animateMount2(mt, speed, time, dt); }
export function animateMountOld(mt, speed, time, dt) {
  if (!mt) return;
  const { legs, body } = mt.userData, k = Math.min(1, speed / 6);
  legs.forEach((g, i) => { g.rotation.x = Math.sin(time * (6 + speed) + (i % 2 ? 0 : Math.PI) + (i > 1 ? Math.PI / 2 : 0)) * 0.7 * k; });
  body.position.y = Math.abs(Math.sin(time * (6 + speed))) * 0.06 * k;
}
