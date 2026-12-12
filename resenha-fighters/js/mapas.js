// Mapas extras do Resenha Fighters. Cada mapa monta seus objetos dentro de um grupo
// e pode devolver uma função atualizar(dt, t) para as partes animadas.
import * as THREE from './lib/three.module.min.js';

function tex(w, h, desenhar, repetir) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  desenhar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function ceu(cores) {
  return tex(4, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    cores.forEach((c, i) => gr.addColorStop(i / (cores.length - 1), c));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
function ruido(g, w, h, n, cor, tam = 3, alfa = 0.3) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = cor(); g.globalAlpha = Math.random() * alfa;
    const s = 1 + Math.random() * tam; g.fillRect(Math.random() * w, Math.random() * h, s, s);
  }
  g.globalAlpha = 1;
}
const padrao = (cor, rough = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color: cor, roughness: rough, ...extra });
function caixa(grupo, w, h, d, mat, x, y, z, sombra = false) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; grupo.add(m); return m;
}
function sol(grupo, cor, int, pos, toque) {
  const s = new THREE.DirectionalLight(cor, int);
  s.position.set(...pos); s.castShadow = true;
  s.shadow.mapSize.set(toque ? 1024 : 2048, toque ? 1024 : 2048);
  Object.assign(s.shadow.camera, { left: -10, right: 10, top: 7, bottom: -6, near: 1, far: 40 });
  s.shadow.bias = -0.0004; s.shadow.normalBias = 0.02;
  grupo.add(s);
  return s;
}
function chao(grupo, textura, larg = 34, prof = 16, z = 0.5) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(larg, prof), new THREE.MeshStandardMaterial({ map: textura, roughness: 0.92 }));
  m.rotation.x = -Math.PI / 2; m.position.z = z; m.receiveShadow = true; grupo.add(m); return m;
}
// Fachada com janelas (acesas ou não) numa cor de parede
function fachada(corParede, acesa = 0.35, corLuz = '#ffcf6b') {
  return tex(128, 256, (g, w, h) => {
    g.fillStyle = corParede; g.fillRect(0, 0, w, h);
    ruido(g, w, h, 600, () => (Math.random() < 0.5 ? '#000' : '#fff'), 4, 0.12);
    for (let y = 18; y < h - 10; y += 44) for (let x = 14; x < w - 20; x += 46) {
      g.fillStyle = Math.random() < acesa ? corLuz : '#2a2230';
      g.fillRect(x, y, 22, 24);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 2, y + 24, 26, 4);
    }
  });
}

// ---------------------------------------------------------------- Laje da Resenha
function criarLaje(g, { toque }) {
  g.userData.fundo = ceu(['#160f38', '#3e1f5e', '#9a3c6e', '#ff8a4a', '#ffc46a']);
  g.userData.neblina = new THREE.Fog(0x7a3a5e, 22, 70);
  g.add(new THREE.HemisphereLight(0xffcaa0, 0x302040, 1.15));
  sol(g, 0xffb27a, 2.3, [-7, 8, 7], toque);

  // laje de concreto
  chao(g, tex(1024, 512, (c, w, h) => {
    c.fillStyle = '#8d8780'; c.fillRect(0, 0, w, h);
    ruido(c, w, h, 9000, () => (Math.random() < 0.5 ? '#5a5550' : '#b0aaa2'), 3, 0.35);
    for (let i = 0; i < 14; i++) { // manchas
      const gr = c.createRadialGradient(0, 0, 0, 0, 0, 60 + Math.random() * 80);
      gr.addColorStop(0, 'rgba(40,35,30,.28)'); gr.addColorStop(1, 'rgba(40,35,30,0)');
      c.save(); c.translate(Math.random() * w, Math.random() * h); c.fillStyle = gr; c.fillRect(-150, -150, 300, 300); c.restore();
    }
    c.strokeStyle = 'rgba(40,36,32,.55)'; c.lineWidth = 2;
    for (let x = 0; x < w; x += 128) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let i = 0; i < 8; i++) { // rachaduras
      let x = Math.random() * w, y = Math.random() * h; c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (Math.random() - 0.3) * 30; y += (Math.random() - 0.5) * 30; c.lineTo(x, y); } c.stroke();
    }
  }));

  // mureta de tijolo baiano
  const tijolo = tex(256, 128, (c, w, h) => {
    c.fillStyle = '#7a3b22'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < w; x += 64) {
      c.fillStyle = ['#c0602e', '#b45526', '#cc6a35'][Math.floor(Math.random() * 3)];
      c.fillRect(x + 3, y + 3, 58, 26);
    }
  }, true);
  tijolo.repeat.set(10, 1);
  const matTijolo = new THREE.MeshStandardMaterial({ map: tijolo, roughness: 0.95 });
  caixa(g, 17.5, 0.8, 0.3, matTijolo, 0, 0.4, -3.3);
  const lat = tijolo.clone(); lat.needsUpdate = true; lat.repeat.set(3.5, 1);
  for (const s of [-1, 1]) caixa(g, 0.3, 0.8, 6.5, new THREE.MeshStandardMaterial({ map: lat, roughness: 0.95 }), s * 8.7, 0.4, -0.1);

  // casinhas empilhadas ao fundo
  const cores = ['#e07a3a', '#f2c14e', '#5fa8d3', '#e8e1d9', '#c45b8a', '#8bc34a', '#b5562c', '#f08a8a'];
  const mats = cores.map((c) => new THREE.MeshStandardMaterial({ map: fachada(c, 0.4), roughness: 0.9 }));
  const telhado = padrao(0x6b4a3a);
  const tanque = padrao(0x2f6fd6, 0.5);
  for (let fila = 0; fila < 3; fila++) {
    const z = -6.5 - fila * 5, base = fila * 1.6;
    for (let x = -24; x < 24;) {
      const w = 2.4 + Math.random() * 2.2, h = 2.5 + Math.random() * 3.5, d = 3.5;
      const m = caixa(g, w, h, d, mats[Math.floor(Math.random() * mats.length)], x + w / 2, base + h / 2, z + (Math.random() - 0.5));
      m.material = m.material.clone(); m.material.map = m.material.map.clone(); m.material.map.needsUpdate = true;
      m.material.map.repeat.set(w / 2.5, h / 4.5); m.material.map.wrapS = m.material.map.wrapT = THREE.RepeatWrapping;
      caixa(g, w + 0.2, 0.15, d + 0.2, telhado, x + w / 2, base + h + 0.07, m.position.z);
      if (Math.random() < 0.45) { // caixa d'água azul
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.45, 0.7, 14), tanque);
        c.position.set(x + w / 2 + (Math.random() - 0.5), base + h + 0.5, m.position.z); g.add(c);
        const tampa = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.08, 14), tanque); tampa.position.set(c.position.x, c.position.y + 0.38, c.position.z); g.add(tampa);
      }
      x += w + Math.random() * 0.3;
    }
  }
  // morro distante com luzinhas
  const morro = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), padrao(0x2a1838, 1));
  morro.scale.set(1.6, 0.45, 0.6); morro.position.set(4, -1, -52); g.add(morro);
  const luzes = [];
  for (let i = 0; i < 500; i++) {
    const a = Math.random() * Math.PI - Math.PI / 2, r = Math.random();
    const x = 4 + Math.sin(a) * 46 * r, y = -1 + Math.cos(a * 0.9) * 12.5 * (1 - r * r) * Math.random();
    luzes.push(x, Math.max(0.5, y), -40 + Math.random() * 3);
  }
  const gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.Float32BufferAttribute(luzes, 3));
  g.add(new THREE.Points(gl, new THREE.PointsMaterial({ color: 0xffd27a, size: 0.25, fog: false })));

  // varal de lâmpadas (gambiarra)
  const lampadas = [];
  const corLamp = [0xffd27a, 0xff7a5a, 0x7affc8, 0xffa0f0, 0xfff0b0];
  const geoLamp = new THREE.SphereGeometry(0.07, 8, 6);
  const fio = new THREE.LineBasicMaterial({ color: 0x1a1414 });
  const varais = [[-8.4, 3.4, -3.1, 0, 2.9, -3.0], [0, 2.9, -3.0, 8.4, 3.4, -3.1], [-8.4, 3.0, -3.2, 8.4, 3.0, -3.2]];
  for (const [x0, y0, z0, x1, y1, z1] of varais) {
    const pts = [];
    for (let k = 0; k <= 24; k++) {
      const u = k / 24, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * 0.55, z = z0 + (z1 - z0) * u;
      pts.push(new THREE.Vector3(x, y, z));
      if (k % 2 === 1) {
        const l = new THREE.Mesh(geoLamp, new THREE.MeshBasicMaterial({ color: corLamp[(k + lampadas.length) % corLamp.length] }));
        l.position.set(x, y - 0.08, z); g.add(l); lampadas.push(l);
      }
    }
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), fio));
  }
  for (const s of [-1, 1]) {
    const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.6, 6), padrao(0x3a3030)); poste.position.set(s * 8.4, 1.8, -3.1); g.add(poste);
    const luz = new THREE.PointLight(0xffb347, 18, 12); luz.position.set(s * 4, 2.6, -2.6); g.add(luz);
  }
  // churrasqueira, cadeiras de plástico e isopor
  caixa(g, 1.1, 0.9, 0.7, matTijolo, -6.4, 0.45, -2.5, true);
  caixa(g, 1.0, 0.05, 0.6, padrao(0x222222, 0.4, { metalness: 0.8 }), -6.4, 0.93, -2.5);
  const brasa = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.5), new THREE.MeshBasicMaterial({ color: 0xff5a1a }));
  brasa.position.set(-6.4, 0.9, -2.5); g.add(brasa);
  const chamine = caixa(g, 0.35, 1.4, 0.35, matTijolo, -6.75, 1.6, -2.65, true);
  chamine.visible = true;
  const plastico = padrao(0xd93a2b, 0.5);
  for (const [x, rot] of [[5.4, 0.4], [6.4, -0.3]]) {
    const cad = new THREE.Group();
    caixa(cad, 0.5, 0.06, 0.5, plastico, 0, 0.45, 0, true);
    caixa(cad, 0.5, 0.5, 0.06, plastico, 0, 0.72, -0.22, true);
    for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) caixa(cad, 0.05, 0.45, 0.05, plastico, a, 0.22, b, true);
    cad.position.set(x, 0, -2.4); cad.rotation.y = rot; g.add(cad);
  }
  caixa(g, 0.7, 0.45, 0.45, padrao(0x2f7bd6, 0.6), 7.3, 0.23, -2.4, true);
  caixa(g, 0.74, 0.08, 0.49, padrao(0xf2f2f2, 0.6), 7.3, 0.49, -2.4, true);

  return (dt, t) => {
    for (let i = 0; i < lampadas.length; i++) lampadas[i].material.color.offsetHSL(0, 0, Math.sin(t * 3 + i * 1.7) * 0.004);
    brasa.material.color.setHSL(0.04, 1, 0.45 + Math.sin(t * 7) * 0.06);
  };
}

// ---------------------------------------------------------------- Praia ao Pôr do Sol
function coqueiro(g, x, z, altura, inclina) {
  const tronco = padrao(0x8a6a44, 0.95), folha = new THREE.MeshStandardMaterial({ color: 0x2f7a3a, roughness: 0.8, side: THREE.DoubleSide });
  let px = x, py = 0;
  const segs = 9;
  for (let i = 0; i < segs; i++) {
    const h = altura / segs, a = inclina * (i / segs) ** 1.4;
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.16 - i * 0.008, 0.2 - i * 0.008, h * 1.05, 8), tronco);
    px += Math.sin(a) * h; py += Math.cos(a) * h;
    s.position.set(px - Math.sin(a) * h / 2, py - Math.cos(a) * h / 2, z); s.rotation.z = -a; s.castShadow = true; g.add(s);
  }
  const forma = new THREE.Shape(); forma.moveTo(0, 0); forma.quadraticCurveTo(0.9, 0.35, 2.4, 0); forma.quadraticCurveTo(0.9, -0.35, 0, 0);
  const geo = new THREE.ShapeGeometry(forma, 8);
  for (let k = 0; k < 8; k++) {
    // folha deitada (plano XZ), girada em volta do topo e caída para baixo
    const f = new THREE.Mesh(geo, folha); f.rotation.x = -Math.PI / 2; f.castShadow = true;
    const cai = new THREE.Group(); cai.rotation.z = -0.35 - Math.random() * 0.3; cai.add(f);
    const gira = new THREE.Group(); gira.position.set(px, py, z); gira.rotation.y = (k / 8) * Math.PI * 2 + Math.random() * 0.3; gira.add(cai);
    g.add(gira);
  }
  for (let k = 0; k < 3; k++) {
    const coco = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), padrao(0x5a3d1e)); coco.position.set(px + Math.cos(k * 2) * 0.15, py - 0.18, z + Math.sin(k * 2) * 0.15); g.add(coco);
  }
}
function criarPraia(g, { toque }) {
  g.userData.fundo = ceu(['#241650', '#7d3a78', '#e0607a', '#ff9a5a', '#ffd27a']);
  g.userData.neblina = new THREE.Fog(0xff9e7a, 30, 110);
  g.add(new THREE.HemisphereLight(0xffd6b0, 0x7a5a48, 1.15));
  sol(g, 0xffa868, 2.8, [-9, 5.5, 6], toque);

  chao(g, tex(1024, 512, (c, w, h) => {
    c.fillStyle = '#e2bd88'; c.fillRect(0, 0, w, h);
    ruido(c, w, h, 22000, () => (Math.random() < 0.5 ? '#b8935e' : '#fbe3b8'), 2, 0.5);
    c.strokeStyle = 'rgba(150,110,70,.18)'; c.lineWidth = 3;
    for (let i = 0; i < 40; i++) { const y = Math.random() * h; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= w; x += 40) c.lineTo(x, y + Math.sin(x * 0.02 + i) * 6); c.stroke(); }
    // areia molhada perto do mar (topo da textura = fundo da cena)
    const gr = c.createLinearGradient(0, 0, 0, h * 0.22); gr.addColorStop(0, 'rgba(120,90,60,.55)'); gr.addColorStop(1, 'rgba(120,90,60,0)');
    c.fillStyle = gr; c.fillRect(0, 0, w, h * 0.22);
  }), 40, 15, 0);

  // mar
  const marTex = tex(512, 512, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a3e7a'); gr.addColorStop(0.5, '#3a5a9a'); gr.addColorStop(1, '#5a7ab0');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(255,${180 + Math.random() * 60 | 0},140,${Math.random() * 0.5})`; c.fillRect(Math.random() * w, Math.random() * h, 20 + Math.random() * 60, 2); }
  }, true);
  marTex.repeat.set(6, 4);
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(260, 100), new THREE.MeshStandardMaterial({ map: marTex, roughness: 0.25, metalness: 0.35 }));
  mar.rotation.x = -Math.PI / 2; mar.position.set(0, -0.02, -57); g.add(mar);
  // reflexo do sol na água
  // faixas de luz que se afinam do horizonte até perto da praia (topo da textura = longe)
  const reflexoTex = tex(64, 256, (c, w, h) => {
    for (let y = 0; y < h; y += 3) {
      const t = y / h, larg = w * (0.9 - t * 0.6) * (0.5 + Math.random() * 0.5);
      c.fillStyle = `rgba(255,${190 + Math.random() * 50 | 0},120,${(1 - t) * (0.35 + Math.random() * 0.5)})`;
      c.fillRect((w - larg) / 2 + (Math.random() - 0.5) * 8, y, larg, 2);
    }
  });
  const reflexo = new THREE.Mesh(new THREE.PlaneGeometry(10, 90), new THREE.MeshBasicMaterial({ map: reflexoTex, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  reflexo.rotation.x = -Math.PI / 2; reflexo.rotation.z = -0.2; reflexo.position.set(-20, 0.01, -60); g.add(reflexo);
  // espuma das ondas
  const espuma = tex(512, 32, (c, w, h) => { c.fillStyle = 'rgba(255,255,255,0)'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.85)';
    for (let x = 0; x < w; x += 4) { const y = h / 2 + Math.sin(x * 0.05) * 5; c.fillRect(x, y - 3, 4, 6 + Math.random() * 4); } }, true);
  espuma.repeat.set(10, 1);
  const ondas = [];
  for (let k = 0; k < 2; k++) {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(80, 0.6), new THREE.MeshBasicMaterial({ map: espuma, transparent: true, depthWrite: false }));
    o.rotation.x = -Math.PI / 2; o.position.set(0, 0.02, -7.3 - k * 1.8); g.add(o); ondas.push(o);
  }
  // sol enorme no horizonte
  const disco = new THREE.Mesh(new THREE.CircleGeometry(9, 40), new THREE.MeshBasicMaterial({ color: 0xffe09a, fog: false }));
  disco.position.set(-30, 5, -105); g.add(disco);
  const brilho = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(128, 128, (c, w) => {
    const gr = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,220,150,.9)'); gr.addColorStop(1, 'rgba(255,120,60,0)');
    c.fillStyle = gr; c.fillRect(0, 0, w, w); }), blending: THREE.AdditiveBlending, fog: false, depthWrite: false }));
  brilho.scale.set(60, 60, 1); brilho.position.set(-30, 5, -104); g.add(brilho);
  // ilha distante
  const ilha = new THREE.Mesh(new THREE.SphereGeometry(10, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), padrao(0x4a2e52, 1)); ilha.scale.set(2.2, 0.5, 1); ilha.position.set(40, -0.5, -95); g.add(ilha);

  coqueiro(g, -7.2, -4.2, 5.5, 0.5);
  coqueiro(g, 8.0, -3.8, 6.2, -0.45);
  coqueiro(g, -11, -9, 7, 0.3);
  coqueiro(g, 12, -10, 6.5, -0.25);
  // quiosque
  const madeira = padrao(0x7a5232, 0.9);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) caixa(g, 0.12, 2.4, 0.12, madeira, 5.2 + a * 1.1, 1.2, -5.3 + b * 0.8, true);
  const palha = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.2, 10), padrao(0xd8b060, 1)); palha.position.set(5.2, 2.9, -5.3); palha.castShadow = true; g.add(palha);
  caixa(g, 2.4, 1.0, 0.5, madeira, 5.2, 0.5, -4.6, true);
  const placa = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.45), new THREE.MeshBasicMaterial({ map: tex(256, 64, (c, w, h) => {
    c.fillStyle = '#1d6b8a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd23f'; c.font = '900 34px Arial Black, Arial'; c.textAlign = 'center'; c.fillText('ÁGUA DE COCO', w / 2, 45); }) }));
  placa.position.set(5.2, 2.15, -4.35); g.add(placa);
  // guarda-sol listrado, canga e isopor
  const listras = tex(256, 32, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#e8364a'; c.fillRect(i * w / 8, 0, w / 8, h); } });
  const guarda = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.5, 16, 1, true), new THREE.MeshStandardMaterial({ map: listras, side: THREE.DoubleSide, roughness: 0.7 }));
  guarda.position.set(-4.4, 2.1, -3.9); guarda.rotation.z = 0.15; guarda.castShadow = true; g.add(guarda);
  const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), padrao(0xdddddd)); haste.position.set(-4.3, 1.05, -3.9); haste.rotation.z = 0.15; g.add(haste);
  const canga = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.8), new THREE.MeshStandardMaterial({ map: tex(64, 128, (c, w, h) => { for (let y = 0; y < h; y += 16) { c.fillStyle = (y / 16) % 2 ? '#2bb3a6' : '#ffcf3a'; c.fillRect(0, y, w, 16); } }), roughness: 0.9 }));
  canga.rotation.set(-Math.PI / 2, 0, 1.2); canga.position.set(-5.4, 0.015, -3.2); canga.receiveShadow = true; g.add(canga);
  caixa(g, 0.6, 0.4, 0.4, padrao(0xf4f4f4, 0.6), -3.4, 0.2, -3.4, true);

  return (dt, t) => {
    marTex.offset.x = t * 0.004; marTex.offset.y = t * 0.01;
    ondas.forEach((o, k) => { o.position.z = -7.3 - k * 1.8 + Math.sin(t * 0.8 + k * 1.5) * 0.5; o.material.opacity = 0.6 + Math.sin(t * 0.8 + k * 1.5) * 0.3; espuma.offset.x = t * 0.02; });
  };
}

// ---------------------------------------------------------------- Quadra da Escola
function criarQuadra(g, { toque }) {
  g.userData.fundo = ceu(['#04060f', '#0b1230', '#18224a', '#263460']);
  g.userData.neblina = new THREE.Fog(0x141c38, 24, 70);
  g.add(new THREE.HemisphereLight(0x9ab4ff, 0x1a1e2a, 0.75));
  sol(g, 0xeef4ff, 2.7, [2, 12, 7], toque);

  const PX = 48;
  chao(g, tex(40 * PX, 16 * PX, (c, w, h) => {
    c.fillStyle = '#3c3f46'; c.fillRect(0, 0, w, h);
    ruido(c, w, h, 12000, () => (Math.random() < 0.5 ? '#2a2c31' : '#5a5e66'), 2, 0.4);
    const cx = w / 2, cz = h / 2 + 0.5 * PX, L = 9.5 * PX, A = 4 * PX;
    c.fillStyle = '#2b6f96'; c.fillRect(cx - L - 0.6 * PX, cz - A - 0.6 * PX, 2 * L + 1.2 * PX, 2 * A + 1.2 * PX);
    c.fillStyle = '#d4573a'; c.fillRect(cx - L, cz - A, 2 * L, 2 * A);
    c.fillStyle = '#2b6f96'; c.fillRect(cx - L + 3, cz - A + 3, 2 * L - 6, 2 * A - 6);
    c.strokeStyle = '#f4f4f4'; c.lineWidth = 6;
    c.strokeRect(cx - L, cz - A, 2 * L, 2 * A);
    c.beginPath(); c.moveTo(cx, cz - A); c.lineTo(cx, cz + A); c.stroke();
    c.beginPath(); c.arc(cx, cz, 1.6 * PX, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#f4f4f4'; c.beginPath(); c.arc(cx, cz, 6, 0, Math.PI * 2); c.fill();
    for (const s of [-1, 1]) { c.beginPath(); c.arc(cx + s * L, cz, 3 * PX, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2); c.stroke(); }
    ruido(c, w, h, 3000, () => '#000', 3, 0.15);
  }), 40, 16, 0.5);

  // gols nas pontas
  const branco = padrao(0xf2f2f2, 0.4, { metalness: 0.3 });
  const rede = tex(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2;
    for (let i = 0; i <= w; i += 8) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); } }, true);
  rede.repeat.set(6, 4);
  const matRede = new THREE.MeshBasicMaterial({ map: rede, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  for (const s of [-1, 1]) {
    const x = s * 9.5;
    caixa(g, 0.1, 2, 0.1, branco, x, 1, -1.5, true); caixa(g, 0.1, 2, 0.1, branco, x, 1, 1.5, true); caixa(g, 0.1, 0.1, 3.1, branco, x, 2, 0, true);
    const fundo = new THREE.Mesh(new THREE.PlaneGeometry(3, 2), matRede); fundo.position.set(x + s * 0.8, 1, 0); fundo.rotation.y = Math.PI / 2; g.add(fundo);
    const topo = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 3), matRede); topo.position.set(x + s * 0.4, 2, 0); topo.rotation.set(-Math.PI / 2, 0, Math.PI / 2); g.add(topo);
  }
  // alambrado
  const tela = tex(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(200,210,220,.75)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w / 2, 0); c.lineTo(w, h / 2); c.lineTo(w / 2, h); c.closePath(); c.stroke(); }, true);
  tela.repeat.set(70, 9);
  const alambrado = new THREE.Mesh(new THREE.PlaneGeometry(36, 4.5), new THREE.MeshBasicMaterial({ map: tela, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide, fog: true }));
  alambrado.position.set(0, 2.25, -4); g.add(alambrado);
  const metal = padrao(0x7a8290, 0.5, { metalness: 0.6 });
  for (let x = -18; x <= 18; x += 3) caixa(g, 0.08, 4.6, 0.08, metal, x, 2.3, -4);
  caixa(g, 36, 0.08, 0.08, metal, 0, 4.55, -4);

  // arquibancada e parede da escola com grafite
  const concreto = padrao(0x8a8f98, 0.95);
  for (let i = 0; i < 4; i++) caixa(g, 26, 0.45, 0.8, concreto, 0, 0.22 + i * 0.45, -5.2 - i * 0.8);
  const grafite = tex(2048, 512, (c, w, h) => {
    c.fillStyle = '#c9c2b4'; c.fillRect(0, 0, w, h);
    ruido(c, w, h, 8000, () => (Math.random() < 0.5 ? '#9a9386' : '#e0d9cc'), 4, 0.3);
    for (let y = 0; y < h; y += 64) { c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(0, y, w, 3); }
    // grafite central
    c.save(); c.translate(w / 2, h * 0.55); c.rotate(-0.05);
    for (let k = 0; k < 30; k++) { c.fillStyle = ['#ff3d8b', '#3dd8ff', '#ffd23f', '#7a2cff'][k % 4]; c.globalAlpha = 0.5; c.beginPath(); c.arc((Math.random() - 0.5) * 900, (Math.random() - 0.5) * 220, 20 + Math.random() * 60, 0, Math.PI * 2); c.fill(); }
    c.globalAlpha = 1; c.font = '900 180px Arial Black, Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 22; c.strokeStyle = '#111'; c.strokeText('RESENHA', 0, 0);
    const gr = c.createLinearGradient(-400, 0, 400, 0); gr.addColorStop(0, '#ff3d8b'); gr.addColorStop(0.5, '#ffd23f'); gr.addColorStop(1, '#3dd8ff');
    c.fillStyle = gr; c.fillText('RESENHA', 0, 0); c.restore();
    c.fillStyle = '#1d3a8a'; c.font = 'bold 40px Arial'; c.fillText('E.E. PROFESSOR RF', 120, 70);
  });
  const parede = new THREE.Mesh(new THREE.PlaneGeometry(40, 10), new THREE.MeshStandardMaterial({ map: grafite, roughness: 0.95 }));
  parede.position.set(0, 5, -9); g.add(parede);
  // janelas do prédio acima
  const predio = new THREE.Mesh(new THREE.BoxGeometry(40, 5, 3), new THREE.MeshStandardMaterial({ map: fachada('#d8cfb8', 0.25, '#9fd4ff'), roughness: 0.9 }));
  predio.material.map.wrapS = predio.material.map.wrapT = THREE.RepeatWrapping; predio.material.map.repeat.set(12, 1.2);
  predio.position.set(0, 12.5, -10.5); g.add(predio);

  // refletores
  const lampada = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const s of [-1, 1]) {
    caixa(g, 0.25, 10, 0.25, metal, s * 11, 5, -4.5);
    for (let k = 0; k < 4; k++) caixa(g, 0.45, 0.35, 0.12, lampada, s * 11 + (k % 2 ? 0.25 : -0.25) - s * 0.3, 9.8 + (k > 1 ? 0.4 : 0), -4.3);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(64, 64, (c, w) => { const gr = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(160,190,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, w); }), blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.set(4, 4, 1); halo.position.set(s * 10.8, 10, -4.1); g.add(halo);
    const luz = new THREE.PointLight(0xdde8ff, 30, 20); luz.position.set(s * 8, 7, -2); g.add(luz);
  }
  // estrelas
  const est = []; for (let i = 0; i < 400; i++) est.push((Math.random() - 0.5) * 140, 16 + Math.random() * 40, -30 - Math.random() * 30);
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(est, 3));
  g.add(new THREE.Points(ge, new THREE.PointsMaterial({ color: 0xffffff, size: 0.18, fog: false })));
  // bola de futsal parada num canto
  const bola = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshStandardMaterial({ map: tex(128, 64, (c, w, h) => { c.fillStyle = '#f5f5f5'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b2a8a';
    for (let i = 0; i < 10; i++) { c.beginPath(); c.arc(Math.random() * w, Math.random() * h, 8, 0, Math.PI * 2); c.fill(); } }), roughness: 0.6 }));
  bola.position.set(-7.6, 0.2, -2.6); bola.castShadow = true; g.add(bola);
  return null;
}

export const MAPAS_EXTRAS = [
  { id: 'laje', nome: 'Laje da Resenha', desc: 'Fim de tarde na laje, com varal de lâmpadas, caixas d\'água e churrasco rolando.', criar: criarLaje },
  { id: 'praia', nome: 'Praia ao Pôr do Sol', desc: 'Areia, coqueiros, quiosque de água de coco e o sol se pondo no mar.', criar: criarPraia },
  { id: 'quadra', nome: 'Quadra da Escola', desc: 'Quadra de futsal à noite, com refletores, alambrado e grafite na parede.', criar: criarQuadra },
];
