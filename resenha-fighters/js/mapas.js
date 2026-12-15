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


// ---------------------------------------------------------------- utilidades dos mapas novos
function placa(texto, { fundo = '#fff', cor = '#111', w = 512, h = 128, fonte = 72, borda = null } = {}) {
  return tex(w, h, (c) => {
    c.fillStyle = fundo; c.fillRect(0, 0, w, h);
    if (borda) { c.strokeStyle = borda; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10); }
    let f = fonte;
    do { c.font = `900 ${f}px Arial Black, Arial`; f -= 4; } while (c.measureText(texto).width > w * 0.9 && f > 10);
    c.fillStyle = cor; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(texto, w / 2, h / 2 + 4);
  });
}
function painel(g, textura, w, h, x, y, z, basico = false, rotY = 0) {
  const mat = basico ? new THREE.MeshBasicMaterial({ map: textura }) : new THREE.MeshStandardMaterial({ map: textura, roughness: 0.8 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z); m.rotation.y = rotY; g.add(m); return m;
}
function brilho(cor = 'rgba(255,255,255,1)', fim = 'rgba(255,255,255,0)') {
  return tex(64, 64, (c, w) => { const gr = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, cor); gr.addColorStop(1, fim); c.fillStyle = gr; c.fillRect(0, 0, w, w); });
}
function arvore(g, x, z, h, cor = 0x2f6a2a) {
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, h * 0.55, 7), padrao(0x5a3d22)); t.position.set(x, h * 0.27, z); t.castShadow = true; g.add(t);
  const folha = padrao(cor, 0.9);
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(h * (0.2 + Math.random() * 0.1), 1), folha);
    c.position.set(x + (Math.random() - 0.5) * h * 0.35, h * (0.6 + Math.random() * 0.22), z + (Math.random() - 0.5) * h * 0.2); c.castShadow = true; g.add(c);
  }
}
const madeiraMat = () => padrao(0x9a6a3c, 0.9);

// ---------------------------------------------------------------- Feira de Domingo
function criarFeira(g, { toque }) {
  g.userData.fundo = ceu(['#2f7fd0', '#6fb6ee', '#bfe2fb', '#fff1d2']);
  g.userData.neblina = new THREE.Fog(0xcfe4f2, 30, 85);
  g.add(new THREE.HemisphereLight(0xffffff, 0x8a7050, 1.2));
  sol(g, 0xfff0d0, 2.8, [6, 12, 7], toque);
  chao(g, tex(1024, 512, (c, w, h) => {
    c.fillStyle = '#55575c'; c.fillRect(0, 0, w, h);
    ruido(c, w, h, 14000, () => (Math.random() < 0.5 ? '#3d3f44' : '#74767b'), 2, 0.45);
    c.fillStyle = 'rgba(240,200,40,.55)'; for (let x = 20; x < w; x += 120) c.fillRect(x, h * 0.62, 60, 8);
    for (let i = 0; i < 70; i++) { // papel, folha de alface e tomate amassado no chão
      c.fillStyle = ['#e8e2c8', '#7aa83a', '#d9534f', '#f0a030'][i % 4]; c.globalAlpha = 0.6;
      c.save(); c.translate(Math.random() * w, Math.random() * h); c.rotate(Math.random() * 3); c.fillRect(-5, -3, 10, 6); c.restore();
    }
    c.globalAlpha = 1;
    c.fillStyle = '#2a2b2e'; c.beginPath(); c.arc(w * 0.8, h * 0.3, 22, 0, Math.PI * 2); c.fill();
  }));
  caixa(g, 44, 0.18, 3, padrao(0xa9a296, 0.95), 0, 0.09, -8.6); // calçada
  const listras = [['#d62f2f', '#f4f4f4'], ['#2f6fd6', '#f4f4f4'], ['#f2c14e', '#e0602a'], ['#3aa45a', '#f4f4f4'], ['#ff7ab0', '#ffffff']];
  const poste = padrao(0x9aa0a8, 0.4, { metalness: 0.7 });
  const madeira = madeiraMat();
  const lonas = [];
  const frutas = [
    { geo: new THREE.SphereGeometry(0.09, 8, 6), cor: 0xff8a1a },
    { geo: new THREE.SphereGeometry(0.085, 8, 6), cor: 0xd61f2a },
    { geo: new THREE.CapsuleGeometry(0.035, 0.16, 3, 6), cor: 0xf5d63a, deitada: true },
    { geo: new THREE.SphereGeometry(0.075, 8, 6), cor: 0x7ab83a },
  ];
  const posFrutas = frutas.map(() => []);
  const precos = ['R$ 5', '3 POR 10', 'R$ 2', 'BARATO!', 'R$ 8', 'OLHA A FRUTA'];
  let k = 0;
  for (let x = -12.6; x <= 12.6; x += 3.6, k++) {
    const z = -4.6;
    const b = new THREE.Group(); b.position.set(x, 0, z); g.add(b);
    caixa(b, 3.0, 0.08, 1.3, madeira, 0, 0.9, 0, true);
    caixa(b, 3.0, 0.8, 0.05, padrao(0x6a4a2a, 0.9), 0, 0.45, 0.6);
    for (const [a, c] of [[-1.45, -0.6], [1.45, -0.6], [-1.45, 0.6], [1.45, 0.6]]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.5, 6), poste); p.position.set(a, 1.25, c); b.add(p);
    }
    const [c1, c2] = listras[k % listras.length];
    const lona = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.8), new THREE.MeshStandardMaterial({
      map: tex(256, 64, (cc, w, h) => { for (let i = 0; i < 8; i++) { cc.fillStyle = i % 2 ? c1 : c2; cc.fillRect(i * w / 8, 0, w / 8, h); } }), roughness: 0.8, side: THREE.DoubleSide }));
    lona.rotation.x = -Math.PI / 2 + 0.25; lona.position.set(0, 2.55, 0.05); lona.castShadow = true; b.add(lona); lonas.push(lona);
    for (let i = 0; i < 4; i++) {
      const cx = -1.1 + i * 0.72;
      caixa(b, 0.6, 0.22, 0.45, madeira, cx, 1.05, 0.1, true);
      const tipo = (i + k) % frutas.length;
      for (let n = 0; n < 9; n++) posFrutas[tipo].push(x + cx + (n % 3 - 1) * 0.16, 1.2 + Math.random() * 0.04, z + 0.1 + (Math.floor(n / 3) - 1) * 0.12);
    }
    painel(b, placa(precos[k % precos.length], { fundo: '#fffbe8', cor: '#c41a1a', w: 256, h: 128, fonte: 64 }), 0.55, 0.28, 0.9, 1.45, 0.42);
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), um = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  frutas.forEach((f, i) => {
    const pos = posFrutas[i], n = pos.length / 3;
    const im = new THREE.InstancedMesh(f.geo, padrao(f.cor, 0.5), n);
    for (let j = 0; j < n; j++) {
      e.set(f.deitada ? Math.PI / 2 : 0, Math.random() * 3, f.deitada ? 0.3 : 0); q.setFromEuler(e);
      p.set(pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]); m4.compose(p, q, um); im.setMatrixAt(j, m4);
    }
    im.castShadow = true; g.add(im);
  });
  // prédios com lojinhas
  const cores = ['#e8d6b0', '#9ec7d9', '#f0a868', '#d98a9a', '#c9d98a', '#f2e2c4'];
  const nomes = ['PADARIA', 'FARMÁCIA', 'BAZAR', 'AÇOUGUE', 'LOTÉRICA', 'SALÃO', 'PASTELARIA'];
  let i = 0;
  for (let x = -24; x < 24; i++) {
    const w = 4 + Math.random() * 2.5, h = 6 + Math.random() * 5;
    const m = caixa(g, w, h, 4, new THREE.MeshStandardMaterial({ map: fachada(cores[i % cores.length], 0.1, '#bfe2ff'), roughness: 0.9 }), x + w / 2, h / 2, -12);
    m.material.map.wrapS = m.material.map.wrapT = THREE.RepeatWrapping; m.material.map.repeat.set(w / 2.5, h / 4.5);
    painel(g, placa(nomes[i % nomes.length], { fundo: ['#c41a1a', '#1d6fd6', '#2a9a4a', '#f2a000'][i % 4], cor: '#fff', w: 512, h: 96, fonte: 60 }), Math.min(3.4, w - 0.4), 0.6, x + w / 2, 2.6, -9.95);
    x += w + 0.15;
  }
  for (const s of [-1, 1]) for (let n = 0; n < 3; n++) caixa(g, 0.6, 0.4, 0.45, madeira, s * (8.4 + (n % 2) * 0.55), 0.2 + Math.floor(n / 2) * 0.4, -2.2, true);
  return (dt, t) => { lonas.forEach((l, j) => { l.rotation.x = -Math.PI / 2 + 0.25 + Math.sin(t * 2.2 + j) * 0.03; }); };
}

// ---------------------------------------------------------------- Posto 24 Horas
function criarPosto(g, { toque }) {
  g.userData.fundo = ceu(['#02030a', '#070b1e', '#121a3a', '#2a2550']);
  g.userData.neblina = new THREE.Fog(0x0e1228, 24, 70);
  g.add(new THREE.HemisphereLight(0x8090ff, 0x101018, 0.6));
  sol(g, 0xdfe8ff, 1.3, [3, 14, 8], toque);
  chao(g, tex(1024, 512, (c, w, h) => {
    c.fillStyle = '#8f9196'; c.fillRect(0, 0, w, h);
    ruido(c, w, h, 12000, () => (Math.random() < 0.5 ? '#77797e' : '#a6a8ad'), 2, 0.4);
    c.strokeStyle = 'rgba(40,40,45,.5)'; c.lineWidth = 3;
    for (let x = 0; x < w; x += 96) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let y = 0; y < h; y += 96) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    for (let i = 0; i < 12; i++) { // manchas de óleo
      const gr = c.createRadialGradient(0, 0, 0, 0, 0, 30 + Math.random() * 40);
      gr.addColorStop(0, 'rgba(10,10,15,.45)'); gr.addColorStop(1, 'rgba(10,10,15,0)');
      c.save(); c.translate(Math.random() * w, Math.random() * h * 0.6); c.scale(1.6, 1); c.fillStyle = gr; c.fillRect(-80, -80, 160, 160); c.restore();
    }
    c.fillStyle = 'rgba(255,220,0,.8)'; c.fillRect(0, h * 0.18, w, 10);
  }));
  const branco = padrao(0xe8e8ec, 0.5);
  caixa(g, 22, 0.7, 7, branco, 0, 5.6, -3.4);
  const faixa = tex(1024, 64, (c, w, h) => {
    c.fillStyle = '#d61f2a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd23f'; c.fillRect(0, h * 0.72, w, h * 0.28);
    c.fillStyle = '#fff'; c.font = 'italic 900 38px Arial Black, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let x = 0; x < w; x += 512) c.fillText('POSTO RF', x + 256, h * 0.38);
  });
  painel(g, faixa, 22, 0.72, 0, 5.6, 0.12, true);
  const luzMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let x = -9; x <= 9; x += 3) for (const z of [-1.5, -4.5]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.5), luzMat); l.rotation.x = Math.PI / 2; l.position.set(x, 5.24, z); g.add(l); }
  for (const x of [-6, 0, 6]) { const l = new THREE.PointLight(0xf0f4ff, 30, 14); l.position.set(x, 4.8, -1.2); g.add(l); }
  const coluna = padrao(0xd61f2a, 0.5);
  for (const x of [-8, 8]) caixa(g, 0.5, 5.3, 0.5, coluna, x, 2.65, -3.4, true);
  for (const x of [-4.2, 4.2]) {
    caixa(g, 3.2, 0.25, 1.1, padrao(0xc9c9cc, 0.8), x, 0.12, -3.6, true);
    caixa(g, 0.3, 0.6, 0.3, padrao(0xffd23f, 0.6), x - 1.45, 0.55, -3.6, true);
    for (const dx of [-0.6, 0.6]) {
      caixa(g, 0.8, 1.8, 0.55, padrao(0xf2f2f2, 0.4), x + dx, 1.15, -3.6, true);
      painel(g, tex(128, 192, (c, w) => {
        c.fillStyle = '#d61f2a'; c.fillRect(0, 0, w, 40); c.fillStyle = '#fff'; c.font = 'bold 20px Arial'; c.textAlign = 'center'; c.fillText(dx < 0 ? 'GASOLINA' : 'ETANOL', w / 2, 28);
        c.fillStyle = '#111'; c.fillRect(14, 54, w - 28, 50); c.fillStyle = '#7dff7a'; c.font = 'bold 30px monospace'; c.fillText(dx < 0 ? '5,89' : '4,29', w / 2, 90);
        c.fillStyle = '#444'; c.fillRect(20, 120, w - 40, 50);
      }), 0.72, 1.08, x + dx, 1.4, -3.31, true);
      const mangueira = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 16, Math.PI * 1.2), padrao(0x111111, 0.6));
      mangueira.position.set(x + dx + 0.42, 1.2, -3.55); mangueira.rotation.z = -1.6; g.add(mangueira);
    }
  }
  // conveniência ao fundo
  caixa(g, 14, 4, 5, padrao(0xdcdcdc, 0.8), 0, 2, -12.5);
  painel(g, tex(1024, 256, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#bfe8ff'); gr.addColorStop(1, '#fff6d8'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { c.fillStyle = ['#d61f2a', '#2f6fd6', '#ffd23f', '#3aa45a'][i % 4]; c.fillRect(30 + (i % 20) * 48, 60 + Math.floor(i / 20) * 80, 30, 50); }
    c.fillStyle = 'rgba(40,60,90,.55)'; for (let x = 0; x < w; x += 128) c.fillRect(x, 0, 6, h);
  }), 12, 2.6, 0, 1.5, -9.98, true);
  const letreiro = painel(g, placa('CONVENIÊNCIA 24H', { fundo: '#101018', cor: '#3dd8ff', w: 1024, h: 128, fonte: 84 }), 9, 1.1, 0, 3.4, -9.97, true);
  caixa(g, 0.4, 6, 0.4, padrao(0x333338, 0.5), 11, 3, -6);
  painel(g, tex(256, 384, (c, w, h) => {
    c.fillStyle = '#d61f2a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = 'italic 900 48px Arial Black, Arial'; c.textAlign = 'center'; c.fillText('RF', w / 2, 60);
    c.fillStyle = '#111'; c.fillRect(16, 90, w - 32, h - 110); c.fillStyle = '#ffd23f'; c.font = 'bold 40px monospace';
    ['G 5,89', 'E 4,29', 'D 6,05'].forEach((s, i) => c.fillText(s, w / 2, 160 + i * 80));
  }), 2, 3, 11, 6.5, -5.78, true);
  // rua com carros passando
  caixa(g, 140, 0.05, 6, padrao(0x2a2a2e, 0.9), 0, 0.02, -19);
  const farol = brilho();
  const carros = [];
  for (let n = 0; n < 3; n++) {
    const c = new THREE.Group();
    const corpo = new THREE.Mesh(new THREE.BoxGeometry(4, 1.1, 1.8), padrao([0x2a4a8a, 0xb02a2a, 0xdddddd][n], 0.4, { metalness: 0.5 })); corpo.position.y = 0.75; c.add(corpo);
    const cabine = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 1.7), padrao(0x111a28, 0.2)); cabine.position.set(-0.2, 1.6, 0); c.add(cabine);
    for (const dz of [-0.6, 0.6]) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: farol, color: 0xfff2c0, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(1.4); s.position.set(2.05, 0.8, dz); c.add(s);
      const r = new THREE.Sprite(new THREE.SpriteMaterial({ map: farol, color: 0xff2020, blending: THREE.AdditiveBlending, depthWrite: false })); r.scale.setScalar(0.6); r.position.set(-2.05, 0.8, dz); c.add(r);
    }
    const v = (n % 2 ? -1 : 1) * (9 + n * 2);
    c.position.set(-40 + n * 30, 0, -17.6 - (n % 2) * 2.4); c.userData.v = v; if (v < 0) c.rotation.y = Math.PI;
    g.add(c); carros.push(c);
  }
  return (dt, t) => {
    for (const c of carros) { c.position.x += c.userData.v * dt; if (c.position.x > 65) c.position.x = -65; if (c.position.x < -65) c.position.x = 65; }
    letreiro.material.color.setScalar(Math.sin(t * 13) > 0.96 ? 0.35 : 1); // falha de vez em quando
  };
}

// ---------------------------------------------------------------- Estação do Metrô
function criarMetro(g, { toque }) {
  g.userData.fundo = ceu(['#0b0d12', '#151922', '#1d222c']);
  g.userData.neblina = new THREE.Fog(0x161a22, 22, 60);
  g.add(new THREE.HemisphereLight(0xe8f0ff, 0x2a2a30, 0.9));
  sol(g, 0xf2f6ff, 1.6, [2, 10, 6], toque);
  const piso = tex(1024, 320, (c, w, h) => {
    c.fillStyle = '#b9b6ae'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) for (let y = 0; y < h; y += 64) { c.fillStyle = Math.random() < 0.5 ? '#aeaba3' : '#c3c0b8'; c.fillRect(x + 2, y + 2, 60, 60); }
    ruido(c, w, h, 5000, () => '#000', 2, 0.12);
    c.fillStyle = '#f2c414'; c.fillRect(0, 0, w, 26);
    c.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 4; x < w; x += 12) for (let y = 4; y < 24; y += 10) c.fillRect(x, y, 4, 4);
  });
  const plat = new THREE.Mesh(new THREE.PlaneGeometry(34, 10), new THREE.MeshStandardMaterial({ map: piso, roughness: 0.6 }));
  plat.rotation.x = -Math.PI / 2; plat.position.z = 2.2; plat.receiveShadow = true; g.add(plat);
  caixa(g, 34, 1.3, 0.3, padrao(0x6a6a70, 0.8), 0, -0.65, -2.95);
  caixa(g, 140, 0.1, 6, padrao(0x2a2622, 1), 0, -1.35, -6);
  const trilho = padrao(0x9a9ca4, 0.3, { metalness: 0.9 });
  for (const z of [-4.6, -6.2]) caixa(g, 140, 0.12, 0.1, trilho, 0, -1.22, z);
  const dormente = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 0.08, 2.4), padrao(0x4a3a2a, 1), 100);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 100; i++) { m4.makeTranslation(-60 + i * 1.2, -1.28, -5.4); dormente.setMatrixAt(i, m4); }
  g.add(dormente);
  const azulejo = tex(512, 512, (c, w, h) => {
    c.fillStyle = '#8a867c'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) for (let y = 0; y < h; y += 32) { c.fillStyle = Math.random() < 0.1 ? '#a8a294' : '#bdb8aa'; c.fillRect(x + 1, y + 1, 30, 30); }
    c.fillStyle = '#1f6fb0'; c.fillRect(0, h * 0.58, w, 30);
  }, true);
  azulejo.repeat.set(12, 1.6);
  const parede = new THREE.Mesh(new THREE.PlaneGeometry(80, 9), new THREE.MeshStandardMaterial({ map: azulejo, roughness: 0.5 }));
  parede.position.set(0, 3.1, -8.4); g.add(parede);
  for (const x of [-13, 0, 13]) painel(g, placa('ESTAÇÃO RESENHA', { fundo: '#1f6fb0', cor: '#fff', w: 1024, h: 128, fonte: 80 }), 7, 0.9, x, 4.1, -8.35);
  const cartazes = [['PASTEL DA FEIRA', '#ffd23f', '#c41a1a'], ['RF ENERGÉTICO', '#7a2cff', '#ffffff'], ['CURSO DE JUDÔ', '#3aa45a', '#ffffff'], ['ÁGUA DE COCO', '#ff7a1a', '#111111']];
  cartazes.forEach(([txt, fundo, cor], i) => painel(g, tex(256, 360, (c, w, h) => {
    c.fillStyle = fundo; c.fillRect(0, 0, w, h); c.fillStyle = cor; c.font = '900 40px Arial Black, Arial'; c.textAlign = 'center';
    txt.split(' ').forEach((p, k) => c.fillText(p, w / 2, 100 + k * 64)); c.strokeStyle = '#111'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10);
  }), 1.6, 2.2, -16.5 + i * 11, 1.8, -8.33));
  caixa(g, 80, 0.3, 14, padrao(0x3a3d44, 0.9), 0, 6.2, -2);
  const fluor = new THREE.MeshBasicMaterial({ color: 0xf4f8ff });
  for (let x = -16; x <= 16; x += 4) for (const z of [-1, -5]) caixa(g, 2.2, 0.08, 0.18, fluor, x, 6.0, z);
  for (const x of [-6, 0, 6]) { const l = new THREE.PointLight(0xeef4ff, 22, 12); l.position.set(x, 5.2, -0.5); g.add(l); }
  for (const s of [-1, 1]) {
    caixa(g, 0.8, 6.2, 0.8, padrao(0xd8d2c4, 0.6), s * 9, 3.1, -1.5, true);
    caixa(g, 2, 0.08, 0.5, padrao(0x8a5a2a, 0.7), s * 11.5, 0.5, -2, true);
    for (const dx of [-0.8, 0.8]) caixa(g, 0.08, 0.5, 0.4, padrao(0x555560, 0.5), s * 11.5 + dx, 0.25, -2, true);
  }
  const janela = tex(512, 128, (c, w, h) => {
    c.fillStyle = '#c9ccd2'; c.fillRect(0, 0, w, h); c.fillStyle = '#d61f2a'; c.fillRect(0, h * 0.8, w, 10);
    for (let x = 20; x < w - 40; x += 80) { c.fillStyle = '#fff6d0'; c.fillRect(x, 22, 56, 50); }
    c.fillStyle = '#333'; c.fillRect(w * 0.45, 18, 40, h - 30);
  });
  const matVagao = new THREE.MeshStandardMaterial({ map: janela, roughness: 0.4, metalness: 0.4, emissive: 0x444030, emissiveMap: janela });
  const trem = new THREE.Group();
  for (let n = 0; n < 4; n++) { const v = new THREE.Mesh(new THREE.BoxGeometry(17.5, 3.1, 2.8), matVagao); v.position.set(n * 18, 0.35, 0); trem.add(v); }
  trem.position.set(-200, 0, -5.4); g.add(trem);
  let tt = 0;
  return (dt) => {
    tt += dt;
    const ciclo = tt % 14; // a cada 14 s um trem passa direto
    trem.visible = ciclo < 5.5;
    trem.position.x = -110 + ciclo * 40;
  };
}

// ---------------------------------------------------------------- Campo de Várzea
function criarVarzea(g, { toque }) {
  g.userData.fundo = ceu(['#3a2a6a', '#b0507a', '#ff8a5a', '#ffc46a', '#ffe0a0']);
  g.userData.neblina = new THREE.Fog(0xd88a6a, 28, 85);
  g.add(new THREE.HemisphereLight(0xffd0a0, 0x5a3a2a, 1.1));
  sol(g, 0xffa860, 2.4, [-9, 6, 5], toque);
  chao(g, tex(1024, 512, (c, w, h) => {
    c.fillStyle = '#b5784a'; c.fillRect(0, 0, w, h);
    ruido(c, w, h, 16000, () => (Math.random() < 0.5 ? '#8f5a34' : '#cf9a68'), 3, 0.45);
    for (let i = 0; i < 70; i++) { c.fillStyle = Math.random() < 0.5 ? '#5f8a3a' : '#7aa64a'; c.globalAlpha = 0.6; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 10 + Math.random() * 30, 4 + Math.random() * 10, 0, 0, Math.PI * 2); c.fill(); }
    c.globalAlpha = 0.8; c.strokeStyle = '#f0ece0'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke(); c.beginPath(); c.arc(w / 2, h / 2, 70, 0, Math.PI * 2); c.stroke();
    c.globalAlpha = 1;
  }), 50, 22, 0);
  const ferro = padrao(0xe8e8e8, 0.5, { metalness: 0.4 });
  for (const s of [-1, 1]) {
    const x = s * 10;
    caixa(g, 0.12, 2.2, 0.12, ferro, x, 1.1, -1.8, true); caixa(g, 0.12, 2.2, 0.12, ferro, x, 1.1, 1.8, true); caixa(g, 0.12, 0.12, 3.72, ferro, x, 2.2, 0, true);
  }
  const tabua = padrao(0x7a5a3a, 0.95);
  for (let x = -24; x <= 24; x += 1.5) caixa(g, 0.12, 1.4, 0.08, tabua, x, 0.7, -6);
  caixa(g, 48, 0.1, 0.06, tabua, 0, 1.1, -6); caixa(g, 48, 0.1, 0.06, tabua, 0, 0.4, -6);
  for (let x = -22; x < 22; x += 4 + Math.random() * 3) arvore(g, x, -8.5 - Math.random() * 3, 4 + Math.random() * 2.5, Math.random() < 0.5 ? 0x2f6a2a : 0x4a7a30);
  // morro com casinhas em degraus
  const terra = padrao(0x6a4a30, 1);
  const coresCasa = ['#e07a3a', '#f2c14e', '#5fa8d3', '#e8e1d9', '#c45b8a', '#8bc34a', '#d9534f', '#b5562c'];
  const matsCasa = coresCasa.map((c) => new THREE.MeshStandardMaterial({ map: fachada(c, 0.2), roughness: 0.9 }));
  for (let r = 0; r < 5; r++) {
    const z = -24 - r * 3, base = r * 2.2 - 0.5, larg = 60 - r * 9;
    caixa(g, larg, base + 1, 3, terra, -3, (base - 1) / 2, z);
    for (let x = -3 - larg / 2 + 1; x < -3 + larg / 2 - 1;) {
      const w = 2 + Math.random() * 1.8, h = 1.8 + Math.random() * 1.6;
      caixa(g, w, h, 2.2, matsCasa[Math.floor(Math.random() * matsCasa.length)], x + w / 2, base + h / 2, z);
      x += w + Math.random() * 0.6;
    }
  }
  for (const x of [-14, 0, 14]) caixa(g, 0.18, 8, 0.18, padrao(0x6a5a4a), x, 4, -12);
  const fio = new THREE.LineBasicMaterial({ color: 0x1a1414 });
  for (const dy of [7.6, 7.2]) {
    const pts = [];
    for (let k = 0; k <= 40; k++) { const x = -28 + k * 1.4; pts.push(new THREE.Vector3(x, dy - Math.abs(Math.sin((x + 28) / 14 * Math.PI)) * 0.5, -12)); }
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), fio));
  }
  // pipas balançando no céu
  const pipas = [];
  const corPipa = [[0xff3d8b, 0xffd23f], [0x3dd8ff, 0xffffff], [0x7a2cff, 0x3aa45a], [0xff7a1a, 0x1d3a8a], [0xffd23f, 0xd61f2a]];
  corPipa.forEach(([c1, c2], i) => {
    const p = new THREE.Group();
    for (const [lado, cor] of [[1, c1], [-1, c2]]) {
      const f = new THREE.Shape(); f.moveTo(0, 0.6); f.lineTo(lado * 0.45, 0); f.lineTo(0, -0.7); f.closePath();
      p.add(new THREE.Mesh(new THREE.ShapeGeometry(f), new THREE.MeshBasicMaterial({ color: cor, side: THREE.DoubleSide })));
    }
    const rabo = []; for (let k = 0; k < 10; k++) rabo.push(new THREE.Vector3(Math.sin(k * 0.8) * 0.15, -0.7 - k * 0.22, 0));
    p.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(rabo), new THREE.LineBasicMaterial({ color: 0xffffff })));
    p.position.set(-16 + i * 8, 9 + Math.random() * 4, -16 - (i % 3) * 3);
    g.add(p); pipas.push({ p, x: p.position.x, y: p.position.y, fase: Math.random() * 6 });
  });
  // pneu e isopor no canto
  const pneu = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.12, 8, 16), padrao(0x151515, 0.9)); pneu.rotation.x = Math.PI / 2; pneu.position.set(-8.6, 0.12, -2.8); g.add(pneu);
  caixa(g, 0.7, 0.45, 0.45, padrao(0x2f7bd6, 0.6), 8.6, 0.23, -2.6, true);
  return (dt, t) => {
    for (const k of pipas) {
      k.p.position.x = k.x + Math.sin(t * 0.7 + k.fase) * 1.2; k.p.position.y = k.y + Math.sin(t * 1.3 + k.fase) * 0.5;
      k.p.rotation.z = Math.sin(t * 1.7 + k.fase) * 0.3;
    }
  };
}

// ---------------------------------------------------------------- Arraial da Resenha (festa junina)
function criarJunina(g, { toque }) {
  g.userData.fundo = ceu(['#05041a', '#120c3a', '#2a1a5a', '#4a2a5a']);
  g.userData.neblina = new THREE.Fog(0x24163a, 24, 70);
  g.add(new THREE.HemisphereLight(0xffb070, 0x1a1020, 0.65));
  sol(g, 0xffc080, 1.4, [4, 10, 7], toque);
  chao(g, tex(1024, 512, (c, w, h) => {
    c.fillStyle = '#8a6440'; c.fillRect(0, 0, w, h);
    ruido(c, w, h, 15000, () => (Math.random() < 0.5 ? '#6a4a2e' : '#a8805a'), 3, 0.45);
    c.strokeStyle = 'rgba(230,200,110,.55)'; c.lineWidth = 2;
    for (let i = 0; i < 500; i++) { const x = Math.random() * w, y = Math.random() * h, a = Math.random() * 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); c.stroke(); }
  }));
  // bandeirinhas (retângulo com o bico recortado embaixo)
  const geoB = new THREE.BufferGeometry();
  geoB.setAttribute('position', new THREE.Float32BufferAttribute([-0.13, 0, 0, 0.13, 0, 0, 0.13, -0.3, 0, 0, -0.2, 0, -0.13, -0.3, 0], 3));
  geoB.setIndex([0, 3, 1, 1, 3, 2, 0, 4, 3]);
  const cordas = [[-10, 4.3, -1.8, 10, 4.3, -1.8], [-10, 4.7, -4.2, 10, 4.7, -4.2], [-10, 4.3, -1.8, 10, 4.7, -6.2], [-10, 4.7, -6.2, 10, 4.3, -1.8]];
  const coresB = [0xff3d3d, 0xffd23f, 0x3dd8ff, 0x3aa45a, 0xff7ab0, 0x7a2cff, 0xff8a1a];
  const bandeiras = [];
  for (const [x0, y0, z0, x1, y1, z1] of cordas) {
    const pts = [], n = 64;
    for (let k = 0; k <= n; k++) { const u = k / n; pts.push(new THREE.Vector3(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * 0.9, z0 + (z1 - z0) * u)); }
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x222222 })));
    for (let k = 1; k < n; k++) bandeiras.push({ p: pts[k], rotY: Math.atan2(-(z1 - z0), x1 - x0), fase: Math.random() * 6 });
  }
  const im = new THREE.InstancedMesh(geoB, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), bandeiras.length);
  bandeiras.forEach((b, i) => im.setColorAt(i, new THREE.Color(coresB[i % coresB.length])));
  g.add(im);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), um = new THREE.Vector3(1, 1, 1);
  const balancar = (t) => {
    bandeiras.forEach((b, i) => { e.set(Math.sin(t * 3 + b.fase) * 0.35, b.rotY, 0); q.setFromEuler(e); m4.compose(b.p, q, um); im.setMatrixAt(i, m4); });
    im.instanceMatrix.needsUpdate = true;
  };
  balancar(0);
  const madeira = madeiraMat();
  for (const s of [-1, 1]) for (const z of [-1.8, -4.2, -6.2]) caixa(g, 0.14, 5, 0.14, madeira, s * 10, 2.5, z, true);
  // barracas
  const chita = tex(256, 256, (c, w, h) => {
    c.fillStyle = '#d61f2a'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = 8 + Math.random() * 10;
      c.fillStyle = ['#ffd23f', '#3a8adf', '#ffffff', '#3aa45a'][i % 4];
      for (let p = 0; p < 5; p++) { c.beginPath(); c.arc(x + Math.cos(p * 1.26) * r * 0.7, y + Math.sin(p * 1.26) * r * 0.7, r * 0.5, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = '#1a1a1a'; c.beginPath(); c.arc(x, y, r * 0.25, 0, Math.PI * 2); c.fill();
    }
  });
  const barracas = [['PESCARIA', '#3d8bff'], ['QUENTÃO', '#d62f2f'], ['PIPOCA', '#ffb020'], ['CORREIO ELEGANTE', '#ff4a9b'], ['MILHO VERDE', '#3aa45a']];
  barracas.forEach(([nome, cor], i) => {
    const b = new THREE.Group(); b.position.set(-12 + i * 6, 0, -7.6); g.add(b);
    caixa(b, 4.4, 1.1, 1.0, padrao(0xc9a26a, 0.9), 0, 0.55, 0.5, true);
    caixa(b, 4.8, 0.18, 2.4, padrao(0xd8b25a, 1), 0, 2.9, 0.1, true);
    for (const dx of [-2.2, 2.2]) caixa(b, 0.12, 2.9, 0.12, madeira, dx, 1.45, 1.1);
    painel(b, placa(nome, { fundo: cor, cor: '#fff', w: 1024, h: 160, fonte: 96 }), 4.2, 0.62, 0, 2.45, 1.17, true);
    painel(b, chita, 4.4, 2.4, 0, 1.4, -0.9);
    const l = new THREE.PointLight(0xffb060, 8, 6); l.position.set(0, 2.2, 1.6); b.add(l);
  });
  // balões de papel pendurados
  const coresBalao = [0xff4040, 0xffd23f, 0x3dd8ff, 0xff7ab0, 0x7aff7a];
  for (let i = 0; i < 9; i++) {
    const bl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: coresBalao[i % coresBalao.length] }));
    bl.scale.y = 1.3; bl.position.set(-11 + i * 2.75, 3.9 + Math.sin(i) * 0.2, -6.4); g.add(bl);
  }
  // fogueira no canto
  const fog = new THREE.Group(); fog.position.set(6.0, 0, -4.4); g.add(fog);
  for (let i = 0; i < 7; i++) {
    const gira = new THREE.Group(); gira.rotation.y = i * Math.PI * 2 / 7;
    const lenha = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.5, 6), padrao(0x5a3a1e)); lenha.position.set(0.28, 0.6, 0); lenha.rotation.z = 0.45; lenha.castShadow = true;
    gira.add(lenha); fog.add(gira);
  }
  const chamas = [];
  for (const [cor, r, h, y] of [[0xff3a00, 0.5, 1.4, 0.75], [0xff8a00, 0.36, 1.1, 0.7], [0xffe060, 0.2, 0.7, 0.55]]) {
    const ch = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10, 1, true), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    ch.position.y = y; fog.add(ch); chamas.push(ch);
  }
  const luzFogo = new THREE.PointLight(0xff7a20, 30, 12); luzFogo.position.set(0, 1.4, 0.6); fog.add(luzFogo);
  const brasa = brilho('rgba(255,200,80,1)', 'rgba(255,80,0,0)');
  const faiscas = [];
  for (let i = 0; i < 16; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brasa, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(0.12);
    fog.add(s); faiscas.push({ s, t: Math.random() * 2, vx: (Math.random() - 0.5) * 0.4 });
  }
  const est = []; for (let i = 0; i < 400; i++) est.push((Math.random() - 0.5) * 140, 14 + Math.random() * 40, -30 - Math.random() * 30);
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(est, 3));
  g.add(new THREE.Points(ge, new THREE.PointsMaterial({ color: 0xffffff, size: 0.18, fog: false })));
  return (dt, t) => {
    balancar(t);
    chamas.forEach((c, i) => { c.scale.set(1 + Math.sin(t * 9 + i) * 0.08, 1 + Math.sin(t * 13 + i * 2) * 0.18, 1); c.rotation.y = t * (1 + i); });
    luzFogo.intensity = 26 + Math.sin(t * 17) * 5 + Math.sin(t * 7) * 4;
    for (const f of faiscas) {
      f.t += dt; const k = f.t % 2;
      f.s.position.set(Math.sin(f.t * 3) * 0.15 + f.vx * k, 0.8 + k * 1.6, 0);
      f.s.material.opacity = 1 - k / 2;
    }
  };
}

export const MAPAS_EXTRAS = [
  { id: 'laje', nome: 'Laje da Resenha', desc: 'Fim de tarde na laje, com varal de lâmpadas, caixas d\'água e churrasco rolando.', criar: criarLaje },
  { id: 'praia', nome: 'Praia ao Pôr do Sol', desc: 'Areia, coqueiros, quiosque de água de coco e o sol se pondo no mar.', criar: criarPraia },
  { id: 'quadra', nome: 'Quadra da Escola', desc: 'Quadra de futsal à noite, com refletores, alambrado e grafite na parede.', criar: criarQuadra },
  { id: 'feira', nome: 'Feira de Domingo', desc: 'Barracas de lona listrada, caixotes de fruta e o grito do feirante no meio da rua.', criar: criarFeira },
  { id: 'posto', nome: 'Posto 24 Horas', desc: 'Madrugada no posto: cobertura iluminada, bombas, conveniência aberta e carro passando na rua.', criar: criarPosto },
  { id: 'metro', nome: 'Estação do Metrô', desc: 'Plataforma de azulejo com faixa amarela, e o trem passando direto atrás da briga.', criar: criarMetro },
  { id: 'varzea', nome: 'Campo de Várzea', desc: 'Terrão no fim da tarde, com trave de ferro, pipas no céu e casinhas no morro.', criar: criarVarzea },
  { id: 'junina', nome: 'Arraial da Resenha', desc: 'Festa junina à noite: bandeirinhas, fogueira, balões e barraca de quentão.', criar: criarJunina },
];
