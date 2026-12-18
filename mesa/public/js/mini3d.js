// Monta a miniatura 3D (boneco estilo "cabeção") a partir da receita da IA (minispec.js).
// Medidas em unidades da miniatura: a base tem 1 de largura e o boneco fica com ~1,1 de altura.
// A frente do boneco é +z. Devolve { group, dispose }.
import * as THREE from './vendor/three.module.min.js';

// A foto da ficha, carregada uma vez só por endereço
const photos = new Map();
function loadPhoto(src) {
  if (!photos.has(src)) {
    if (photos.size > 60) photos.delete(photos.keys().next().value);
    photos.set(src, new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; }));
  }
  return photos.get(src);
}

// Recorta um pedaço da foto (box de 0 a 1) e pinta numa textura com a cor de base em volta,
// esfumando as bordas para emendar na pele/roupa do boneco. aspect = largura/altura da peça 3D.
function photoTexture(img, box, base, aspect, kind) {
  const H = 256, W = Math.round(H * aspect);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  const iw = img.naturalWidth, ih = img.naturalHeight;
  const sx = box[0] * iw, sy = box[1] * ih, sw = Math.max(1, (box[2] - box[0]) * iw), sh = Math.max(1, (box[3] - box[1]) * ih);
  const t = document.createElement('canvas'); t.width = W; t.height = H;
  const tg = t.getContext('2d');
  if (kind === 'rosto') {
    // o rosto mantém a proporção: ocupa a altura toda, centralizado
    const dw = H * sw / sh;
    tg.drawImage(img, sx, sy, sw, sh, (W - dw) / 2, 0, dw, H);
    const grd = tg.createRadialGradient(W / 2, H * 0.5, H * 0.3, W / 2, H * 0.5, H * 0.56);
    grd.addColorStop(0, 'rgba(0,0,0,1)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    tg.globalCompositeOperation = 'destination-in';
    tg.save(); tg.translate(W / 2, 0); tg.scale(Math.min(1.2, dw / H), 1); tg.translate(-W / 2, 0);
    tg.fillStyle = grd; tg.fillRect(0, 0, W, H); tg.restore();
  } else {
    // a roupa preenche a peça toda (corta o que sobrar) e esfuma só nas laterais e embaixo
    const k = Math.max(W / sw, H / sh), dw = sw * k, dh = sh * k;
    tg.drawImage(img, sx, sy, sw, sh, (W - dw) / 2, (H - dh) / 2, dw, dh);
    tg.globalCompositeOperation = 'destination-in';
    const gx = tg.createLinearGradient(0, 0, W, 0);
    gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(0.18, 'rgba(0,0,0,1)'); gx.addColorStop(0.82, 'rgba(0,0,0,1)'); gx.addColorStop(1, 'rgba(0,0,0,0)');
    tg.fillStyle = gx; tg.fillRect(0, 0, W, H);
  }
  g.drawImage(t, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// opts.onChange: chamado quando a foto termina de carregar (para quem só redesenha quando precisa)
export function buildMini(spec, y0 = 0, opts = {}) {
  const textures = [];
  let alive = true;
  const geos = [], mats = new Map();
  const group = new THREE.Group();
  const G = (g) => { geos.push(g); return g; };
  const mat = (color, opt = {}) => {
    const key = color + JSON.stringify(opt);
    if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...opt }));
    return mats.get(key);
  };
  const mesh = (parent, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz);
    o.castShadow = true; o.receiveShadow = true;
    parent.add(o); return o;
  };
  const sphere = (r, w = 20, hgt = 14) => G(new THREE.SphereGeometry(r, w, hgt));
  const cyl = (rt, rb, hgt, seg = 16) => G(new THREE.CylinderGeometry(rt, rb, hgt, seg));
  const box = (x, y, z) => G(new THREE.BoxGeometry(x, y, z));
  const cone = (r, hgt, seg = 14) => G(new THREE.ConeGeometry(r, hgt, seg));

  const s = spec;
  const photoFace = s.rosto === 'foto' && !!s.rostoBox && !!s.src && s.forma !== 'quadrupede';
  const photoBody = !!s.estampa && !!s.corpoBox && !!s.src && s.forma === 'humanoide';
  const later = [];      // peças que esperam a foto: (img) => void
  const H = { baixa: 0.78, media: 1, alta: 1.14 }[s.altura] || 1;
  const W = { magro: 0.85, medio: 1, forte: 1.22 }[s.porte] || 1;
  const skin = mat(s.pele, { roughness: 0.7 });
  const hair = mat(s.corCabelo, { roughness: 0.85 });
  const cloth = mat(s.corRoupa, s.roupa === 'armadura' ? { roughness: 0.35, metalness: 0.55 } : s.roupa === 'couro' ? { roughness: 0.5 } : { roughness: 0.8 });
  const cloth2 = mat(s.corRoupa2, { roughness: 0.8 });
  const cape = mat(s.corCapa, { roughness: 0.85, side: THREE.DoubleSide });
  const detail = mat(s.corDetalhe, { roughness: 0.4, metalness: 0.3 });
  const metal = mat('#c9ccd2', { roughness: 0.3, metalness: 0.8 });
  const wood = mat('#7a5230', { roughness: 0.8 });
  const dark = mat('#2a2220', { roughness: 0.8 });
  const white = mat('#ffffff', { roughness: 0.3 });
  const black = mat('#111111', { roughness: 0.3 });
  const glow = (c) => mat(c, { emissive: new THREE.Color(c), emissiveIntensity: 0.9, roughness: 0.3 });

  const body = new THREE.Group();
  group.add(body);
  body.position.y = y0;
  let headY, headR = 0.2, head;

  // ---------- corpo ----------
  if (s.forma === 'quadrupede') {
    const bodyY = 0.3;
    mesh(body, sphere(1), skin, 0, bodyY, -0.02, 0, 0, 0, 0.2 * W, 0.17, 0.32);
    for (const [x, z] of [[-0.11, 0.17], [0.11, 0.17], [-0.11, -0.2], [0.11, -0.2]]) {
      mesh(body, cyl(0.045, 0.04, 0.24), skin, x * W, 0.12, z);
      mesh(body, sphere(0.05), dark, x * W, 0.02, z + 0.01, 0, 0, 0, 1, 0.5, 1.2);
    }
    head = new THREE.Group(); head.position.set(0, 0.52, 0.3); body.add(head);
    headR = 0.15; headY = 0.52;
    mesh(head, sphere(headR), skin);
    mesh(head, box(0.14, 0.1, 0.16), skin, 0, -0.04, 0.14);
    mesh(head, sphere(0.03), black, 0, -0.01, 0.23);
    if (s.cabelo !== 'careca') mesh(body, sphere(1), hair, 0, 0.42, 0.18, -0.6, 0, 0, 0.13, 0.16, 0.12);       // juba
    mesh(body, cone(0.05, 0.32), s.cabelo === 'careca' ? skin : hair, 0, 0.36, -0.42, -2.2, 0, 0);     // rabo
  } else if (s.forma === 'flutuante') {
    // gota flutuando: cabeça grande e o corpo afinando para baixo
    mesh(body, cone(0.2 * W, 0.5, 20), cloth, 0, 0.42, 0, Math.PI, 0, 0);
    mesh(body, sphere(0.2 * W), cloth, 0, 0.66, 0, 0, 0, 0, 1, 0.6, 1);
    for (const sx of [-1, 1]) mesh(body, sphere(0.06), skin, sx * 0.22 * W, 0.6, 0.04);
    headY = 0.86;
  } else {
    const legH = 0.3 * H, torsoH = 0.33 * H;
    const long = s.roupa === 'manto' || s.roupa === 'vestido';
    if (long) mesh(body, cyl(0.13 * W, 0.24 * W, legH + torsoH * 0.7, 20), cloth, 0, (legH + torsoH * 0.7) / 2, 0);
    else {
      const bootM = s.roupa === 'armadura' ? metal : dark;
      for (const sx of [-1, 1]) {
        mesh(body, cyl(0.065 * W, 0.06 * W, legH), cloth2, sx * 0.075 * W, legH / 2, 0);
        // bota: cano + bico arredondado
        mesh(body, cyl(0.07 * W, 0.068 * W, 0.11, 14), bootM, sx * 0.075 * W, 0.055, 0);
        mesh(body, sphere(0.06 * W, 14, 10), bootM, sx * 0.075 * W, 0.03, 0.05, 0, 0, 0, 1, 0.55, 1.3);
      }
    }
    mesh(body, cyl(0.13 * W, 0.155 * W, torsoH, 18), cloth, 0, legH + torsoH / 2, 0);
    mesh(body, cyl(0.05, 0.055, 0.06, 12), skin, 0, legH + torsoH + 0.01, 0);       // pescoço
    if (photoBody) {
      // estampa: a roupa da foto na frente do peito
      const span = 2.5, top = 0.13 * W * 1.02, bot = 0.155 * W * 1.02;
      const arc = span * (top + bot) / 2;
      const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.75, visible: false });
      mats.set('estampa', m);
      mesh(body, G(new THREE.CylinderGeometry(top, bot, torsoH * 0.97, 20, 1, true, -span / 2, span)), m, 0, legH + torsoH / 2, 0);
      later.push((img) => { const tx = photoTexture(img, s.corpoBox, s.corRoupa, arc / (torsoH * 0.97), 'roupa'); textures.push(tx); m.map = tx; m.visible = true; m.needsUpdate = true; });
    } else if (s.roupa === 'armadura') {
      // peitoral
      mesh(body, G(new THREE.CylinderGeometry(0.135 * W, 0.15 * W, torsoH * 0.8, 18, 1, true, -1.1, 2.2)), mat(s.corRoupa, { roughness: 0.25, metalness: 0.7, side: THREE.DoubleSide }), 0, legH + torsoH * 0.55, 0.004);
    } else if (s.roupa === 'tunica' || s.roupa === 'couro') {
      mesh(body, G(new THREE.TorusGeometry(0.075, 0.018, 8, 20)), cloth2, 0, legH + torsoH - 0.01, 0, Math.PI / 2, 0, 0);   // gola
      if (s.roupa === 'couro') mesh(body, box(0.03, torsoH * 1.05, 0.3 * W), dark, 0, legH + torsoH / 2, 0.02, 0, 0, 0.75);   // correia
    }
    if (s.roupa === 'trapos') for (let k = 0; k < 5; k++) mesh(body, cone(0.04, 0.09, 4), cloth, Math.cos(k * 1.26) * 0.15 * W, legH + 0.02, Math.sin(k * 1.26) * 0.15 * W, Math.PI, 0, 0);
    mesh(body, cyl(0.158 * W, 0.158 * W, 0.04, 18), s.roupa === 'armadura' ? detail : dark, 0, legH + 0.05, 0);       // cinto
    if (s.roupa === 'armadura') for (const sx of [-1, 1]) mesh(body, sphere(0.085 * W), cloth, sx * 0.16 * W, legH + torsoH - 0.02, 0, 0, 0, 0, 1, 0.7, 1);   // ombreiras
    // braços (um pouco abertos) e mãos
    const shY = legH + torsoH - 0.05;
    for (const sx of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(sx * 0.17 * W, shY, 0); arm.rotation.z = sx * 0.35; arm.rotation.x = -0.25;
      body.add(arm);
      mesh(arm, cyl(0.045 * W, 0.04 * W, 0.26), long ? cloth : cloth, 0, -0.13, 0);
      if (s.roupa === 'armadura') mesh(arm, cyl(0.05 * W, 0.048 * W, 0.1, 12), metal, 0, -0.22, 0);
      mesh(arm, sphere(0.05 * W), skin, 0, -0.28, 0);
      arm.userData.hand = new THREE.Vector3(0, -0.29, 0);
      if (sx > 0) body.userData.right = arm; else body.userData.left = arm;
    }
    if (s.capa) {
      // pedaço de cilindro aberto só nas costas (ângulo π = -z)
      mesh(body, G(new THREE.CylinderGeometry(0.17 * W, 0.27 * W, legH + torsoH - 0.02, 20, 1, true, Math.PI * 0.62, Math.PI * 0.76)), cape, 0, (legH + torsoH) / 2, -0.02);
    }
    headY = legH + torsoH + 0.17;
  }

  // ---------- cabeça ----------
  if (!head) {
    head = new THREE.Group(); head.position.y = headY; body.add(head);
    mesh(head, sphere(headR, 24, 18), skin);
  }
  const R = headR;
  if (photoFace) {
    // rosto da foto pintado na frente da cabeça
    const span = 2.2, t0 = Math.PI * 0.2, tl = Math.PI * 0.6;
    const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.65, visible: false });
    mats.set('rosto', m);
    mesh(head, G(new THREE.SphereGeometry(R * 1.012, 28, 18, Math.PI / 2 - span / 2, span, t0, tl)), m);
    later.push((img) => { const tx = photoTexture(img, s.rostoBox, s.pele, span / (tl * 0.95), 'rosto'); textures.push(tx); m.map = tx; m.visible = true; m.needsUpdate = true; });
  }
  // olhos grandes (estilo boneco)
  if (!photoFace) for (const sx of [-1, 1]) {
    mesh(head, sphere(R * 0.2), white, sx * R * 0.38, R * 0.02, R * 0.86, 0, 0, 0, 1, 1.2, 0.5);
    mesh(head, sphere(R * 0.13), mat(s.corOlhos, { roughness: 0.3 }), sx * R * 0.38, R * 0.0, R * 0.94, 0, 0, 0, 1, 1.15, 0.5);
    mesh(head, sphere(R * 0.06), black, sx * R * 0.38, R * 0.0, R * 0.99, 0, 0, 0, 1, 1, 0.5);
  }
  if (s.forma !== 'quadrupede' && !photoFace) mesh(head, sphere(R * 0.08), skin, 0, -R * 0.2, R * 0.98);     // nariz
  // orelhas
  if (s.orelhas === 'pontudas') for (const sx of [-1, 1]) mesh(head, cone(R * 0.16, R * 0.7, 8), skin, sx * R * 1.05, R * 0.1, -R * 0.05, 0, 0, -sx * 1.25);
  else if (s.orelhas === 'animal') for (const sx of [-1, 1]) mesh(head, cone(R * 0.25, R * 0.55, 8), s.cabelo === 'careca' ? skin : hair, sx * R * 0.55, R * 0.95, 0, 0, 0, -sx * 0.35);
  else if (s.forma !== 'quadrupede') for (const sx of [-1, 1]) mesh(head, sphere(R * 0.18), skin, sx * R * 0.98, -R * 0.05, 0, 0, 0, 0, 0.6, 1, 1);
  // cabelo
  const cap = (r = 1.07, theta = 0.55) => G(new THREE.SphereGeometry(R * r, 24, 14, 0, Math.PI * 2, 0, Math.PI * theta));
  if (s.cabelo !== 'careca' && s.forma !== 'quadrupede' && s.chapeu !== 'elmo') {
    const top = mesh(head, cap(), hair, 0, 0, -R * 0.06, photoFace ? -0.62 : -0.35, 0, 0);
    top.scale.set(1, 1, 1);
    if (s.cabelo === 'longo') mesh(head, box(R * 1.9, R * 1.6, R * 0.5), hair, 0, -R * 0.65, -R * 0.62);
    if (s.cabelo === 'rabo') { mesh(head, sphere(R * 0.28), hair, 0, R * 0.25, -R * 1.05); mesh(head, cone(R * 0.25, R * 1.1, 10), hair, 0, -R * 0.35, -R * 1.2, 0.25, 0, 0); }
    if (s.cabelo === 'coque') mesh(head, sphere(R * 0.38), hair, 0, R * 0.95, -R * 0.45);
    if (s.cabelo === 'moicano') mesh(head, box(R * 0.32, R * 0.5, R * 1.9), hair, 0, R * 1.0, -R * 0.1);
    if (s.cabelo === 'cacheado') for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; mesh(head, sphere(R * 0.3), hair, Math.cos(a) * R * 0.9, R * 0.35, Math.sin(a) * R * 0.9 - R * 0.1); }
  }
  // barba
  if (s.barba === 'curta' && !photoFace) mesh(head, G(new THREE.SphereGeometry(R * 1.02, 20, 12, 0, Math.PI * 2, Math.PI * 0.6, Math.PI * 0.4)), hair, 0, 0, R * 0.05);
  if (s.barba === 'longa') mesh(head, cone(R * 0.55, R * 1.3, 12), hair, 0, -R * 1.05, R * 0.55, Math.PI + 0.25, 0, 0);
  if (s.barba === 'bigode' && !photoFace) mesh(head, box(R * 0.65, R * 0.12, R * 0.12), hair, 0, -R * 0.38, R * 0.93);
  // chifres
  if (s.chifres !== 'nenhum') {
    const big = s.chifres === 'grandes';
    for (const sx of [-1, 1]) mesh(head, cone(R * (big ? 0.2 : 0.13), R * (big ? 1.1 : 0.55), 10), mat('#e8dcc0', { roughness: 0.5 }), sx * R * 0.5, R * (big ? 1.15 : 0.95), -R * 0.1, -0.2, 0, -sx * (big ? 0.6 : 0.3));
  }
  // chapéu
  const hatMat = s.chapeu === 'capuz' ? cape : s.chapeu === 'coroa' ? mat('#e3b23c', { roughness: 0.25, metalness: 0.85 }) : s.chapeu === 'elmo' ? metal : mat(s.corCapa, { roughness: 0.8 });
  if (s.chapeu === 'capuz') mesh(head, cap(1.16, 0.62), hatMat, 0, R * 0.02, -R * 0.12, -0.55, 0, 0);
  if (s.chapeu === 'mago') { mesh(head, cyl(R * 1.6, R * 1.6, R * 0.08, 24), hatMat, 0, R * 0.62, 0); mesh(head, cone(R * 0.95, R * 2.2, 18), hatMat, 0, R * 1.7, -R * 0.15, -0.2, 0, 0); }
  if (s.chapeu === 'elmo') { mesh(head, cap(1.1, 0.6), hatMat, 0, 0, 0, -0.1, 0, 0); mesh(head, box(R * 0.15, R * 0.9, R * 0.15), hatMat, 0, R * 0.25, R * 1.02); }
  if (s.chapeu === 'coroa') { mesh(head, cyl(R * 0.72, R * 0.72, R * 0.3, 20), hatMat, 0, R * 0.95, 0); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; mesh(head, cone(R * 0.12, R * 0.3, 6), hatMat, Math.cos(a) * R * 0.7, R * 1.22, Math.sin(a) * R * 0.7); } }
  if (s.chapeu === 'bandana') mesh(head, cyl(R * 1.05, R * 1.05, R * 0.3, 24), hatMat, 0, R * 0.45, 0, -0.15, 0, 0);
  if (s.chapeu === 'pirata') { mesh(head, cyl(R * 1.5, R * 1.5, R * 0.08, 3), hatMat, 0, R * 0.7, 0, 0, Math.PI / 2, 0); mesh(head, sphere(R * 0.85), hatMat, 0, R * 0.75, 0, 0, 0, 0, 1, 0.6, 1); }
  if (s.chapeu === 'aba') { mesh(head, cyl(R * 1.65, R * 1.65, R * 0.07, 24), hatMat, 0, R * 0.6, 0); mesh(head, cyl(R * 0.75, R * 0.85, R * 0.7, 20), hatMat, 0, R * 0.95, 0); }

  // ---------- asas e cauda ----------
  const backY = s.forma === 'quadrupede' ? 0.4 : (headY - 0.25);
  if (s.asas !== 'nenhuma') {
    for (const sx of [-1, 1]) {
      const wing = new THREE.Group(); wing.position.set(sx * 0.08, backY, s.forma === 'quadrupede' ? 0 : -0.1); wing.rotation.y = sx * 0.5;
      body.add(wing);
      if (s.asas === 'penas') mesh(wing, sphere(1), mat('#f4f1ea', { roughness: 0.9 }), sx * 0.2, 0.08, 0, 0, 0, sx * 0.5, 0.24, 0.09, 0.03);
      else {
        const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(sx * 0.42, 0.22); sh.lineTo(sx * 0.36, 0.02); sh.lineTo(sx * 0.3, 0.06); sh.lineTo(sx * 0.24, -0.06); sh.lineTo(sx * 0.16, -0.02); sh.lineTo(0, -0.08);
        mesh(wing, G(new THREE.ShapeGeometry(sh)), mat('#3a2a3a', { roughness: 0.8, side: THREE.DoubleSide }), 0, 0, 0);
      }
    }
  }
  if (s.cauda && s.forma === 'humanoide') mesh(body, cone(0.04, 0.34, 8), skin, 0, 0.22, -0.2, -2.3, 0, 0);

  // ---------- acessórios ----------
  if (s.forma === 'humanoide') {
    const chestY = headY - 0.17 - 0.33 * H / 2;      // meio do peito
    const neckY = headY - 0.17;
    switch (s.acessorio) {
      case 'aljava': {
        const q = new THREE.Group(); q.position.set(0.06, chestY + 0.04, -0.16 * W); q.rotation.z = -0.45; body.add(q);
        mesh(q, cyl(0.045, 0.04, 0.3, 12), mat('#6b4426', { roughness: 0.8 }), 0, 0, 0);
        for (let k = 0; k < 4; k++) { mesh(q, cyl(0.006, 0.006, 0.12, 5), wood, (k - 1.5) * 0.018, 0.2, 0); mesh(q, cone(0.014, 0.04, 4), mat('#f4f1ea'), (k - 1.5) * 0.018, 0.27, 0); }
        break;
      }
      case 'mochila':
        mesh(body, box(0.2 * W, 0.22, 0.1), mat('#7a5230', { roughness: 0.85 }), 0, chestY, -0.16 * W);
        mesh(body, box(0.21 * W, 0.08, 0.11), mat('#5a3a20', { roughness: 0.85 }), 0, chestY + 0.1, -0.16 * W);
        break;
      case 'bolsa':
        mesh(body, box(0.08, 0.08, 0.05), mat('#6b4426', { roughness: 0.8 }), 0.15 * W, headY - 0.17 - 0.33 * H + 0.02, 0.06);
        break;
      case 'colar':
        mesh(body, G(new THREE.TorusGeometry(0.075, 0.008, 6, 22)), detail, 0, neckY - 0.03, 0.01, Math.PI / 2 - 0.3, 0, 0);
        mesh(body, G(new THREE.OctahedronGeometry(0.022)), glow(s.corDetalhe), 0, neckY - 0.08, 0.12);
        break;
      case 'cachecol':
        mesh(body, G(new THREE.TorusGeometry(0.08, 0.03, 8, 20)), mat(s.corCapa, { roughness: 0.9 }), 0, neckY - 0.01, 0, Math.PI / 2, 0, 0);
        mesh(body, box(0.05, 0.16, 0.02), mat(s.corCapa, { roughness: 0.9 }), 0.05, neckY - 0.1, 0.13, 0.1, 0, 0.1);
        break;
      case 'ombreiras':
        for (const sx of [-1, 1]) { mesh(body, sphere(0.09 * W, 16, 10), mat(s.corDetalhe, { roughness: 0.3, metalness: 0.6 }), sx * 0.16 * W, neckY - 0.06, 0, 0, 0, 0, 1.1, 0.65, 1); }
        break;
      default: break;
    }
  }

  // ---------- armas ----------
  const hold = (arm, build) => { if (!arm) return; const g = new THREE.Group(); g.position.copy(arm.userData.hand); arm.add(g); build(g); };
  const R_ = body.userData.right, L_ = body.userData.left;
  hold(R_, (g) => {
    switch (s.arma) {
      case 'espada': mesh(g, box(0.035, 0.4, 0.012), metal, 0, 0.0, 0.2, Math.PI / 2, 0, 0); mesh(g, box(0.14, 0.025, 0.03), detail, 0, 0, 0.03); break;
      case 'adaga': mesh(g, box(0.03, 0.18, 0.01), metal, 0, 0, 0.1, Math.PI / 2, 0, 0); break;
      case 'machado': mesh(g, cyl(0.018, 0.018, 0.5), wood, 0, 0.12, 0); mesh(g, box(0.02, 0.14, 0.16), metal, 0, 0.32, 0.07); break;
      case 'martelo': mesh(g, cyl(0.018, 0.018, 0.45), wood, 0, 0.1, 0); mesh(g, box(0.1, 0.1, 0.18), metal, 0, 0.32, 0); break;
      case 'cajado': mesh(g, cyl(0.02, 0.022, 0.85), wood, 0, 0.18, 0); mesh(g, sphere(0.055), glow(s.corDetalhe), 0, 0.63, 0); break;
      case 'lanca': mesh(g, cyl(0.016, 0.016, 0.9), wood, 0, 0.2, 0); mesh(g, cone(0.035, 0.12, 8), metal, 0, 0.7, 0); break;
      case 'varinha': mesh(g, cyl(0.01, 0.012, 0.2), wood, 0, 0, 0.08, Math.PI / 2, 0, 0); mesh(g, sphere(0.025), glow(s.corDetalhe), 0, 0, 0.19); break;
      case 'arco': mesh(g, G(new THREE.TorusGeometry(0.22, 0.012, 6, 20, Math.PI * 0.9)), wood, 0, 0.0, 0.03, 0, Math.PI / 2, Math.PI / 2 - Math.PI * 0.45); break;
      case 'pistola': mesh(g, box(0.03, 0.04, 0.16), dark, 0, 0, 0.07); mesh(g, box(0.03, 0.08, 0.03), wood, 0, -0.04, 0); break;
      default: break;
    }
  });
  hold(L_, (g) => {
    switch (s.maoEsquerda) {
      case 'escudo': mesh(g, cyl(0.15, 0.15, 0.03, 20), detail, -0.03, 0.06, 0.06, 0, 0, Math.PI / 2); mesh(g, sphere(0.04), metal, -0.05, 0.06, 0.06); break;
      case 'livro': mesh(g, box(0.12, 0.15, 0.04), mat(s.corDetalhe, { roughness: 0.7 }), 0, 0, 0.05); break;
      case 'tocha': mesh(g, cyl(0.018, 0.014, 0.28), wood, 0, 0.08, 0.03); mesh(g, cone(0.04, 0.1, 8), glow('#ff9a2a'), 0, 0.26, 0.03); break;
      case 'orbe': mesh(g, sphere(0.06), glow(s.corDetalhe), 0, 0.04, 0.05); break;
      case 'adaga': mesh(g, box(0.03, 0.18, 0.01), metal, 0, 0, 0.1, Math.PI / 2, 0, 0); break;
      default: break;
    }
  });

  // flutuante: fica um pouco acima da base
  if (s.forma === 'flutuante') body.position.y = y0 + 0.08;

  if (later.length) loadPhoto(s.src).then((img) => {
    if (!alive || !img) return;
    try { for (const f of later) f(img); opts.onChange?.(); } catch (e) { console.warn('foto do boneco', e); }
  });

  return {
    group,
    dispose() { alive = false; for (const g of geos) g.dispose(); for (const m of mats.values()) m.dispose(); for (const t of textures) t.dispose(); },
    materials: () => [...mats.values()],
  };
}

// Prévia do boneco (editor da ficha): um canvas pequeno com luz, base e o boneco girando devagar.
export function createMiniPreview(W, H) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.setSize(W, H);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x554433, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.position.set(2, 4, 3); scene.add(sun);
  const cam = new THREE.PerspectiveCamera(32, W / H, 0.1, 50);
  cam.position.set(0, 0.9, 3.1); cam.lookAt(0, 0.55, 0);
  scene.add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.08, 32), new THREE.MeshStandardMaterial({ color: 0x3a2a1a })));
  let model = null;
  return {
    canvas: renderer.domElement,
    show(spec) { if (model) { scene.remove(model.group); model.dispose(); } model = buildMini(spec, 0.04); scene.add(model.group); },
    render(t) { if (model) model.group.rotation.y = Math.sin(t / 1400) * 0.9; renderer.render(scene, cam); },
  };
}
