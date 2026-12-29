// Cenário das cenas de MVP: peças grandes e simples que se repetem (cidade, portal, árvores, pedras, plateia) e atalhos. O que é de um personagem só fica na cena dele.
import { THREE, rand, V, UP, basic, lam, part, flat, sculpt, clay, bits, BOX, CYL, CONE, BALL, ROCK, QUAD, curve } from '../effects/kit.js';
export * from '../effects/kit.js';
export * from './poses.js';
export { STARS, CLOUDS, DISK, RAYS, BRUSH, NEBULA, DOTS, RAW, toward } from './sky.js';

const G = (x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };
/** Malha a partir de uma lista de peças (ver sculpt), já com sombra. */
export const built = (S, list, x = 0, y = 0, z = 0, s = 1, glow = 0) => { const o = new THREE.Mesh(sculpt(list), clay(glow)); o.material.transparent = false; o.position.set(x, y, z); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.castShadow = o.receiveShadow = true; S.add(o); return o; };
/** Peça lisa que brilha sozinha. */
export const glow = (S, geo, c, x, y, z, s = 1, o = 1) => { const m = new THREE.Mesh(geo, basic(c, o)); m.material.depthTest = true; m.position.set(x, y, z); Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s); S.add(m); return m; };
/** Portal de santuário. */
export const torii = (S, x, z, s = 1, c = 0xc8342c, yaw = 0) => { const o = built(S, [...[-1, 1].flatMap(q => [[CYL, c, 1.5 * q, 1.75, 0, [0.15, 3.5, 0.15], [0, 0, 0.035 * q]], [CYL, 0x2a2028, 1.55 * q, 0.15, 0, [0.21, 0.32, 0.21]]]), [BOX, c, 0, 2.75, 0, [3.7, 0.2, 0.18]], [BOX, c, 0, 3.45, 0, [4.3, 0.2, 0.26]], [BOX, 0x2a2028, 0, 3.62, 0, [4.7, 0.16, 0.4]], [BOX, 0x2a2028, -2.28, 3.72, 0, [0.4, 0.14, 0.38], [0, 0, -0.3]], [BOX, 0x2a2028, 2.28, 3.72, 0, [0.4, 0.14, 0.38], [0, 0, 0.3]], [BOX, c, 0, 3.1, 0, [0.22, 0.56, 0.16]]], x, 0, z, s); o.rotation.y = yaw; return o; };
/** Prédios em volta: [quantos, raio de perto, raio de longe, cor, cor das janelas]. arc: abre um vão (radianos) na frente. */
export const skyline = (S, n, r0, r1, c, lit, { from = 0, to = 6.283, h = [6, 22], y = 0 } = {}) => {
  const m = new THREE.InstancedMesh(BOX, new THREE.MeshLambertMaterial({ color: c }), n), w = new THREE.InstancedMesh(QUAD, new THREE.MeshBasicMaterial({ color: lit, fog: true }), n * 9), o = new THREE.Object3D(); let k = 0;
  for (let i = 0; i < n; i++) { const a = from + (i + 0.5) / n * (to - from) + rand(0.06), r = rand(r0, r1), H = rand(...h), W = rand(2, 4.6), d = rand(2, 4); o.position.set(Math.sin(a) * r, y + H / 2, Math.cos(a) * r); o.rotation.set(0, a, 0); o.scale.set(W, H, d); o.updateMatrix(); m.setMatrixAt(i, o.matrix); const f = V(-Math.sin(a), 0, -Math.cos(a)), u = V(Math.cos(a), 0, -Math.sin(a)); for (let j = 0; j < 9; j++) { const b = V(o.position.x, y + rand(0.12, 0.95) * H, o.position.z).addScaledVector(f, d / 2 + 0.03).addScaledVector(u, rand(-0.4, 0.4) * W), q = o.clone(); q.position.copy(b); q.rotation.set(0, a + Math.PI, 0); q.scale.set(rand(0.2, 0.7), rand(0.18, 0.4), 1); q.updateMatrix(); w.setMatrixAt(k++, q.matrix); } }
  m.frustumCulled = w.frustumCulled = false; S.add(m, w); return m;
};
/** Muitas cópias de uma forma espalhadas: at(i) devolve [x, y, z, escala ou [sx, sy, sz], giroY, giroX, giroZ, cor]. */
export const many = (S, geo, n, at, { color = 0xffffff, glow = false, emissive = 0, side = THREE.DoubleSide } = {}) => {
  const m = new THREE.InstancedMesh(geo, glow ? new THREE.MeshBasicMaterial({ color, side }) : new THREE.MeshLambertMaterial({ color, flatShading: true, emissive, side }), n), o = new THREE.Object3D(), c = new THREE.Color(); m.frustumCulled = false; m.castShadow = !glow; m.receiveShadow = !glow;
  const set = m.userData.set = (i, x, y, z, s = 1, ry = 0, rx = 0, rz = 0, q) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (q !== undefined) m.setColorAt(i, c.set(q)); }; m.userData.flush = () => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
  for (let i = 0; i < n; i++) set(i, ...at(i)); m.userData.flush(); S.add(m); return m;
};
export const ring = (i, n, r, a0 = 0) => { const a = a0 + i / n * 6.283; return [Math.sin(a) * r, Math.cos(a) * r, a]; };
/** Árvore: tronco torto e copa em bolas. */
export const tree = (S, x, z, s, leaf, bark = 0x4a3428, bare = false) => { const o = built(S, [[CYL, bark, 0, 1, 0, [0.2, 2, 0.2], [0, 0, 0.06]], [CYL, bark, 0.35, 2.2, 0, [0.12, 1.3, 0.12], [0, 0, -0.55]], [CYL, bark, -0.35, 2.3, 0.1, [0.11, 1.2, 0.11], [0.2, 0, 0.6]], ...bare ? [[CYL, bark, 0.9, 2.9, 0, [0.05, 0.9, 0.05], [0, 0, -0.9]], [CYL, bark, -0.9, 3, 0.2, [0.05, 0.9, 0.05], [0, 0, 0.9]], [CYL, bark, 0, 2.9, -0.2, [0.06, 1.2, 0.06]]] : [[-0.9, 2.9, 0.1, 0.8], [0.8, 2.85, -0.1, 0.85], [0, 3.3, 0, 1], [-0.3, 2.7, 0.6, 0.6], [0.35, 2.75, -0.7, 0.65]].map(([a, b, c, r], i) => [BALL, new THREE.Color(leaf).offsetHSL(0, 0, i % 2 * 0.04 - 0.02).getHex(), a, b, c, [r, r * 0.75, r]])], x, 0, z, s); o.rotation.y = rand(3); return o; };
/** Pedras em círculo. */
export const rocks = (S, n, r0, r1, c, s = 1) => many(S, ROCK, n, i => { const [x, z] = ring(i + rand(0.3), n, rand(r0, r1)); return [x, 0, z, [rand(0.3, 0.9) * s, rand(0.25, 1) * s, rand(0.3, 0.9) * s], rand(3)]; }, { color: c });
/** Plateia de silhuetas, em fileiras, com bastões de luz se vier cor. */
export const crowd = (S, n, z0, c = 0x120d1e, sticks = null, wide = 12) => {
  const at = i => [((i % 14) / 13 - 0.5) * wide * 2 + (i / 14 & 1) * 0.6, 0.3, z0 + (i / 14 | 0) * 1.1], b = many(S, BALL, n, i => { const [x, y, z] = at(i); return [x, y + 0.55, z, [0.24, 0.28, 0.24]]; }, { color: c }), d = many(S, BALL, n, i => { const [x, y, z] = at(i); return [x, y - 0.1, z, [0.42, 0.55, 0.3]]; }, { color: c });
  if (sticks) { const k = many(S, CYL, n, i => [0, -9, 0, 0.01], { glow: true }); S.tick(t => { for (let i = 0; i < n; i++) { const [x, y, z] = at(i), w = Math.sin(t * 7 + x * 0.4) * 0.45; k.userData.set(i, x + 0.35 - w * 0.4, y + 1.05, z, [0.035, 0.5, 0.035], 0, 0, w, sticks[i % sticks.length]); b.userData.set(i, x, y + 0.55 + Math.abs(Math.sin(t * 7 + i)) * 0.08, z, [0.24, 0.28, 0.24]); } k.userData.flush(); b.userData.flush(); }); } return [b, d];
};
/** Facho de luz de cima. */
export const spotlight = (S, x, z, c, { w = 1.6, h = 9, o = 0.22, tip = 0 } = {}) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, w, h, 26, 1, true).translate(0, -h / 2, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(c) }, o: { value: o } }, vertexShader: 'varying float y;varying vec3 n,v;void main(){y=uv.y;vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-q.xyz;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying float y;varying vec3 n,v;uniform vec3 c;uniform float o;void main(){float f=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c*o*f*f*(.25+y*.9),1.);}' })); m.position.set(x, h, z); m.rotation.z = tip; m.renderOrder = 8; S.add(m); return m; };
/** Curva cheia de um lugar a outro, para fitas e cabos. */
export const hose = (pts, w, c, n = 60) => { const q = new THREE.CatmullRomCurve3(pts.map(p => V(...p))); return new THREE.Mesh(new THREE.TubeGeometry(q, n, w, 7), lam(c)); };
export const clampK = (t, a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
export { G as group };
/** Caem do alto sem parar: pétalas, neve, papéis (ver cosmetics/flakes.js). */
export const drift = (S, kind, colors, { rate = 14, r = 6, h = 5, size = 0.16, vy = -0.7, wind = [0.4, 0], life = 3.5, sway = 0.8, from = 0, to = 99, grav = 0.12 } = {}) => { let n = 0; return S.tick((t, dt) => { if (t < from || t > to) return; for (n += dt * rate; n > 1; n--) { const a = rand(0, 6.283), q = Math.sqrt(Math.random()) * r, p = S.p; S.fx.flakes(kind).add(p.x + Math.cos(a) * q, p.y + rand(0.3, 1) * h, p.z + Math.sin(a) * q, wind[0], vy, wind[1], colors[Math.random() * colors.length | 0], size * rand(0.7, 1.3), life, { grav, drag: 0.4, sway, spin: 3 }); } }); };
/** De uma vez, a partir de um ponto. */
export const spray = (S, kind, p, n, colors, { v = 4, up = 2, size = 0.18, life = 1.2, grav = 3, spin = 7, sway = 0 } = {}) => { for (let i = 0; i < n; i++) { const a = rand(0, 6.283), z = rand(), q = Math.sqrt(1 - z * z), k = v * rand(0.4, 1); S.fx.flakes(kind).add(p.x, p.y, p.z, Math.cos(a) * q * k, z * k + up, Math.sin(a) * q * k, colors[i % colors.length], size * rand(0.7, 1.3), life * rand(0.7, 1.2), { grav, spin, sway }); } };
/** Letreiro: texto desenhado em um plano. */
export const label = (S, text, x, y, z, h, { color = '#ffffff', edge = '#120d22', bg = null, font = 'italic 700', o = 1, front = false } = {}) => {
  const c = document.createElement('canvas'), g = c.getContext('2d'), F = `${font} 150px "Barlow C","Arial Narrow",sans-serif`; g.font = F; c.width = Math.ceil(g.measureText(text).width) + 60; c.height = 190; g.font = F; g.lineJoin = 'round'; if (bg) { g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); } if (edge) { g.lineWidth = 22; g.strokeStyle = edge; g.strokeText(text, 28, 146); } g.fillStyle = color; g.fillText(text, 28, 146);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(QUAD, new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false, depthTest: !front })); m.position.set(x, y, z); m.scale.set(h * c.width / c.height, h, 1); m.renderOrder = 6; m.userData.w = h * c.width / c.height; S.add(m); return m;
};
/** Lâmina de corte que atravessa a imagem. */
export const streak = (S, p, tilt, L, c = '#ffffff', w = 0.05, life = 0.3) => { const m = basic(c, 1); let e = null; e = S.fx.put(BOX, m, p, life, k => { e?.o.scale.set(L * Math.min(1, k * 9 + 0.1), w * (1 - k), 0.01); m.opacity = 1 - k * k; }); e.o.quaternion.copy(S.camera.quaternion); e.o.rotateZ(tilt); e.o.scale.set(0.01, w, 0.01); e.o.renderOrder = 20; return e; };
