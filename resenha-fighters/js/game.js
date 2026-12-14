// Resenha Fighters — jogo de luta 2.5D de teste (Three.js r160).
import * as THREE from './lib/three.module.min.js';
import { GLTFLoader } from './lib/GLTFLoader.js';
import * as SkeletonUtils from './lib/SkeletonUtils.js';
import { MAPAS_EXTRAS } from './mapas.js';

const $ = (id) => document.getElementById(id);
const TOQUE = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const LIMITE = 6.4;          // metade da largura jogável da arena
const DIST_CORPO = 0.72;     // distância mínima entre os lutadores
const GRAVIDADE = 16;

// ---------------------------------------------------------------- Elenco
const ELENCO = [
  { nome: 'GUSTAVO', curto: 'GUSTAVO', assinatura: 'Gustavo', estilo: 'Lutador da resenha', magia: 'Laser Roxo e Verde', cor: null },
  { nome: 'MARCOS', curto: 'MARCOS', assinatura: 'Marcos', estilo: 'Velocista da resenha', magia: 'Perna de Cachorrinho de Bloco', cor: null, modelo: 'marcos' },
  { nome: 'PIETRO', curto: 'PIETRO', assinatura: 'Pietro', estilo: 'Feiticeiro da praia', magia: 'Faixa de Judô', cor: null, modelo: 'pietro' },
]
// Grade da seleção (3 colunas): número = lutador do ELENCO, 'aleatorio' = sorteia, null = vaga para novos lutadores.
const GRADE = [0, 1, 2, null, 'aleatorio', null
];

// ---------------------------------------------------------------- Renderizador e cena
const canvas = $('cena');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, TOQUE ? 1.6 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const cena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
const camPos = new THREE.Vector3(0, 3, 10), camAlvo = new THREE.Vector3(0, 1, 0);
const camPosDesejada = camPos.clone(), camAlvoDesejado = camAlvo.clone();
let tremor = 0;

function redimensionar() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', redimensionar);
redimensionar();

// ---------------------------------------------------------------- Texturas desenhadas
function texturaCanvas(w, h, desenhar, repetir) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  desenhar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repetir) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}

// A Arena de Teste monta tudo dentro do grupo recebido (o parâmetro 'cena' é o grupo do mapa).
function criarArena(cena) {
  cena.userData.fundo = texturaCanvas(4, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#05020c'); gr.addColorStop(0.45, '#1d0b35'); gr.addColorStop(0.75, '#5a1747'); gr.addColorStop(1, '#ff6a3d');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  cena.userData.neblina = new THREE.Fog(0x2a0f3a, 18, 46);

  cena.add(new THREE.HemisphereLight(0xb7a8ff, 0x2a1622, 1.1));
  const sol = new THREE.DirectionalLight(0xfff1de, 2.4);
  sol.position.set(3, 10, 7);
  sol.castShadow = true;
  sol.shadow.mapSize.set(TOQUE ? 1024 : 2048, TOQUE ? 1024 : 2048);
  Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 6, bottom: -6, near: 1, far: 30 });
  sol.shadow.bias = -0.0004;
  sol.shadow.normalBias = 0.02;
  cena.add(sol);
  const rosa = new THREE.PointLight(0xff3d8b, 40, 16); rosa.position.set(-6, 3.2, -1.5); cena.add(rosa);
  const ciano = new THREE.PointLight(0x3dd8ff, 40, 16); ciano.position.set(6, 3.2, -1.5); cena.add(ciano);
  const frente = new THREE.PointLight(0xffc98a, 18, 14); frente.position.set(0, 3, 5); cena.add(frente);

  // Chão da arena de teste: concreto, régua de metros e logo no centro.
  const PX = 64; // pixels por metro
  const chaoTex = texturaCanvas(30 * PX, 14 * PX, (g, w, h) => {
    g.fillStyle = '#2b2236'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const v = 30 + Math.random() * 30 | 0;
      g.fillStyle = `rgba(${v + 20},${v + 10},${v + 35},${Math.random() * 0.35})`;
      g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2 + Math.random() * 3);
    }
    const cx = w / 2, cz = h / 2;
    // tablado
    g.fillStyle = '#3a2c4d'; g.fillRect(cx - (LIMITE + 0.6) * PX, cz - 2.2 * PX, (LIMITE + 0.6) * 2 * PX, 4.4 * PX);
    g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 2;
    for (let m = -15; m <= 15; m++) { g.beginPath(); g.moveTo(cx + m * PX, 0); g.lineTo(cx + m * PX, h); g.stroke(); }
    for (let m = -7; m <= 7; m++) { g.beginPath(); g.moveTo(0, cz + m * PX); g.lineTo(w, cz + m * PX); g.stroke(); }
    // régua
    g.fillStyle = '#ffd23f'; g.font = `bold ${PX * 0.26}px Arial`; g.textAlign = 'center';
    for (let m = -6; m <= 6; m++) {
      g.fillRect(cx + m * PX - 2, cz + 1.55 * PX, 4, m % 2 ? PX * 0.18 : PX * 0.32);
      g.fillText(`${Math.abs(m)}m`, cx + m * PX, cz + 2.05 * PX);
    }
    // limites
    g.fillStyle = '#ff3d6e';
    g.fillRect(cx - LIMITE * PX - 5, cz - 2.2 * PX, 10, 4.4 * PX);
    g.fillRect(cx + LIMITE * PX - 5, cz - 2.2 * PX, 10, 4.4 * PX);
    // logo
    g.save(); g.translate(cx, cz); g.scale(1, 0.55);
    g.strokeStyle = '#ffd23f'; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 1.6 * PX, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#ff3d6e'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 1.35 * PX, 0, Math.PI * 2); g.stroke();
    g.restore();
    g.save(); g.translate(cx, cz); g.transform(1, 0, -0.25, 1, 0, 0);
    g.fillStyle = 'rgba(255,210,63,0.85)'; g.font = `900 ${PX * 0.95}px Arial Black, Arial`;
    g.textBaseline = 'middle'; g.fillText('RF', 0, 4); g.restore();
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.font = `900 ${PX * 0.42}px Arial Black, Arial`;
    g.fillText('ARENA DE TESTE', cx, cz - 1.75 * PX);
  });
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), new THREE.MeshStandardMaterial({ map: chaoTex, roughness: 0.85, metalness: 0.05 }));
  chao.rotation.x = -Math.PI / 2;
  chao.receiveShadow = true;
  cena.add(chao);

  // Mureta neon ao fundo e nas laterais
  const muretaMat = new THREE.MeshStandardMaterial({ color: 0x1b1226, roughness: 0.6 });
  const neonRosa = new THREE.MeshBasicMaterial({ color: 0xff3d8b });
  const neonCiano = new THREE.MeshBasicMaterial({ color: 0x3dd8ff });
  const mureta = new THREE.Mesh(new THREE.BoxGeometry(17, 0.9, 0.3), muretaMat); mureta.position.set(0, 0.45, -3.2); mureta.receiveShadow = true; cena.add(mureta);
  const faixa = new THREE.Mesh(new THREE.BoxGeometry(17, 0.06, 0.32), neonRosa); faixa.position.set(0, 0.92, -3.2); cena.add(faixa);
  for (const s of [-1, 1]) {
    const lat = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.9, 6), muretaMat); lat.position.set(s * 8.5, 0.45, -0.2); cena.add(lat);
    const f2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 6), s < 0 ? neonRosa : neonCiano); f2.position.set(s * 8.5, 0.92, -0.2); cena.add(f2);
    // postes de luz
    const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 6, 8), muretaMat); poste.position.set(s * 8.2, 3, -3.2); cena.add(poste);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 0.5), new THREE.MeshBasicMaterial({ color: 0xfff1c2 })); lamp.position.set(s * 7.9, 6, -3); cena.add(lamp);
  }

  // Letreiro
  const letreiro = texturaCanvas(1024, 256, (g, w, h) => {
    g.fillStyle = '#0d0618'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ff3d8b'; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = '#ff3d8b'; g.shadowBlur = 30;
    g.fillStyle = '#ffd23f'; g.font = '900 120px Arial Black, Arial'; g.fillText('RESENHA', w / 2, 100);
    g.shadowColor = '#3dd8ff'; g.fillStyle = '#e8fbff'; g.font = '900 64px Arial Black, Arial'; g.fillText('F I G H T E R S', w / 2, 196);
  });
  const placa = new THREE.Mesh(new THREE.PlaneGeometry(8, 2), new THREE.MeshBasicMaterial({ map: letreiro, fog: false }));
  placa.position.set(0, 4.6, -7); cena.add(placa);
  for (const s of [-1, 1]) {
    const pe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.6, 0.2), muretaMat); pe.position.set(s * 3.2, 1.8, -7.1); cena.add(pe);
  }

  // Prédios com janelas acesas
  const janelas = texturaCanvas(128, 256, (g, w, h) => {
    g.fillStyle = '#120a1e'; g.fillRect(0, 0, w, h);
    for (let y = 8; y < h; y += 20) for (let x = 8; x < w; x += 20) {
      const r = Math.random();
      g.fillStyle = r < 0.45 ? '#ffcf6b' : r < 0.55 ? '#7fd9ff' : '#24183a';
      g.fillRect(x, y, 10, 12);
    }
  }, true);
  const mats = [1, 2, 3].map((k) => {
    const t = janelas.clone(); t.needsUpdate = true; t.repeat.set(k, k * 1.5);
    return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.9 });
  });
  for (let i = 0; i < 26; i++) {
    const largura = 2 + Math.random() * 3, altura = 5 + Math.random() * 14;
    const p = new THREE.Mesh(new THREE.BoxGeometry(largura, altura, 3), mats[i % 3]);
    p.position.set(-26 + i * 2.1 + Math.random(), altura / 2, -14 - Math.random() * 8);
    cena.add(p);
  }

  // Estrelas
  const pts = new Float32Array(600 * 3);
  for (let i = 0; i < 600; i++) {
    pts[i * 3] = (Math.random() - 0.5) * 120; pts[i * 3 + 1] = 12 + Math.random() * 40; pts[i * 3 + 2] = -30 - Math.random() * 30;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  cena.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.18, fog: false })));
}

// ---------------------------------------------------------------- Mapas
const MAPAS = [
  { id: 'teste', nome: 'Arena de Teste', desc: 'Tablado neon no meio da cidade, com régua de metros no chão para medir o alcance dos golpes.', criar: (g) => { criarArena(g); return null; } },
  ...MAPAS_EXTRAS,
];
let mapaAtual = null;
function construirMapas() {
  for (const m of MAPAS) {
    m.grupo = new THREE.Group(); m.grupo.visible = false; cena.add(m.grupo);
    m.atualizar = m.criar(m.grupo, { toque: TOQUE });
  }
}
function ativarMapa(i) {
  for (const m of MAPAS) m.grupo.visible = false;
  mapaAtual = MAPAS[i];
  mapaAtual.grupo.visible = true;
  cena.background = mapaAtual.grupo.userData.fundo;
  cena.fog = mapaAtual.grupo.userData.neblina;
}
// Prévia de cada mapa: desenha a cena com a câmera de luta e copia para uma imagem.
const previas = [];
function gerarPrevias() {
  const c = document.createElement('canvas'); c.width = 640; c.height = 360;
  const g = c.getContext('2d');
  const antes = { pos: camera.position.clone(), asp: camera.aspect };
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  MAPAS.forEach((m, i) => {
    ativarMapa(i);
    if (m.atualizar) m.atualizar(0, 2);
    camera.position.set(0, 1.9, 7.2); camera.lookAt(0, 1.4, -1);
    renderer.render(cena, camera);
    const src = renderer.domElement, sw = src.width, sh = src.height;
    const k = Math.min(sw / 16, sh / 9), w = 16 * k, h = 9 * k;
    g.drawImage(src, (sw - w) / 2, (sh - h) / 2, w, h, 0, 0, c.width, c.height);
    previas[i] = c.toDataURL('image/jpeg', 0.85);
  });
  camera.position.copy(antes.pos); camera.aspect = antes.asp; camera.updateProjectionMatrix();
  ativarMapa(0);
}

// ---------------------------------------------------------------- Efeitos de impacto
const texBrilho = texturaCanvas(128, 128, (g, w) => {
  const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,240,180,0.9)'); gr.addColorStop(1, 'rgba(255,120,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, w);
});
const faiscas = [];
function faisca(pos, tipo) {
  const cor = tipo === 'defesa' ? 0x6ad1ff : tipo === 'forte' ? 0xff5a2b : 0xffd23f;
  let f = faiscas.find((x) => !x.vivo);
  if (!f) {
    const brilho = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrilho, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
    const anel = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 32), new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide }));
    const raios = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const r = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.5), anel.material);
      r.geometry.translate(0, 0.35, 0); r.rotation.z = (i / 7) * Math.PI * 2; raios.add(r);
    }
    f = { brilho, anel, raios }; brilho.renderOrder = anel.renderOrder = 10;
    cena.add(brilho, anel, raios); faiscas.push(f);
  }
  f.vivo = true; f.t = 0; f.dur = tipo === 'forte' ? 0.32 : 0.22; f.grande = tipo === 'forte' ? 1.35 : 1;
  f.anel.material.color.setHex(cor); f.brilho.material.color.setHex(cor);
  for (const o of [f.brilho, f.anel, f.raios]) { o.position.copy(pos); o.visible = true; }
  f.raios.rotation.z = Math.random() * 3;
}
function atualizarFaiscas(dt) {
  for (const f of faiscas) {
    if (!f.vivo) continue;
    f.t += dt;
    const k = f.t / f.dur;
    if (k >= 1) { f.vivo = false; f.brilho.visible = f.anel.visible = f.raios.visible = false; continue; }
    const s = f.grande * (0.3 + k * 0.9);
    f.brilho.scale.setScalar(f.grande * (0.8 - k * 0.4));
    f.brilho.material.opacity = 1 - k;
    f.anel.scale.setScalar(s * 0.32); f.anel.material.opacity = 1 - k;
    f.raios.scale.setScalar(s * 0.75);
    f.anel.quaternion.copy(camera.quaternion); f.raios.quaternion.copy(camera.quaternion);
    f.raios.rotateZ(f.t * 2);
  }
}

// Partículas soltas: chamas da voadora de fogo e rastro elétrico do flash.
const particulas = [];
function emitir(pos, { cor = 0xff7a1a, vida = 0.35, vx = 0, vy = 0.8, tam = 0.3, largura = 1 } = {}) {
  let p = particulas.find((x) => !x.vivo);
  if (!p) {
    p = { s: new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrilho, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })) };
    cena.add(p.s); particulas.push(p);
  }
  p.vivo = true; p.t = 0; p.vida = vida; p.vx = vx; p.vy = vy; p.tam = tam; p.largura = largura;
  p.s.material.color.setHex(cor); p.s.position.copy(pos); p.s.visible = true;
}
function atualizarParticulas(dt) {
  for (const p of particulas) {
    if (!p.vivo) continue;
    p.t += dt;
    const k = p.t / p.vida;
    if (k >= 1) { p.vivo = false; p.s.visible = false; continue; }
    p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt;
    const t = p.tam * (1 - k * 0.6);
    p.s.scale.set(t * p.largura, t, 1);
    p.s.material.opacity = 1 - k;
  }
}
// Raio elétrico em zigue-zague em volta do corpo (some rápido)
const raios = [];
function zigueZague(centro) {
  let r = raios.find((x) => !x.vivo);
  if (!r) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 3), 3));
    r = { l: new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xfff27a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })) };
    cena.add(r.l); raios.push(r);
  }
  const pos = r.l.geometry.attributes.position;
  let x = centro.x + (Math.random() - 0.5) * 0.8, y = 0.2 + Math.random() * 0.6;
  for (let i = 0; i < 8; i++) { pos.setXYZ(i, x, y, 0.3); x += (Math.random() - 0.5) * 0.35; y += 0.12 + Math.random() * 0.12; }
  pos.needsUpdate = true; r.l.geometry.computeBoundingSphere();
  r.vivo = true; r.t = 0; r.l.visible = true; r.l.material.opacity = 1;
}
function atualizarRaios(dt) {
  for (const r of raios) {
    if (!r.vivo) continue;
    r.t += dt; r.l.material.opacity = 1 - r.t / 0.12;
    if (r.t > 0.12) { r.vivo = false; r.l.visible = false; }
  }
}
function limparParticulas() {
  for (const r of raios) { r.vivo = false; r.l.visible = false; } for (const p of particulas) { p.vivo = false; p.s.visible = false; } }

// ---------------------------------------------------------------- Sons sintetizados
const Som = {
  ctx: null, ruido: null,
  ligar() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC();
    const b = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
    const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.ruido = b;
    this.mestre = this.ctx.createGain(); this.mestre.gain.value = 0.6; this.mestre.connect(this.ctx.destination);
  },
  ruidoF(dur, freq, q, vol, tipo = 'bandpass') {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.ruido;
    const f = c.createBiquadFilter(); f.type = tipo; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.mestre); s.start(t, Math.random() * 0.5); s.stop(t + dur);
    return f;
  },
  tom(f0, f1, dur, vol, tipo = 'sine') {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.mestre); o.start(t); o.stop(t + dur);
  },
  vento(grave) { const f = this.ruidoF(grave ? 0.22 : 0.16, grave ? 500 : 900, 1.2, 0.28); if (f) f.frequency.exponentialRampToValueAtTime(grave ? 1600 : 2600, this.ctx.currentTime + 0.14); },
  acerto(forte) { this.tom(forte ? 150 : 190, 45, forte ? 0.3 : 0.18, 0.9); this.ruidoF(forte ? 0.22 : 0.12, 1400, 0.7, forte ? 0.8 : 0.55); },
  defesa() { this.ruidoF(0.08, 3200, 3, 0.5); this.tom(900, 600, 0.06, 0.15, 'square'); },
  queda() { this.tom(90, 35, 0.35, 0.9); this.ruidoF(0.3, 400, 0.8, 0.5, 'lowpass'); },
  passo() { this.ruidoF(0.05, 250, 1, 0.12, 'lowpass'); },
  pulo() { this.ruidoF(0.12, 600, 1, 0.2); },
  anuncio(alto) { this.tom(alto ? 330 : 220, alto ? 660 : 440, 0.35, 0.25, 'sawtooth'); this.tom(alto ? 495 : 330, alto ? 990 : 660, 0.35, 0.12, 'square'); },
  cursor() { this.tom(880, 1100, 0.05, 0.12, 'square'); },
  confirma() { this.tom(440, 1320, 0.25, 0.25, 'sawtooth'); },
  arremesso() { this.tom(300, 1400, 0.35, 0.18, 'triangle'); this.ruidoF(0.3, 1200, 1, 0.2); },
  lata() { this.tom(1500, 900, 0.12, 0.25, 'square'); this.tom(2300, 1700, 0.18, 0.12, 'triangle'); this.ruidoF(0.15, 5000, 2, 0.4); },
  chicote() { this.ruidoF(0.18, 3000, 2, 0.3); this.tom(1200, 300, 0.15, 0.12, 'sawtooth'); },
  puxao() { this.tom(220, 120, 0.25, 0.25, 'square'); },
  borbulha() { for (let i = 0; i < 5; i++) setTimeout(() => this.tom(200 + Math.random() * 200, 500, 0.06, 0.12, 'sine'), i * 100); },
  estouro() { this.ruidoF(0.4, 400, 0.7, 0.5, 'lowpass'); this.tom(180, 50, 0.4, 0.35, 'square'); },
  onda() { this.ruidoF(1.2, 700, 0.5, 0.35, 'lowpass'); },
  splash() { this.ruidoF(0.35, 2500, 0.8, 0.4); },
  negado() { this.tom(160, 120, 0.12, 0.12, 'square'); },
  nivel(n) { [660, 880, 1320].slice(0, n).forEach((f, i) => setTimeout(() => this.tom(f, f * 1.5, 0.12, 0.15, 'triangle'), i * 90)); },
  elastico() { this.tom(180, 520, 0.35, 0.12, 'sawtooth'); },
  disparo() { this.tom(900, 160, 0.22, 0.22, 'triangle'); this.ruidoF(0.12, 2500, 1, 0.25); },
  latido() { this.tom(620, 340, 0.09, 0.25, 'square'); setTimeout(() => this.tom(680, 360, 0.1, 0.22, 'square'), 120); },
  flash() { this.tom(2200, 400, 0.5, 0.12, 'sawtooth'); this.ruidoF(1.6, 3000, 0.7, 0.18); },
  fogo() { this.ruidoF(0.9, 500, 0.6, 0.35, 'lowpass'); this.tom(140, 70, 0.6, 0.2, 'sawtooth'); },
  patinete() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    // buzina "bi-bi" e depois o zumbido do motor elétrico passando (sobe e desce)
    this.tom(880, 880, 0.09, 0.18, 'square'); setTimeout(() => this.tom(880, 880, 0.12, 0.18, 'square'), 140);
    const o = c.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(260, t + 0.2); o.frequency.linearRampToValueAtTime(720, t + 0.95); o.frequency.linearRampToValueAtTime(380, t + 1.8);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800;
    const g = c.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.9); g.gain.exponentialRampToValueAtTime(0.001, t + 1.9);
    o.connect(f); f.connect(g); g.connect(this.mestre); o.start(t + 0.2); o.stop(t + 1.95);
  },
  laser(dur) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(90, t); o.frequency.linearRampToValueAtTime(140, t + dur);
    const lfo = c.createOscillator(); lfo.frequency.value = 22; const lg = c.createGain(); lg.gain.value = 30; lfo.connect(lg); lg.connect(o.frequency);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400;
    const g = c.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.08);
    g.gain.setValueAtTime(0.35, t + dur - 0.15); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(f); f.connect(g); g.connect(this.mestre); o.start(t); lfo.start(t); o.stop(t + dur); lfo.stop(t + dur);
    this.tom(1800, 300, 0.4, 0.15, 'square');
  },
};

// ---------------------------------------------------------------- Controles
class Controle {
  constructor() { this.limpar(); this.firme = false; }
  eixo() { return (this.dir ? 1 : 0) - (this.esq ? 1 : 0); }
  apertar(d) { if (d < 0) { if (!this.esq) this.toques.push(-1); this.esq = true; } else { if (!this.dir) this.toques.push(1); this.dir = true; } }
  soltar(d) { if (d < 0) this.esq = false; else this.dir = false; }
  definirCima(v) { if (v && !this.cima) this.pulo = true; this.cima = v; }
  definirBaixo(v) { if (v && !this.baixo) this.baixos++; this.baixo = v; }
  limpar() {
    this.esq = this.dir = this.cima = this.baixo = false;
    this.soco = this.chute = this.magia = this.pulo = false;
    this.toques = []; this.baixos = 0;
  }
}
const controleJogador = new Controle();

// ---------------------------------------------------------------- Modelo e golpes
let gltf = null;
const props = { lata: null, patinete: null };
const MODELOS = {}; // gustavo / marcos: { cena, animacoes } // modelos 3D da lata e do patinete (carregam à parte)
const vTmp = new THREE.Vector3();
const suave = (k) => k * k * (3 - 2 * k);

// Tempos em segundos do clipe original. prox: para qual golpe o combo segue.
const ATAQUES = {
  jab:       { clipe: 'Left_Jab_from_Guard', vel: 1.6, impacto: 0.46, cadeia: 0.6, fim: 1.25, dano: 6, alcance: 1.55, empurra: 0.16, stun: 0.6, osso: 'E', avanco: 0.12, prox: { soco: 'direto', chute: 'espartano' } },
  direto:    { clipe: 'Right_Jab_from_Guard', vel: 1.6, impacto: 0.55, cadeia: 0.7, fim: 1.2, dano: 8, alcance: 1.4, empurra: 0.18, stun: 0.8, osso: 'D', avanco: 0.18, prox: { soco: 'upper', chute: 'giratorio' } },
  upper:     { clipe: 'Right_Uppercut_from_Guard', vel: 1.2, impacto: 0.6, fim: 0.98, dano: 14, alcance: 1.25, derruba: true, osso: 'D', avanco: 0.22 },
  espartano: { clipe: 'Spartan_Kick', vel: 1.45, inicio: 0.1, impacto: 0.56, fim: 1.25, dano: 11, alcance: 1.8, empurra: 1.1, stun: 0.55, osso: 'PD', avanco: 0 },
  varrido:   { clipe: 'Sweeping_Kick', vel: 1.7, inicio: 0.45, impacto: 1.27, fim: 2.05, dano: 10, alcance: 1.85, derruba: true, baixo: true, osso: 'PD', avanco: 0 },
  giratorio: { clipe: 'Lunge_Spin_Kick', vel: 1.5, inicio: 0.4, impacto: 1.2, fim: 1.6, dano: 16, alcance: 1.6, derruba: true, osso: 'PE', avanco: 0 },
  tapa:      { clipe: 'Left_Hook_from_Guard', vel: 1.25, impacto: 0.27, cadeia: 0.5, fim: 0.9, dano: 7, alcance: 1.4, empurra: 0.12, stun: 0.85, osso: 'E', avanco: 0.1, reacao: 'tapa', prox: { soco: 'direto', chute: 'espartano' } },
  gancho:    { clipe: 'Charged_Upward_Slash', vel: 1.35, inicio: 0.3, impacto: 1.07, fim: 2.45, dano: 18, alcance: 1.4, derruba: true, osso: 'D', avanco: 0.35 },
  voador:    { clipe: 'Rising_Flying_Kick', vel: 1.25, impacto: 0.42, fim: 1.45, dano: 15, alcance: 1.7, derruba: true, osso: 'PE', avanco: 0 },
};
const MAGIAS = {
  lata:  { clipe: 'mage_soell_cast_6', vel: 1.35, solta: 1.02, fim: 1.95 },
  laser: { clipe: 'mage_soell_cast_3', vel: 1.25, inicio: 0.15, liga: 0.95, desliga: 2.6, fim: 3.25 },
  // ▼ ▼ ◀ + MAGIA: aponta e o patinete elétrico vem por trás e atravessa o mapa
  patinete: { clipe: 'Jojo_pointing', vel: 1.2, chama: 0.5, fim: 2.3 },
  // Marcos: MAGIA = puxa a perna do cachorrinho de bloco das costas, estica como um arco e atira
  perna:      { clipe: 'Archery_Shot_1', vel: 1.35, pega: 0.3, troca: 0.6, mira: 0.95, fim: Infinity },
  // Marcos: ▼ ▼ + MAGIA = corre para frente e para trás feito um raio, numa área curta em volta dele
  flash:      { clipe: 'RunFast', vel: 2.4, loop: true, dur: 1.9, fim: Infinity },
  // Marcos: correndo + MAGIA = voadora pegando fogo, mais rápida, mais longa e mais forte
  voadorFogo: { clipe: 'Rising_Flying_Kick', vel: 1.15, fim: Infinity },
  // Pietro: nível 1 = lança a faixa de judô; se pega, amarra na cintura e puxa o oponente
  faixa:   { clipe: 'Charged_Spell_Cast_1', vel: 1.9, lanca: 2.3, fim: Infinity },
  // Pietro: nível 2 = conjura de baixo para cima e uma espinha gigante estoura embaixo do oponente
  espinha: { clipe: 'Charged_Spell_Cast', vel: 1.45, surge: 1.45, fim: 2.6 },
  // Pietro: nível 3 = no fim do movimento com a mão, solta uma onda do mar que deixa o oponente lento
  onda:    { clipe: 'Resenha_teste', vel: 1.25, solta: 2.5, fim: 3.2 },
};
const GOLPE_LATA = { dano: 13, stun: 0.75, empurra: 0.3, forte: true };
const GOLPE_LASER = { dano: 3, stun: 0.3, empurra: 0.04 };
// Barra de magia: cada golpe que acerta enche um pouco. 5 golpes = nível 1, +7 = nível 2, +7 = nível 3.
const NIVEIS = [5, 12, 19];
const ENERGIA_MAX = NIVEIS[2];
const CUSTO_NIVEL = { 1: 5, 2: 7, 3: 7 }; // usar um especial gasta o pedaço da barra do nível dele
// nível que cada especial pede
const NIVEL_MAGIA = { lata: 1, perna: 1, faixa: 1, patinete: 2, flash: 2, espinha: 2, laser: 3, voadorFogo: 3, onda: 3 };
const GOLPE_PATINETE = { dano: 16, stun: 0.8, empurra: 0.4, derruba: true };
const GOLPE_PERNA = { dano: 11, stun: 0.65, empurra: 0.35 };
const GOLPE_FLASH = { dano: 3, stun: 0.4, empurra: 0.02 };
const GOLPE_FLASH_FINAL = { dano: 5, empurra: 0.3, derruba: true };
const GOLPE_VOADOR_FOGO = { dano: 30, derruba: true, forte: true, empurra: 0.7 };
const GOLPE_FAIXA = { dano: 8, stun: 1.25, empurra: 0 };
const GOLPE_ESPINHA = { dano: 17, derruba: true, forte: true, empurra: 0.3 };
const GOLPE_ONDA = { dano: 22, derruba: true, forte: true, empurra: 0.6 };
// Todos os golpes e magias um pouco mais rápidos.
const RAPIDEZ = 1.15;
for (const a of Object.values(ATAQUES)) a.vel *= RAPIDEZ;
for (const m of Object.values(MAGIAS)) m.vel *= RAPIDEZ;

// Entradas na arena (caminhadas e dança). vel: metros por segundo da caminhada; raiz: a própria animação anda.
const ENTRADAS = [
  { clipe: 'Proud_Strut', vel: 0.72, dur: 2.6, animVel: 1.15 },
  { clipe: 'Skip_Forward', vel: 1.56, dur: 2.2, animVel: 1 },
  { clipe: 'Texting_Walk', vel: 1.33, dur: 2.4, animVel: 1 },
  { clipe: 'Step_Hip_Hop_Dance', raiz: true, dur: 2.5, animVel: 1 },
];
const DANCAS = ['FunnyDancing_01', 'FunnyDancing_02', 'Hip_Hop_Dance_1', 'Hip_Hop_Dance_2', 'Step_Hip_Hop_Dance', 'Superlove_Pop_Dance'];

// Animações que andam sozinhas: o avanço do quadril vira deslocamento do lutador.
const RAIZ = {};
function prepararClipes(clipes) {
  for (const c of clipes) {
    if (!['Knock_Down', 'Lunge_Spin_Kick', 'Rising_Flying_Kick', 'Step_Hip_Hop_Dance', 'Hip_Hop_Dance_2'].includes(c.name)) continue;
    const tr = c.tracks.find((t) => t.name.endsWith('Hips.position'));
    if (!tr) continue;
    const n = tr.times.length, z = new Float32Array(n), z0 = tr.values[2];
    for (let i = 0; i < n; i++) { z[i] = tr.values[i * 3 + 2] - z0; tr.values[i * 3 + 2] = -0.04; }
    RAIZ[c.name] = { t: tr.times, z };
  }
}
function amostraRaiz(r, t) {
  const ts = r.t;
  if (t <= ts[0]) return r.z[0];
  if (t >= ts[ts.length - 1]) return r.z[ts.length - 1];
  let a = 0, b = ts.length - 1;
  while (b - a > 1) { const m = (a + b) >> 1; if (ts[m] <= t) a = m; else b = m; }
  const k = (t - ts[a]) / (ts[b] - ts[a]);
  return r.z[a] + (r.z[b] - r.z[a]) * k;
}

const LIVRES = new Set(['idle', 'andar', 'correr', 'agachado']);

class Lutador {
  constructor(indice) {
    this.indice = indice;
    this.ficha = ELENCO[indice];
    this.raiz = new THREE.Group();
    this.vira = new THREE.Group(); this.raiz.add(this.vira);
    const base = MODELOS[this.ficha.modelo || 'gustavo'];
    this.modelo = SkeletonUtils.clone(base.cena);
    this.materiais = [];
    this.modelo.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.frustumCulled = false;
      o.material = o.material.clone();
      if (this.ficha.cor) o.material.color.setHex(this.ficha.cor);
      this.materiais.push(o.material);
    });
    this.vira.add(this.modelo);
    this.mixer = new THREE.AnimationMixer(this.modelo);
    this.acoes = {};
    for (const c of base.animacoes) this.acoes[c.name] = this.mixer.clipAction(c);
    const osso = (n) => this.modelo.getObjectByName('mixamorig' + n);
    this.ossos = { E: osso('LeftHand'), D: osso('RightHand'), PE: osso('LeftToeBase'), PD: osso('RightToeBase'), C: osso('Head'),
      JE: osso('LeftLeg'), JD: osso('RightLeg'), Q: osso('Hips') };
    this.ctrl = new Controle();
    this.energia = 0; // golpes acertados (vale a partida inteira, não zera entre rounds)
    this.atual = null;
    this.laserVis = null;
    this.preparar(0, 1);
  }

  preparar(x, lado) {
    this.x = x; this.y = 0; this.vx = 0; this.vy = 0; this.noAr = false;
    this.lado = lado; this.anguloVira = lado * Math.PI / 2; this.giro = 0; this.grav = 1; this.atravessa = false; this.lentidao = 0; this.preso = null;
    if (this.pernaVis) { cena.remove(this.pernaVis); this.pernaVis = null; }
    this.vida = 100; this.estado = 'idle'; this.tEstado = 0; this.t = 0;
    this.golpe = null; this.magia = null; this.fila = null; this.acertou = false; this.ventou = false; this.aereo = false;
    this.correndo = false; this.ultimaFrente = -9; this.ultimaTras = -9; this.ultimoBaixo = -9; this.duploBaixo = -9; this.ko = false;
    this.rm = null;
    this.ctrl.limpar();
    this.mixer.stopAllAction(); this.atual = null;
    this.tocar('Idle_10', { fade: 0 });
    if (this.laserVis) this.laserVis.visible = false;
    this.sincronizar();
  }

  tocar(nome, { loop = true, fade = 0.15, vel = 1, inicio = 0, escalaRaiz = 1 } = {}) {
    const a = this.acoes[nome];
    this.rm = RAIZ[nome] ? { r: RAIZ[nome], t: inicio, esc: escalaRaiz } : null;
    if (this.atual === a && loop) { a.timeScale = vel; a.paused = false; return; }
    a.reset();
    a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    a.clampWhenFinished = !loop;
    a.timeScale = vel; a.time = inicio;
    a.setEffectiveWeight(1);
    a.play();
    if (this.atual && this.atual !== a && fade > 0) { this.atual.fadeOut(fade); a.fadeIn(fade); }
    else if (this.atual && this.atual !== a) this.atual.stop();
    this.atual = a;
  }

  // Pose parada (agachado parado, no ar): congela um quadro do andar agachado.
  pose(nome, tempo, fade = 0.15) {
    this.tocar(nome, { fade });
    this.atual.time = tempo; this.atual.paused = true;
  }

  mudar(estado) { this.estado = estado; this.tEstado = 0; }
  nivel() { return NIVEIS.filter((n) => this.energia >= n).length; }
  ganharEnergia(n = 1) { this.energia = Math.min(ENERGIA_MAX, this.energia + n); }
  // magia que o comando pede, conforme o lutador
  magiaPedida(agachado) {
    if (this.ficha.modelo === 'pietro') return this.t - this.duploBaixo < 0.6 ? 'espinha' : agachado ? 'onda' : 'faixa';
    if (this.ficha.modelo === 'marcos') return this.estado === 'correr' ? 'voadorFogo' : this.t - this.duploBaixo < 0.6 ? 'flash' : 'perna';
    // ▼ ▼ e depois ◀ (para trás) rápido + magia = patinete
    const patinete = this.t - this.duploBaixo < 0.9 && this.ultimaTras >= this.duploBaixo - 0.1 && this.t - this.ultimaTras < 0.45;
    return patinete ? 'patinete' : agachado ? 'laser' : 'lata';
  }
  posOsso(o) { return this.ossos[o].getWorldPosition(vTmp).clone(); }
  invulneravel() { return this.estado === 'derrubado' || this.estado === 'levantando' || this.ko; }
  defendendo(g) {
    if (this.noAr || !(LIVRES.has(this.estado) || this.estado === 'defesa') || this.estado === 'correr') return false;
    if (this.ctrl.eixo() * this.lado !== -1) return false;
    return g.baixo ? this.ctrl.baixo : true; // chute varrido só se defende agachado
  }

  atacar(nome, aereo = false) {
    const a = ATAQUES[nome];
    this.golpe = nome; this.magia = null; this.fila = null; this.acertou = false; this.ventou = false; this.correndo = false;
    this.aereo = aereo;
    if (!aereo) this.vx = 0;
    this.mudar('ataque');
    this.tocar(a.clipe, { loop: false, fade: 0.08, vel: a.vel, inicio: a.inicio || 0 });
  }

  lancarMagia(nome, oponente) {
    const m = MAGIAS[nome];
    this.magia = nome; this.golpe = null; this.correndo = false; this.vx = 0;
    this.alvoX = oponente.x; // a lata cai onde o oponente estava agora
    this.solto = false; this.ticks = 0; this.proxTick = 0; this.somLaser = false;
    this.mudar('magia');
    this.tocar(m.clipe, { loop: !!m.loop, fade: 0.12, vel: m.vel, inicio: m.inicio || 0, escalaRaiz: nome === 'voadorFogo' ? 0 : 1 });
    this.etapa = 0; this.tEtapa = 0; this.ticks = 0; this.pousou = false;
    if (nome === 'perna') this.giro = -Math.PI / 2; // de lado, braço esquerdo para o oponente
    if (nome === 'flash') {
      this.centroFlash = this.x + this.lado * 1.4; this.dirFlash = this.lado; // área de ~3 corpos, puxada para a frente this.ladoAlvo = Math.sign(oponente.x - this.x) || this.lado;
      this.atravessa = true; Som.flash();
    }
    if (nome === 'voadorFogo') {
      this.noAr = true; this.vy = 6; this.vx = this.lado * 10; this.grav = 1; this.acertou = false;
      Som.fogo(); Som.pulo();
    }
  }

  encerrarMagia() {
    this.magia = null; this.giro = 0; this.grav = 1; this.atravessa = false;
    if (this.pernaVis) { cena.remove(this.pernaVis); this.pernaVis = null; }
    this.mudar('idle'); this.tocar('Idle_10', { fade: 0.25 });
  }

  // Perna do cachorrinho: pega nas costas → passa para a mão esquerda → estica mirando → solta.
  quadroPerna(dt, jogo) {
    const ct = this.atual.time;
    if (this.etapa === 0) {
      if (!this.pernaVis && ct >= MAGIAS.perna.pega) { this.pernaVis = criarPerna(); Som.elastico(); }
      if (ct >= MAGIAS.perna.mira) { this.etapa = 1; this.tEtapa = 0; this.tocar('Archery_Shot_2', { loop: false, fade: 0.08, inicio: 0.1 }); }
    } else if (this.etapa === 1) {
      this.tEtapa += dt;
      if (this.tEtapa >= 0.3) {
        this.etapa = 2; this.tocar('Archery_Shot_3', { loop: false, fade: 0.05, vel: 1.4 });
        jogo.atirarPerna(this); this.pernaVis = null;
      }
    } else if (ct >= 0.55) this.encerrarMagia();
  }

  // Posição da perna na mão (chamado depois da animação)
  posicionarPerna() {
    const v = this.pernaVis; if (!v) return;
    const naEsquerda = this.etapa > 0 || this.atual.time >= MAGIAS.perna.troca;
    v.position.copy(this.posOsso(naEsquerda ? 'E' : 'D'));
    if (!naEsquerda) { v.rotation.set(0.4, 0, 0.6); v.userData.giro.scale.set(1, 1, 1); return; }
    // presa entre as duas mãos como uma flecha: patinha na mão da frente (esquerda), quadril na mão que puxa
    const frente = this.posOsso('E'), tras = this.posOsso('D');
    const dir = frente.clone().sub(tras), dist = Math.max(0.25, dir.length());
    v.position.copy(frente).add(tras).multiplyScalar(0.5);
    v.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
    const k = this.etapa === 1 ? Math.min(1, this.tEtapa / 0.3) : 0;
    const comp = (dist / 0.55) * (1 + k * 0.25); // estica além da distância das mãos enquanto mira
    const fino = 1 / Math.sqrt(Math.max(1, comp)); // fica mais fina quanto mais estica
    v.userData.giro.scale.set(fino, comp * (1 + Math.sin(this.t * 60) * 0.03 * k), fino);
  }

  pular(rel) {
    this.noAr = true; this.vy = 7; this.vx = rel * this.lado * (this.correndo ? 3.6 : 2.3);
    this.correndo = false;
    this.mudar('pulo');
    this.pose('Cautious_Crouch_Walk_Forward_inplace', 0.35, 0.08);
    Som.pulo();
  }

  apanhar(g, atacante, jogo) {
    this.vida = Math.max(0, this.vida - g.dano);
    if (jogo.treino && this.vida <= 0) this.vida = 1;
    this.golpe = null; this.magia = null; this.correndo = false; this.giro = 0; this.grav = 1; this.atravessa = false;
    if (this.laserVis) this.laserVis.visible = false;
    if (this.pernaVis) { cena.remove(this.pernaVis); this.pernaVis = null; }
    const morreu = this.vida <= 0;
    if (g.derruba || morreu || this.noAr) this.derrubar(morreu, g.derruba || morreu);
    else {
      this.mudar('atordoado'); this.stun = g.stun;
      this.vx = atacante.lado * g.empurra / 0.12;
      if (g.reacao === 'tapa') this.tocar('Face_Punch_Reaction', { loop: false, fade: 0.05, vel: 1.8, inicio: 0.4 });
      else this.tocar('Hit_Reaction_1', { loop: false, fade: 0.05, vel: 1.7, inicio: 0.1 });
    }
  }

  // Voa para trás e cai (Knock_Down). Se não morreu, levanta depois.
  derrubar(ko, forte) {
    this.ko = ko;
    this.vx = 0;
    this.mudar('derrubado');
    this.tocar('Knock_Down', { loop: false, fade: 0.06, vel: ko ? 1.05 : 1.3, escalaRaiz: forte ? 1.5 : 1 });
    this.caiu = false;
  }

  atualizar(dt, oponente, jogo) {
    // lentidão (onda do Pietro): o lutador inteiro anda e se mexe pela metade
    if (this.lentidao > 0) {
      this.lentidao -= dt; dt *= 0.5;
      if (Math.random() < 0.25) { const q = this.posOsso('Q'); q.y = 0.2 + Math.random() * 1.4; q.x += (Math.random() - 0.5) * 0.5; emitir(q, { cor: 0x7fd4ff, vida: 0.5, vy: -1.2, tam: 0.14 }); }
    }
    this.t += dt; this.tEstado += dt;
    const c = this.ctrl;
    const pode = jogo.podeLutar;

    if (pode && LIVRES.has(this.estado) && !this.noAr) {
      const l = Math.sign(oponente.x - this.x) || this.lado;
      if (l !== this.lado) { this.lado = l; this.correndo = false; }
    }
    // Corrida: dois toques rápidos para frente.
    for (const d of c.toques) {
      if (d === this.lado) {
        if (this.t - this.ultimaFrente < 0.32) this.correndo = true;
        this.ultimaFrente = this.t;
      } else this.ultimaTras = this.t; // para trás + soco rápido = tapa
    }
    c.toques.length = 0;
    // baixo duas vezes rápido + soco = soco para cima carregado
    for (; c.baixos > 0; c.baixos--) {
      if (this.t - this.ultimoBaixo < 0.35) this.duploBaixo = this.t;
      this.ultimoBaixo = this.t;
    }
    const soco = c.soco, chute = c.chute, magia = c.magia, pulo = c.pulo;
    c.soco = c.chute = c.magia = c.pulo = false;
    const rel = c.eixo() * this.lado;
    if (rel !== 1 || c.baixo) this.correndo = false;

    if (LIVRES.has(this.estado) || this.estado === 'defesa') this.livre(dt, { soco, chute, magia, pulo, rel, pode }, oponente);
    else switch (this.estado) {
      case 'pulo':
        if (pode && soco) this.atacar('jab', true);
        else if (pode && chute) this.atacar('espartano', true);
        break;
      case 'ataque': {
        const a = ATAQUES[this.golpe];
        const ct = this.atual.time;
        if (this.tEstado > 0.05) { if (soco) this.fila = 'soco'; else if (chute) this.fila = 'chute'; }
        if (!this.aereo && ct < a.impacto && a.avanco) this.x += this.lado * (a.avanco * a.vel / a.impacto) * dt;
        if (!this.ventou && ct >= a.impacto - 0.15) { this.ventou = true; Som.vento(this.golpe !== 'jab' && this.golpe !== 'direto'); }
        if (!this.acertou && ct >= a.impacto) { this.acertou = true; jogo.golpear(this, oponente, a); }
        const prox = this.fila && a.prox && a.prox[this.fila];
        if (this.aereo && !this.noAr) { this.aterrissar(); break; }
        if (prox && a.cadeia && ct >= a.cadeia && !this.noAr) this.atacar(prox);
        else if (ct >= a.fim) {
          this.golpe = null;
          if (this.noAr) { this.mudar('pulo'); this.pose('Cautious_Crouch_Walk_Forward_inplace', 0.35, 0.15); }
          else { this.mudar('idle'); this.tocar('Idle_10', { fade: 0.25 }); }
        }
        break;
      }
      case 'magia': {
        const m = MAGIAS[this.magia];
        const ct = this.atual.time;
        if (this.magia === 'perna') { this.quadroPerna(dt, jogo); break; }
        if (this.magia === 'flash') { jogo.atualizarFlash(this, oponente, dt); break; }
        if (this.magia === 'voadorFogo') { jogo.atualizarVoadorFogo(this, oponente, dt); break; }
        if (this.magia === 'faixa') {
          if (!this.solto && ct >= m.lanca) { this.solto = true; jogo.lancarFaixa(this); this.atual.paused = true; } // segura o braço esticado
          if (this.solto && !jogo.faixas.some((f) => f.dono === this)) { this.encerrarMagia(); }
          break;
        }
        if (this.magia === 'espinha' && !this.solto && ct >= m.surge) { this.solto = true; jogo.criarEspinha(this, oponente); }
        if (this.magia === 'onda' && !this.solto && ct >= m.solta) { this.solto = true; jogo.soltarOnda(this); }
        if (this.magia === 'lata' && !this.solto && ct >= m.solta) { this.solto = true; jogo.lancarLata(this); }
        if (this.magia === 'patinete' && !this.solto && ct >= m.chama) { this.solto = true; jogo.chamarPatinete(this); }
        if (this.magia === 'laser') {
          const ligado = ct >= m.liga && ct < m.desliga;
          if (ligado && !this.somLaser) { this.somLaser = true; Som.laser((m.desliga - m.liga) / m.vel); }
          jogo.atualizarLaser(this, oponente, ligado, dt);
        }
        if (ct >= m.fim) { this.magia = null; this.mudar('idle'); this.tocar('Idle_10', { fade: 0.3 }); }
        break;
      }
      case 'atordoado':
        this.x += this.vx * dt; this.vx *= Math.pow(0.0005, dt);
        if (this.tEstado >= this.stun) { this.mudar('idle'); this.tocar('Idle_10', { fade: 0.2 }); }
        break;
      case 'derrubado': {
        const ct = this.atual.time;
        if (!this.caiu && ct >= 0.9) { this.caiu = true; Som.queda(); tremor = Math.max(tremor, 0.25); }
        if (!this.ko && ct >= 1.75) { this.mudar('levantando'); this.tocar('Idle_10', { fade: 0.55 }); }
        break;
      }
      case 'levantando':
        if (this.tEstado > 0.55) this.mudar('idle');
        break;
      case 'entrada': {
        const e = this.entrada;
        if (!e.raiz) this.x += this.lado * e.vel * e.animVel * dt;
        if (this.tEstado >= e.dur || (this.x - this.alvoX) * this.lado > 0) {
          this.x = this.alvoX; this.entrada = null; this.mudar('idle'); this.tocar('Idle_10', { fade: 0.4 });
        }
        break;
      }
    }

    // física do pulo / queda
    if (this.noAr) {
      this.vy -= GRAVIDADE * this.grav * dt; this.y += this.vy * dt; this.x += this.vx * dt;
      if (this.y <= 0) {
        this.y = 0; this.vy = 0; this.noAr = false;
        if (this.estado === 'pulo') this.aterrissar();
        if (this.magia === 'voadorFogo') { this.pousou = true; this.vx = 0; Som.passo(); }
      }
    }
    this.mixer.update(dt);
    if (this.pernaVis) this.posicionarPerna();
    if (this.rm && this.atual) {
      const t = this.atual.time;
      this.x += this.lado * (amostraRaiz(this.rm.r, t) - amostraRaiz(this.rm.r, this.rm.t)) * this.rm.esc;
      this.rm.t = t;
    }
  }

  // Entrada na arena: caminha (ou dança andando) até o ponto de luta.
  entrar(ent, alvoX) {
    this.entrada = ent; this.alvoX = alvoX;
    this.mudar('entrada');
    this.tocar(ent.clipe, { loop: !ent.raiz, fade: 0.2, vel: ent.animVel, escalaRaiz: ent.raiz ? 1 : 0 });
  }
  static distanciaEntrada(ent) {
    return ent.raiz ? Math.abs(amostraRaiz(RAIZ[ent.clipe], ent.dur * ent.animVel)) : ent.vel * ent.animVel * ent.dur;
  }

  dancar() {
    this.mudar('vitoria'); this.vx = 0; this.ctrl.limpar();
    this.tocar(DANCAS[Math.floor(Math.random() * DANCAS.length)], { fade: 0.4, escalaRaiz: 0 });
  }

  aterrissar() {
    this.golpe = null; this.vx = 0; this.aereo = false;
    this.mudar('idle'); this.tocar('Idle_10', { fade: 0.15 }); Som.passo();
  }

  livre(dt, { soco, chute, magia, pulo, rel, pode }, oponente) {
    const c = this.ctrl;
    if (this.estado === 'defesa') {
      this.x += this.vx * dt; this.vx *= Math.pow(0.0005, dt);
      if (this.tEstado < 0.32) return;
    }
    if (!pode) { this.vx = 0; if (this.estado !== 'idle') { this.mudar('idle'); this.tocar('Idle_10', { fade: 0.25 }); } return; }
    const agachado = c.baixo;
    if (magia) {
      const nome = this.magiaPedida(agachado), precisa = NIVEL_MAGIA[nome];
      if (this.nivel() >= precisa) {
        this.energia -= CUSTO_NIVEL[precisa];
        this.lancarMagia(nome, oponente);
        return;
      }
      if (!this.bot) Som.negado(); // barra ainda não chegou no nível desse especial
    }
    if (chute) { this.atacar(agachado ? 'varrido' : this.estado === 'correr' ? 'voador' : 'espartano'); return; }
    if (soco) {
      if (this.t - this.duploBaixo < 0.55) this.atacar('gancho');
      else if (this.t - this.ultimaTras < 0.3) this.atacar('tapa');
      else this.atacar('jab');
      return;
    }
    if (pulo && !agachado) { this.pular(rel); return; }

    if (agachado) {
      if (rel === 1) {
        if (this.estado !== 'agachado' || this.passoAgachado !== 1) { this.mudar('agachado'); this.passoAgachado = 1; this.tocar('Cautious_Crouch_Walk_Forward_inplace', { fade: 0.15 }); }
        this.vx = this.lado * 0.9;
      } else if (rel === -1 && !c.firme) {
        if (this.estado !== 'agachado' || this.passoAgachado !== -1) { this.mudar('agachado'); this.passoAgachado = -1; this.tocar('Cautious_Crouch_Walk_Backward_inplace', { fade: 0.15 }); }
        this.vx = -this.lado * 0.8;
      } else {
        if (this.estado !== 'agachado' || this.passoAgachado !== 0) { this.mudar('agachado'); this.passoAgachado = 0; this.pose('Cautious_Crouch_Walk_Forward_inplace', 0.05, 0.18); }
        this.vx = 0;
      }
    } else if (rel === 1 && this.correndo) {
      if (this.estado !== 'correr') { this.mudar('correr'); this.tocar('RunFast', { fade: 0.12, vel: 1 }); }
      this.vx = this.lado * 5.4;
    } else if (rel === 1) {
      if (this.estado !== 'andar' || this.vx * this.lado < 0) { this.mudar('andar'); this.tocar('Walking', { fade: 0.18, vel: 1.25 }); }
      this.vx = this.lado * 1.7;
    } else if (rel === -1 && !c.firme) {
      if (this.estado !== 'andar' || this.vx * this.lado > 0) { this.mudar('andar'); this.tocar('Walk_Backward_inplace', { fade: 0.18, vel: 1.1 }); }
      this.vx = -this.lado * 1.35;
    } else {
      if (this.estado !== 'idle') { this.mudar('idle'); this.tocar('Idle_10', { fade: 0.2 }); }
      this.vx = 0;
    }
    this.x += this.vx * dt;
  }

  defender(atacante) {
    this.mudar('defesa'); this.vx = atacante.lado * 2.2;
    this.tocar('Block2', { loop: false, fade: 0.05, vel: 2, inicio: 0.15 });
  }

  sincronizar(dt = 1) {
    // giro: o arco do Marcos é atirado de lado (braço esquerdo apontando para o oponente)
    const alvo = this.lado * Math.PI / 2 + this.giro;
    this.anguloVira += (alvo - this.anguloVira) * Math.min(1, dt * 18);
    this.raiz.position.set(this.x, Math.max(0, this.y), 0);
    this.vira.rotation.y = this.anguloVira;
  }

  descartar() {
    cena.remove(this.raiz);
    if (this.pernaVis) cena.remove(this.pernaVis);
    if (this.laserVis) cena.remove(this.laserVis);
    this.mixer.stopAllAction();
    for (const m of this.materiais) m.dispose();
  }
}

// ---------------------------------------------------------------- Lata de energético e laser
const texLata = texturaCanvas(256, 128, (g, w, h) => {
  g.fillStyle = '#f4f4f6'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#c9ccd4'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10);
  for (const x0 of [40, 168]) {
    g.fillStyle = '#7b2cff';
    g.beginPath(); g.moveTo(x0 + 18, 18); g.lineTo(x0 - 4, 66); g.lineTo(x0 + 12, 66); g.lineTo(x0 + 2, 110); g.lineTo(x0 + 30, 52); g.lineTo(x0 + 14, 52); g.lineTo(x0 + 26, 18); g.closePath(); g.fill();
    g.fillStyle = '#21d07a'; g.font = '900 20px Arial Black, Arial'; g.fillText('RF', x0 + 34, 60);
    g.fillStyle = '#333'; g.font = 'bold 13px Arial'; g.fillText('ENERGY', x0 + 30, 82);
  }
});
function criarLata() {
  const grupo = new THREE.Group();
  const corpo = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.3, 20), [
    new THREE.MeshStandardMaterial({ map: texLata, roughness: 0.3, metalness: 0.4 }),
    new THREE.MeshStandardMaterial({ color: 0xd8dbe2, roughness: 0.25, metalness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: 0xd8dbe2, roughness: 0.25, metalness: 0.9 }),
  ]);
  corpo.castShadow = true;
  if (props.lata) {
    const m = props.lata.clone(); m.scale.setScalar(0.24); // modelo tem 1,9 de altura → lata de 45 cm (exagerada para aparecer)
    m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    grupo.add(m);
  } else grupo.add(corpo);
  const aviso = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.55, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false }));
  aviso.rotation.x = -Math.PI / 2;
  const sombra = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
  sombra.rotation.x = -Math.PI / 2;
  cena.add(grupo, aviso, sombra);
  return { grupo, aviso, sombra };
}

// Perna de cachorrinho de bloco (peças quadradas de plástico com pinos em cima)
function criarPerna() {
  const fora = new THREE.Group(), giro = new THREE.Group(); fora.add(giro);
  const plastico = (cor) => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.28, metalness: 0.05 });
  const marrom = plastico(0xc9803a), escuro = plastico(0x6b3d17), branco = plastico(0xf2ead8);
  const peca = (w, h, d, mat, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.y = y; m.castShadow = true; giro.add(m); return m; };
  peca(0.13, 0.1, 0.13, marrom, 0.2);                  // quadril (encaixe)
  for (const [x, z] of [[-0.03, -0.03], [0.03, -0.03], [-0.03, 0.03], [0.03, 0.03]]) {
    const pino = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 10), marrom); pino.position.set(x, 0.26, z); giro.add(pino);
  }
  peca(0.08, 0.16, 0.09, marrom, 0.08);                 // coxa
  const joelho = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 12), escuro); joelho.rotation.x = Math.PI / 2; joelho.position.y = -0.01; giro.add(joelho);
  peca(0.065, 0.15, 0.075, marrom, -0.1);              // canela
  peca(0.09, 0.05, 0.13, branco, -0.2).position.z = 0.02; // patinha branca
  for (const x of [-0.025, 0, 0.025]) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.02, 0.03), escuro); d.position.set(x, -0.215, 0.09); giro.add(d); }
  giro.scale.setScalar(1); fora.userData.giro = giro; fora.scale.setScalar(1.7);
  cena.add(fora);
  return fora;
}

// Faixa branca de judô (tira chata) com o nó na ponta e o laço que amarra na cintura
function criarFaixa() {
  const g = new THREE.Group();
  const branco = new THREE.MeshStandardMaterial({ color: 0xf7f4ec, roughness: 0.85, side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(1, 0.09); // comprimento 1 (esticado com scale.x), largura 9 cm
  const tira = new THREE.Mesh(geo, branco); tira.castShadow = true;
  const ponta = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.1), branco);
  const no = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 24), branco); no.rotation.x = Math.PI / 2; no.visible = false;
  g.add(tira, ponta, no); g.userData = { tira, ponta, no };
  cena.add(g);
  return g;
}

// Espinha gigante: morro de pele avermelhada com a ponta amarelada
function criarEspinha() {
  const g = new THREE.Group(), corpo = new THREE.Group();
  const pele = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe0705e, roughness: 0.55 }));
  pele.scale.y = 0.75;
  const ponta = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 10), new THREE.MeshStandardMaterial({ color: 0xfff2a8, roughness: 0.3, emissive: 0x332200 }));
  ponta.position.y = 0.43;
  const vermelhidao = new THREE.Mesh(new THREE.CircleGeometry(0.95, 28), new THREE.MeshBasicMaterial({ color: 0xc8302a, transparent: true, opacity: 0.45, depthWrite: false }));
  vermelhidao.rotation.x = -Math.PI / 2; vermelhidao.position.y = 0.01;
  corpo.add(pele, ponta, vermelhidao); corpo.scale.setScalar(0.3);
  const cratera = new THREE.Mesh(new THREE.CircleGeometry(1.1, 28), new THREE.MeshBasicMaterial({ color: 0x55d42a, transparent: true, opacity: 0.85, depthWrite: false }));
  cratera.rotation.x = -Math.PI / 2; cratera.position.y = 0.015; cratera.visible = false;
  g.add(corpo, cratera); g.userData = { corpo, cratera };
  cena.add(g);
  return g;
}
const matGosma = new THREE.MeshStandardMaterial({ color: 0x5fe02a, roughness: 0.2, emissive: 0x123a00 });
const geoGosma = new THREE.SphereGeometry(0.09, 10, 8);
function criarGosma(x, y, vx, vy) {
  const m = new THREE.Mesh(geoGosma, matGosma); m.position.set(x, y, 0.1 + (Math.random() - 0.5) * 0.6); m.scale.setScalar(0.6 + Math.random() * 1.2);
  cena.add(m);
  return { m, vx, vy };
}

// Onda do mar: perfil de onda quebrando (crista curvada para a frente), extrudado em profundidade
const geoOnda = (() => {
  const f = new THREE.Shape();
  f.moveTo(-1.3, 0); f.lineTo(0.45, 0);
  f.quadraticCurveTo(0.62, 0.7, 0.42, 1.25);   // frente subindo
  f.quadraticCurveTo(0.25, 1.62, -0.12, 1.55);  // topo
  f.quadraticCurveTo(0.12, 1.32, 0.02, 1.12);   // lábio caindo para a frente
  f.quadraticCurveTo(-0.35, 1.25, -0.55, 0.9);  // dentro do tubo
  f.quadraticCurveTo(-0.9, 0.35, -1.3, 0.12);   // costas baixando
  f.lineTo(-1.3, 0);
  const g = new THREE.ExtrudeGeometry(f, { depth: 1.5, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 10 });
  g.translate(0, 0, -0.75);
  return g;
})();
const matOnda = new THREE.MeshStandardMaterial({ color: 0x1f9fe0, transparent: true, opacity: 0.82, roughness: 0.08, metalness: 0.15, emissive: 0x0b3f66 });
const matEspumaOnda = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
function criarOnda(dir) {
  const g = new THREE.Group();
  const agua = new THREE.Mesh(geoOnda, matOnda); agua.scale.x = dir;
  // espuma: bolinhas brancas na crista
  const espuma = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.1 + Math.random() * 0.06, 8, 6), matEspumaOnda);
    b.position.set(dir * (0.05 + Math.random() * 0.3), 1.45 + Math.random() * 0.15, -0.7 + i * 0.17); espuma.add(b);
  }
  g.add(agua, espuma); g.userData = { agua, espuma };
  cena.add(g);
  return g;
}

function criarPatinete() {
  const g = new THREE.Group();
  if (props.patinete) {
    const m = props.patinete.clone();
    m.scale.setScalar(0.62); m.position.y = 0.95 * 0.62; // modelo centrado com 1,9 de altura → patinete de 1,2 m
    m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.add(m);
  } else {
    // reserva simples enquanto o modelo não carrega
    const mat = new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.6, roughness: 0.4 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1, 0.08, 0.2), mat); base.position.y = 0.15;
    const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1), mat); haste.position.set(-0.45, 0.7, 0);
    g.add(base, haste);
  }
  // rastro elétrico
  const rastro = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrilho, color: 0x66ccff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.7 }));
  rastro.scale.set(1.2, 0.5, 1); rastro.position.set(0.55, 0.3, 0); g.add(rastro);
  cena.add(g);
  return g;
}

function criarLaser() {
  const g = new THREE.Group();
  const mat = (cor, op) => new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const geo = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true); geo.rotateZ(-Math.PI / 2); geo.translate(0.5, 0, 0);
  const fora = new THREE.Mesh(geo, mat(0x10e070, 0.5));
  const meio = new THREE.Mesh(geo, mat(0x8a1fff, 0.85));
  const nucleo = new THREE.Mesh(geo, mat(0xd9b8ff, 0.7));
  const espiral = new THREE.Group();
  for (let i = 0; i < 20; i++) {
    const anel = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 24), mat(i % 2 ? 0x10e070 : 0x9b30ff, 0.55));
    anel.rotation.y = Math.PI / 2; anel.position.x = i * 0.8 + 0.4; espiral.add(anel);
  }
  const boca = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrilho, color: 0xd6a8ff, blending: THREE.AdditiveBlending, depthWrite: false }));
  const luz = new THREE.PointLight(0xb46bff, 0, 10);
  g.add(fora, meio, nucleo, espiral, boca, luz);
  g.userData = { fora, meio, nucleo, espiral, boca, luz };
  g.visible = false;
  cena.add(g);
  return g;
}

// ---------------------------------------------------------------- Bot
class Bot {
  constructor(eu, alvo, nivel = 1) { this.eu = eu; this.alvo = alvo; this.nivel = nivel; this.t = 0; this.segurar = 0; eu.bot = true; }
  atualizar(dt, jogo) {
    const c = this.eu.ctrl, eu = this.eu, alvo = this.alvo;
    if (!jogo.podeLutar) { c.esq = c.dir = c.baixo = false; return; }
    this.t -= dt; this.segurar -= dt;
    const dx = alvo.x - eu.x, dist = Math.abs(dx), frente = Math.sign(dx) || eu.lado;
    const pressionar = (d, baixo = false) => { c.esq = d < 0; c.dir = d > 0; c.baixo = baixo; };
    const pernaVindo = jogo.pernas.some((p) => p.dono === alvo && p.fase === 'voa' && (eu.x - p.x) * p.dir > 0 && (eu.x - p.x) * p.dir < 4)
      || jogo.faixas.some((f) => f.dono === alvo && f.fase === 'vai');
    if (pernaVindo && Math.random() < 0.3 + this.nivel * 0.2) { pressionar(0, true); this.segurar = 0.35; return; } // abaixa para desviar
    const espinha = jogo.espinhas.find((e) => e.dono === alvo && e.fase === 'cresce' && Math.abs(e.x - eu.x) < 1.2);
    if (espinha && Math.random() < 0.4 + this.nivel * 0.15) { pressionar(Math.sign(eu.x - espinha.x) || 1); this.segurar = 0.4; return; }
    const ameaca = (alvo.estado === 'ataque' && dist < 2.2) || (alvo.estado === 'magia' && ['laser', 'flash', 'voadorFogo', 'onda'].includes(alvo.magia))
      || jogo.patinetes.some((p) => p.dono === alvo && !p.acertou && (eu.x - p.x) * p.dir > 0 && (eu.x - p.x) * p.dir < 5);

    if (eu.estado === 'ataque') {
      if (!eu.fila && Math.random() < dt * 9 * (0.3 + this.nivel * 0.2)) { if (Math.random() < 0.25) c.chute = true; else c.soco = true; }
      pressionar(0); return;
    }
    const marcos = eu.ficha.modelo === 'marcos', pietro = eu.ficha.modelo === 'pietro';
    if (pietro && eu.nivel() >= 1 && dist > 2 && Math.random() < dt * 1.5) {
      const nv = eu.nivel(), r2 = Math.random();
      if (nv >= 3 && r2 < 0.35) { pressionar(0, true); eu.duploBaixo = -9; c.magia = true; this.segurar = 0.3; return; }
      if (nv >= 2 && r2 < 0.7) { pressionar(0); eu.duploBaixo = eu.t; c.magia = true; this.segurar = 0.3; return; }
      pressionar(0); eu.duploBaixo = -9; c.magia = true; this.segurar = 0.3; return;
    }
    if (marcos && eu.estado === 'correr' && dist < 4.5 && dist > 2 && eu.nivel() >= 3) { c.magia = true; return; } // voadora de fogo
    if (eu.estado === 'correr' && dist < 2.2) { c.chute = true; return; } // chute voador no fim da corrida
    if (this.segurar > 0) return;
    if (this.t > 0 && !ameaca) return;
    this.t = 0.16 + Math.random() * (0.35 - this.nivel * 0.08);

    if (ameaca && Math.random() < 0.3 + this.nivel * 0.15) {
      const baixo = alvo.golpe === 'varrido';
      if ((alvo.estado === 'magia' || jogo.patinetes.length) && Math.random() < 0.5) { c.pulo = true; return; }
      pressionar(-frente, baixo); this.segurar = 0.45; return;
    }
    if (marcos && dist < 2.8 && eu.nivel() >= 2 && Math.random() < 0.12) { pressionar(0); eu.duploBaixo = eu.t; c.magia = true; this.segurar = 0.3; return; }
    if (marcos && dist > 3 && eu.nivel() >= 1 && Math.random() < 0.35) { pressionar(0); eu.duploBaixo = -9; c.magia = true; this.segurar = 0.3; return; }
    if (!marcos && !pietro && dist > 3 && eu.nivel() >= 1 && Math.random() < 0.35) {
      const nv = eu.nivel(), r2 = Math.random();
      if (nv >= 2 && r2 < 0.4) { pressionar(0); eu.duploBaixo = eu.t; eu.ultimaTras = eu.t; c.magia = true; this.segurar = 0.3; return; }
      const laser = nv >= 3 && r2 < 0.8; pressionar(0, laser); c.magia = true; this.segurar = 0.3; return;
    }
    if (dist > 4 && Math.random() < 0.5) {
      pressionar(frente); eu.ultimaFrente = eu.t; c.toques.push(frente); this.segurar = 0.5; return;
    }
    if (dist > 1.75) {
      if (Math.random() < 0.08) { pressionar(frente); c.pulo = true; return; }
      pressionar(frente); this.segurar = 0.12 + Math.random() * 0.25; return;
    }
    const r = Math.random();
    if (dist > 1.35) { if (r < 0.45) { pressionar(0); c.chute = true; } else pressionar(frente); return; }
    if (r < 0.1) { pressionar(0); eu.ultimaTras = eu.t; c.soco = true; }
    else if (r < 0.17) { pressionar(0); eu.duploBaixo = eu.t; c.soco = true; }
    else if (r < 0.42 + this.nivel * 0.08) { pressionar(0); c.soco = true; }
    else if (r < 0.58) { pressionar(0, true); c.chute = true; this.segurar = 0.15; }
    else if (r < 0.75) { pressionar(-frente); this.segurar = 0.25 + Math.random() * 0.35; }
    else pressionar(0);
  }
}

// ---------------------------------------------------------------- Interface
const telas = ['carregando', 'menu', 'ajuda', 'selecao', 'mapas', 'vs', 'hud', 'pausa', 'fim'];
function mostrar(...ids) { for (const t of telas) $(t).classList.toggle('ativa', ids.includes(t)); }
function anunciar(texto, sub = '', fica = false) {
  const el = $('anuncio');
  el.innerHTML = (sub ? `<small>${sub}</small>` : '') + texto;
  el.classList.remove('mostra', 'fica'); void el.offsetWidth;
  el.classList.add(fica ? 'fica' : 'mostra');
}
function limparAnuncio() { $('anuncio').classList.remove('mostra', 'fica'); }

// ---------------------------------------------------------------- Jogo
const jogo = {
  fase: 'carregando', modo: 'bot', treino: false,
  p1: null, p2: null, bot: null,
  escolhaP1: 0, escolhaP2: 1, cursor: 1, selConfirmado: false,
  round: 1, vitorias: [0, 0], tempo: 60, faseT: 0, podeLutar: false, pausado: false,
  congelar: 0, lento: 1, latas: [], latasLivres: [], patinetes: [], pernas: [], faixas: [], espinhas: [], gosmas: [], ondas: [], combo: { n: 0, dano: 0, t: 0, alvo: null }, modoBoneco: 'parado',

  golpear(at, alvo, a) {
    const dx = (alvo.x - at.x) * at.lado;
    if (dx < 0.1 || dx > a.alcance || alvo.invulneravel()) return;
    if (a.baixo && alvo.y > 0.25) return; // pulou o chute varrido
    const ponto = at.posOsso(a.osso);
    ponto.x = alvo.x - at.lado * 0.22; ponto.z = 0.25;
    if (this.aplicarGolpe(at, alvo, a, ponto)) {
      const antes = at.nivel();
      at.ganharEnergia(1);
      if (at.nivel() > antes && at === this.p1) Som.nivel(at.nivel());
    }
  },

  aplicarGolpe(at, alvo, g, ponto) {
    if (alvo.defendendo(g)) {
      alvo.vida = Math.max(this.treino ? 1 : 0.5, alvo.vida - g.dano * 0.1);
      alvo.defender(at);
      faisca(ponto, 'defesa'); Som.defesa();
      this.congelar = 0.05; tremor = Math.max(tremor, 0.05);
      return false;
    }
    alvo.apanhar(g, at, this);
    const forte = !!g.derruba || !!g.forte || alvo.ko;
    faisca(ponto, forte ? 'forte' : 'normal'); Som.acerto(forte);
    this.congelar = forte ? 0.13 : g === GOLPE_LASER ? 0.02 : 0.07;
    tremor = Math.max(tremor, forte ? 0.3 : 0.12);
    // contador de combo
    const cb = this.combo;
    if (cb.alvo !== alvo || cb.t <= 0) { cb.n = 0; cb.dano = 0; }
    cb.alvo = alvo; cb.n++; cb.dano += g.dano; cb.t = 1.1; cb.atacante = at;
    this.mostrarCombo();
    if (alvo.ko) this.nocaute(at, alvo);
    return true;
  },

  // ----- magias
  lancarLata(dono) {
    const mao = dono.posOsso('D');
    const vis = this.latasLivres.pop() || criarLata();
    vis.grupo.visible = vis.aviso.visible = vis.sombra.visible = true;
    vis.grupo.position.copy(mao);
    vis.aviso.position.set(dono.alvoX, 0.02, 0); vis.sombra.position.set(dono.alvoX, 0.015, 0);
    vis.sombra.scale.setScalar(0.01);
    this.latas.push({ vis, dono, x: mao.x, y: mao.y, alvoX: dono.alvoX, fase: 'sobe', t: 0, vy: 18, acertou: false });
    Som.arremesso();
  },

  atualizarLatas(dt) {
    for (const l of this.latas) {
      l.t += dt;
      const v = l.vis;
      if (l.fase === 'sobe') {
        l.vy -= 8 * dt; l.y += l.vy * dt; l.x += (l.alvoX - l.x) * Math.min(1, dt * 2.5);
        v.grupo.rotation.z += dt * 14; v.grupo.rotation.x += dt * 5;
        if (l.y > 11) { l.fase = 'espera'; l.t = 0; }
      } else if (l.fase === 'espera') {
        if (l.t > 0.12) { l.fase = 'cai'; l.x = l.alvoX; l.y = 11; l.vy = -10; }
      } else if (l.fase === 'cai') {
        l.vy -= 40 * dt; l.y += l.vy * dt;
        v.grupo.rotation.z += dt * 14;
        const alvo = l.dono === this.p1 ? this.p2 : this.p1;
        if (!l.acertou && l.y < alvo.y + 1.85 && l.y > alvo.y + 0.2 && Math.abs(alvo.x - l.x) < 0.5 && !alvo.invulneravel()) {
          l.acertou = true;
          const ponto = new THREE.Vector3(l.x, alvo.y + 1.75, 0.25);
          const antigoLado = l.dono.lado; l.dono.lado = Math.sign(alvo.x - l.dono.x) || antigoLado;
          this.aplicarGolpe(l.dono, alvo, GOLPE_LATA, ponto);
          l.dono.lado = antigoLado;
          Som.lata(); l.fase = 'quica'; l.vy = 4; l.vx = (Math.random() - 0.5) * 3;
        } else if (l.y <= 0.15) { l.y = 0.15; Som.lata(); l.fase = 'quica'; l.vy = 3; l.vx = (Math.random() - 0.5) * 2; }
      } else if (l.fase === 'quica') {
        l.vy -= 16 * dt; l.y += l.vy * dt; l.x += l.vx * dt;
        v.grupo.rotation.z += dt * 8;
        if (l.y <= 0.1) { l.y = 0.1; l.vy = 0; l.vx = 0; l.fase = 'chao'; l.t = 0; v.grupo.rotation.set(0, 0, Math.PI / 2); }
      } else if (l.fase === 'chao' && l.t > 1.2) l.fase = 'fim';
      v.grupo.position.set(l.x, l.y, 0);
      // aviso e sombra no chão enquanto ela cai
      const caindo = l.fase === 'espera' || l.fase === 'cai' || l.fase === 'sobe';
      v.aviso.visible = caindo; v.aviso.material.opacity = 0.35 + 0.35 * Math.abs(Math.sin(l.t * 10));
      v.sombra.visible = l.fase === 'cai'; if (l.fase === 'cai') v.sombra.scale.setScalar(Math.max(0.2, 1 - l.y / 11));
    }
    for (const l of this.latas.filter((x) => x.fase === 'fim')) {
      l.vis.grupo.visible = l.vis.aviso.visible = l.vis.sombra.visible = false;
      this.latasLivres.push(l.vis);
    }
    this.latas = this.latas.filter((x) => x.fase !== 'fim');
  },

  // O patinete vem pelo lado das costas do Gustavo, passa por trás dele (mais ao fundo) e atravessa o mapa.
  chamarPatinete(dono) {
    const dir = dono.lado;
    const vis = criarPatinete();
    vis.rotation.y = dir > 0 ? Math.PI : 0; // a frente do modelo aponta para -x
    const x = dono.x - dir * 13;
    vis.position.set(x, 0, -0.75);
    this.patinetes.push({ vis, dono, dir, x, t: 0, acertou: false });
    Som.patinete();
  },

  atualizarPatinetes(dt) {
    for (const p of this.patinetes) {
      p.t += dt; p.x += p.dir * 15 * dt;
      // passa por trás do dono, ao fundo, tremendo um pouco no chão
      p.vis.position.set(p.x, Math.abs(Math.sin(p.t * 30)) * 0.03, -0.75);
      const alvo = p.dono === this.p1 ? this.p2 : this.p1;
      if (!p.acertou && alvo && Math.abs(alvo.x - p.x) < 0.6 && alvo.y < 0.7 && !alvo.invulneravel() && alvo !== p.dono) {
        p.acertou = true;
        const antigo = p.dono.lado; p.dono.lado = p.dir;
        this.aplicarGolpe(p.dono, alvo, GOLPE_PATINETE, new THREE.Vector3(alvo.x - p.dir * 0.2, 0.7, 0.35));
        p.dono.lado = antigo;
      }
      if ((p.x - p.dono.x) * p.dir > 18) p.fim = true;
    }
    for (const p of this.patinetes.filter((x) => x.fim)) cena.remove(p.vis);
    this.patinetes = this.patinetes.filter((x) => !x.fim);
  },

  // ----- especiais do Marcos
  atirarPerna(dono) {
    const vis = dono.pernaVis; if (!vis) return;
    const dir = dono.lado;
    vis.quaternion.identity();
    vis.rotation.set(0, 0, dir > 0 ? Math.PI / 2 : -Math.PI / 2); // a patinha aponta para o oponente
    const estica = Math.max(1, vis.userData.giro.scale.y);
    this.pernas.push({ vis, dono, dir, x: vis.position.x, y: Math.max(1.0, vis.position.y), t: 0, fase: 'voa', estica });
    Som.disparo();
  },

  atualizarPernas(dt) {
    for (const p of this.pernas) {
      p.t += dt;
      const g = p.vis.userData.giro;
      if (p.fase === 'voa') {
        p.x += p.dir * 15 * dt;
        p.estica += (1 - p.estica) * Math.min(1, dt * 6);
        const fino = 1 / Math.sqrt(p.estica);
        g.scale.set(fino, p.estica, fino); g.rotation.y += dt * 18;
        const alvo = p.dono === this.p1 ? this.p2 : this.p1;
        const abaixou = alvo.estado === 'agachado'; // agachar desvia da perna
        if (alvo && Math.abs(alvo.x - p.x) < 0.45 && alvo.y < 0.9 && !abaixou && !alvo.invulneravel()) {
          const antigo = p.dono.lado; p.dono.lado = p.dir;
          const acertou = this.aplicarGolpe(p.dono, alvo, GOLPE_PERNA, new THREE.Vector3(p.x, p.y, 0.3));
          p.dono.lado = antigo;
          if (acertou) Som.latido();
          p.fase = 'quica'; p.vx = -p.dir * 2.5; p.vy = 4;
        }
        if (Math.abs(p.x) > LIMITE + 8) p.fim = true;
      } else {
        p.vy -= 16 * dt; p.y += p.vy * dt; p.x += p.vx * dt; p.vis.rotation.z += dt * 12;
        if (p.y < 0.1) p.fim = true;
      }
      p.vis.position.set(p.x, p.y, 0.1);
      if (p.fase === 'voa' && p.t % 0.05 < dt) emitir(p.vis.position, { cor: 0xffd27a, vida: 0.2, vy: 0, tam: 0.22 });
    }
    for (const p of this.pernas.filter((x) => x.fim)) cena.remove(p.vis);
    this.pernas = this.pernas.filter((x) => !x.fim);
  },

  atualizarFlash(f, alvo, dt) {
    const m = MAGIAS.flash;
    f.tEtapa += dt;
    f.x += f.dirFlash * 14 * dt;
    const raio = 1.8;
    if ((f.x - f.centroFlash) * f.dirFlash > raio || Math.abs(f.x) > LIMITE) {
      f.x = THREE.MathUtils.clamp(f.x, f.centroFlash - raio, f.centroFlash + raio);
      f.x = THREE.MathUtils.clamp(f.x, -LIMITE, LIMITE);
      f.dirFlash = -f.dirFlash; f.lado = f.dirFlash; f.anguloVira = f.lado * Math.PI / 2;
    }
    // rastro de raio amarelo e vermelho
    const q = f.posOsso('Q');
    for (let i = 0; i < 4; i++) {
      q.y = 0.3 + Math.random() * 1.4; q.z = 0.1 + Math.random() * 0.2;
      const r = Math.random();
      emitir(q, { cor: r < 0.45 ? 0xffe14a : r < 0.8 ? 0xff3b2b : 0xffffff, vida: 0.35, vx: -f.dirFlash * 1.5, vy: 0, tam: 0.3, largura: 5 });
    }
    if (Math.random() < 0.5) zigueZague(f.posOsso('Q'));
    // dano toda vez que encosta/passa pelo oponente (no máximo um golpe a cada 0,18 s, até 6)
    if (f.ticks < 6 && f.t - (f.ultimoTick || -9) > 0.18 && Math.abs(alvo.x - f.x) < 0.75 && alvo.y < 0.9 && !alvo.invulneravel()) {
      f.ultimoTick = f.t;
      f.ticks++;
      const antigo = f.lado; f.lado = Math.sign(alvo.x - f.x) || f.lado; // empurra para longe de onde ele veio
      this.aplicarGolpe(f, alvo, f.ticks >= 6 ? GOLPE_FLASH_FINAL : GOLPE_FLASH, new THREE.Vector3(alvo.x, 1.2, 0.3));
      f.lado = antigo;
    }
    tremor = Math.max(tremor, 0.03);
    if (f.tEtapa >= m.dur) f.encerrarMagia();
  },

  atualizarVoadorFogo(f, alvo, dt) {
    const a = f.atual;
    f.tEtapa += dt;
    // vai reto: sobe só até a altura do peito, voa na horizontal por um tempo e depois cai
    if (!f.pousou) {
      if (f.tEtapa < 0.6) { if (f.y >= 0.55) { f.vy = 0; f.grav = 0; f.y = 0.55; } }
      else f.grav = 1.4;
    }
    // segura a pose do chute esticado enquanto voa
    if (!f.pousou && a.time >= 0.48) a.paused = true;
    if (f.pousou && a.paused) { a.paused = false; a.time = Math.max(a.time, 1.0); }
    // chamas nas pernas
    for (const o of ['PE', 'PD', 'JE', 'JD']) {
      const p = f.posOsso(o);
      for (let i = 0; i < 2; i++) {
        p.x += (Math.random() - 0.5) * 0.12; p.y += (Math.random() - 0.5) * 0.12;
        emitir(p, { cor: Math.random() < 0.5 ? 0xff5a00 : Math.random() < 0.6 ? 0xffb21a : 0xff2a00, vida: 0.35, vx: -f.vx * 0.25 + (Math.random() - 0.5), vy: 1.2 + Math.random(), tam: 0.4 + Math.random() * 0.25 });
      }
    }
    if (!f.acertou && !f.pousou) {
      const dx = (alvo.x - f.x) * f.lado;
      if (dx > -0.3 && dx < 1.15 && Math.abs(alvo.y - f.y) < 1.3 && !alvo.invulneravel()) {
        f.acertou = true;
        this.aplicarGolpe(f, alvo, GOLPE_VOADOR_FOGO, f.posOsso('PD'));
        f.vx *= 0.25;
      }
    }
    if (f.pousou && a.time >= 1.4) { f.pousou = false; f.encerrarMagia(); }
  },

  // ----- especiais do Pietro
  // Faixa de judô: sai da mão da frente, se pega amarra na cintura e puxa; se erra, volta.
  lancarFaixa(dono) {
    const mE = dono.posOsso('E'), mD = dono.posOsso('D');
    const mao = (mE.x - mD.x) * dono.lado > 0 ? 'E' : 'D';
    const vis = criarFaixa();
    this.faixas.push({ vis, dono, mao, dir: dono.lado, comp: 0, fase: 'vai', t: 0 });
    Som.chicote();
  },

  atualizarFaixas(dt) {
    for (const f of this.faixas) {
      f.t += dt;
      const alvo = f.dono === this.p1 ? this.p2 : this.p1;
      const mao = f.dono.posOsso(f.mao);
      let ponta;
      if (f.fase === 'vai') {
        f.comp += 20 * dt;
        ponta = new THREE.Vector3(mao.x + f.dir * f.comp, mao.y, 0.15);
        const abaixou = alvo.estado === 'agachado';
        if (alvo && Math.abs(alvo.x - ponta.x) < 0.4 && alvo.y < 1.1 && !abaixou && !alvo.invulneravel()) {
          const antigo = f.dono.lado; f.dono.lado = f.dir;
          const pegou = this.aplicarGolpe(f.dono, alvo, GOLPE_FAIXA, ponta.clone());
          f.dono.lado = antigo;
          if (pegou) { f.fase = 'puxa'; f.t = 0; alvo.preso = f; Som.puxao(); } else f.fase = 'volta';
        } else if (f.comp > 7.5 || Math.abs(ponta.x) > LIMITE + 1) f.fase = 'volta';
      }
      if (f.fase === 'puxa') {
        // amarra na cintura e arrasta até ficar colado na frente do Pietro
        const destino = f.dono.x + f.dir * 0.95;
        alvo.x += (destino - alvo.x) * Math.min(1, dt * 9);
        alvo.stun = Math.max(alvo.stun || 0, alvo.tEstado + 0.5);
        const q = alvo.posOsso('Q');
        ponta = new THREE.Vector3(q.x - f.dir * 0.05, q.y + 0.05, 0.15);
        f.vis.userData.no.visible = true; f.vis.userData.no.position.copy(q).setZ(0);
        if (Math.abs(alvo.x - destino) < 0.08 || f.t > 0.8 || alvo.estado !== 'atordoado') { f.fase = 'volta'; f.comp = Math.abs(ponta.x - mao.x); alvo.preso = null; f.vis.userData.no.visible = false; }
      }
      if (f.fase === 'volta') {
        f.comp -= 22 * dt;
        ponta = new THREE.Vector3(mao.x + f.dir * Math.max(0, f.comp), mao.y, 0.15);
        if (f.comp <= 0) f.fim = true;
      }
      // a faixa é um retângulo branco esticado da mão até a ponta, com uma ondinha
      const u = f.vis.userData, dx = ponta.x - mao.x, dy = ponta.y - mao.y, len = Math.max(0.01, Math.hypot(dx, dy));
      u.tira.position.set((mao.x + ponta.x) / 2, (mao.y + ponta.y) / 2, 0.15);
      u.tira.scale.set(len, 1, 1);
      u.tira.rotation.set(Math.sin(f.t * 30) * 0.4, 0, Math.atan2(dy, dx));
      u.ponta.position.copy(ponta); u.ponta.rotation.z = f.t * 12;
      u.ponta.visible = f.fase !== 'puxa';
    }
    for (const f of this.faixas.filter((x) => x.fim)) cena.remove(f.vis);
    this.faixas = this.faixas.filter((x) => !x.fim);
  },

  // Espinha: cresce embaixo do oponente (dá tempo de sair) e estoura feito vulcão de gosma verde.
  criarEspinha(dono, alvo) {
    const vis = criarEspinha();
    vis.position.set(alvo.x, 0, 0.05);
    this.espinhas.push({ vis, dono, x: alvo.x, t: 0, fase: 'cresce' });
    Som.borbulha();
  },

  atualizarEspinhas(dt) {
    for (const e of this.espinhas) {
      e.t += dt;
      const u = e.vis.userData;
      if (e.fase === 'cresce') {
        const k = Math.min(1, e.t / 0.6);
        u.corpo.scale.set(0.3 + k * 0.7, (0.2 + k * 0.8) * (1 + Math.sin(e.t * 40) * 0.04 * k), 0.3 + k * 0.7);
        if (e.t >= 0.6) {
          e.fase = 'estoura'; e.t = 0; u.corpo.visible = false; u.cratera.visible = true;
          Som.estouro(); tremor = Math.max(tremor, 0.3);
          const alvo = e.dono === this.p1 ? this.p2 : this.p1;
          if (Math.abs(alvo.x - e.x) < 0.85 && alvo.y < 1.6 && !alvo.invulneravel()) {
            const antigo = e.dono.lado; e.dono.lado = Math.sign(alvo.x - e.dono.x) || antigo;
            this.aplicarGolpe(e.dono, alvo, GOLPE_ESPINHA, new THREE.Vector3(alvo.x, 0.9, 0.3));
            e.dono.lado = antigo;
          }
          for (let i = 0; i < 18; i++) this.gosmas.push(criarGosma(e.x, 0.3, (Math.random() - 0.5) * 3, 6 + Math.random() * 6));
        }
      } else {
        // jato de gosma subindo por um tempinho
        if (e.t < 0.6) for (let i = 0; i < 4; i++) emitir(new THREE.Vector3(e.x + (Math.random() - 0.5) * 0.5, 0.3 + Math.random() * 0.5, 0.1),
          { cor: Math.random() < 0.6 ? 0x6bff3a : 0xc8ff4a, vida: 0.6, vx: (Math.random() - 0.5) * 1.5, vy: 5 + Math.random() * 5, tam: 0.35 + Math.random() * 0.3 });
        u.cratera.material.opacity = Math.max(0, 0.85 - e.t / 3);
        if (e.t > 3) e.fim = true;
      }
    }
    for (const e of this.espinhas.filter((x) => x.fim)) cena.remove(e.vis);
    this.espinhas = this.espinhas.filter((x) => !x.fim);
    // bolotas de gosma caindo
    for (const g of this.gosmas) {
      g.vy -= 16 * dt; g.m.position.x += g.vx * dt; g.m.position.y += g.vy * dt;
      if (g.m.position.y < 0.05) { g.m.position.y = 0.03; g.vx = 0; g.vy = 0; g.m.scale.y = 0.25; g.chao = (g.chao || 0) + dt; }
      if (g.chao > 1.5) g.fim = true;
    }
    for (const g of this.gosmas.filter((x) => x.fim)) cena.remove(g.m);
    this.gosmas = this.gosmas.filter((x) => !x.fim);
  },

  // Onda: uma onda do mar sai das mãos e corre pelo chão até o oponente; quem leva fica lento.
  soltarOnda(dono) {
    const vis = criarOnda(dono.lado);
    const x = dono.x + dono.lado * 0.7;
    vis.position.set(x, 0, 0.1);
    this.ondas.push({ vis, dono, dir: dono.lado, x, t: 0, acertou: false });
    Som.onda();
  },

  atualizarOndas(dt) {
    for (const o of this.ondas) {
      o.t += dt; o.x += o.dir * 8.5 * dt;
      const cresce = Math.min(1, o.t / 0.25);
      o.vis.position.x = o.x; o.vis.scale.set(1, cresce * (1 + Math.sin(o.t * 14) * 0.06), 1);
      o.vis.userData.espuma.position.y = Math.sin(o.t * 20) * 0.04;
      for (let i = 0; i < 3; i++) emitir(new THREE.Vector3(o.x + o.dir * (0.1 + Math.random() * 0.4), (1.2 + Math.random() * 0.4) * cresce, 0.4 + Math.random() * 0.4),
        { cor: Math.random() < 0.6 ? 0xffffff : 0x8fe0ff, vida: 0.4, vx: o.dir * 4, vy: Math.random() * 2, tam: 0.28 });
      const alvo = o.dono === this.p1 ? this.p2 : this.p1;
      if (!o.acertou && Math.abs(alvo.x - o.x) < 0.6 && alvo.y < 1.6 && !alvo.invulneravel()) {
        o.acertou = true;
        const antigo = o.dono.lado; o.dono.lado = o.dir;
        if (this.aplicarGolpe(o.dono, alvo, GOLPE_ONDA, new THREE.Vector3(alvo.x, 1.0, 0.3))) alvo.lentidao = 3.5;
        o.dono.lado = antigo;
        Som.splash();
      }
      if (Math.abs(o.x) > LIMITE + 4 || o.t > 2.2) o.fim = true;
    }
    for (const o of this.ondas.filter((x) => x.fim)) cena.remove(o.vis);
    this.ondas = this.ondas.filter((x) => !x.fim);
  },

  limparMagias() {
    for (const lista of ['faixas', 'espinhas', 'ondas']) { for (const o of this[lista]) cena.remove(o.vis); this[lista] = []; }
    for (const g of this.gosmas) cena.remove(g.m);
    this.gosmas = [];
    for (const p of this.pernas) cena.remove(p.vis);
    this.pernas = [];
    limparParticulas();
    for (const l of this.latas) { l.vis.grupo.visible = l.vis.aviso.visible = l.vis.sombra.visible = false; this.latasLivres.push(l.vis); }
    this.latas = [];
    for (const p of this.patinetes) cena.remove(p.vis);
    this.patinetes = [];
  },

  atualizarLaser(dono, alvo, ligado, dt) {
    if (!dono.laserVis) dono.laserVis = criarLaser();
    const L = dono.laserVis, u = L.userData;
    if (!ligado) { L.visible = false; u.luz.intensity = 0; dono.laserT = 0; return; }
    dono.laserT = (dono.laserT || 0) + dt;
    const a = dono.posOsso('E'), b = dono.posOsso('D');
    const origem = a.add(b).multiplyScalar(0.5);
    origem.x += dono.lado * 0.12;
    L.visible = true;
    L.position.copy(origem);
    L.rotation.y = dono.lado > 0 ? 0 : Math.PI;
    const comp = Math.min(15, dono.laserT * 90);
    const pulso = 1 + Math.sin(dono.laserT * 40) * 0.12;
    const abre = Math.min(1, dono.laserT * 8);
    u.fora.scale.set(comp, 0.42 * pulso * abre, 0.42 * pulso * abre);
    u.meio.scale.set(comp, 0.24 * abre, 0.24 * abre);
    u.nucleo.scale.set(comp, 0.07 * abre, 0.07 * abre);
    u.espiral.scale.set(1, 0.26 * abre, 0.26 * abre);
    u.espiral.children.forEach((r, i) => { r.visible = r.position.x < comp; r.scale.setScalar(1 + Math.sin(dono.laserT * 30 + i) * 0.2); });
    u.espiral.rotation.x += dt * 12;
    u.boca.scale.setScalar(1.2 * pulso * abre);
    u.luz.intensity = 22 * abre; u.luz.position.set(1.5, 0, 0.5);
    tremor = Math.max(tremor, 0.06);
    // dano em pulsos enquanto o oponente estiver na frente e não tiver pulado por cima
    dono.proxTick -= dt;
    const dx = (alvo.x - dono.x) * dono.lado;
    if (dono.proxTick <= 0 && dx > 0 && alvo.y < 0.75 && !alvo.invulneravel()) {
      dono.proxTick = 0.2; dono.ticks++;
      const g = dono.ticks >= 6 ? { ...GOLPE_LASER, dano: 7, derruba: true } : GOLPE_LASER;
      this.aplicarGolpe(dono, alvo, g, new THREE.Vector3(alvo.x - dono.lado * 0.25, origem.y, 0.3));
    }
  },

  mostrarCombo() {
    const cb = this.combo, el = $('combo');
    if (cb.n >= 2) {
      el.innerHTML = `${cb.n} GOLPES<small>${cb.dano} de dano</small>`;
      el.style.left = cb.atacante === this.p1 ? '' : 'auto';
      el.style.right = cb.atacante === this.p1 ? '' : 'max(16px, env(safe-area-inset-right))';
      el.classList.add('on');
    }
    if (this.treino) $('tUltimo').textContent = `${cb.n} ${cb.n === 1 ? 'golpe' : 'golpes'} · ${cb.dano} dano`;
  },

  // ----- fluxo
  irMenu() {
    this.fase = 'menu'; this.podeLutar = false; this.pausado = false;
    this.limparLutadores();
    $('controles').classList.remove('on');
    mostrar('menu');
    iniciarHerois();
    focarMenu(menuFoco);
  },

  limparLutadores() {
    for (const k of ['p1', 'p2']) if (this[k]) { this[k].descartar(); this[k] = null; }
    this.bot = null;
    this.limparMagias();
  },

  irSelecao(modo) {
    if (modo) { this.modo = modo; this.treino = modo === 'treino'; }
    this.limparLutadores();
    this.fase = 'selecao'; this.selConfirmado = false; this.podeLutar = false;
    $('selModo').textContent = this.treino ? 'TREINO' : 'CONTRA BOT';
    $('faixaJogo').textContent = 'RESENHA FIGHTERS · '.repeat(8);
    this.montarGrade();
    this.voltarParaP1();
    $('controles').classList.remove('on');
    mostrar('selecao');
  },

  // Etapa 1: você escolhe o seu lutador. Etapa 2: você escolhe o oponente.
  voltarParaP1() {
    this.selEtapa = 'p1';
    $('faixaTitulo').textContent = 'ESCOLHA SEU LUTADOR · '.repeat(8);
    $('selDica').textContent = '1P · toque para ver · toque de novo para escolher';
    [...$('grade').children].forEach((s) => s.classList.remove('cpu'));
    this.definirP2(null);
    this.moverCursor(Math.max(0, GRADE.indexOf(this.escolhaP1)), true);
  },

  rotuloP2() { return this.treino ? 'BONECO' : 'CPU'; },

  montarGrade() {
    const g = $('grade'); g.innerHTML = '';
    GRADE.forEach((v, i) => {
      const s = document.createElement('button');
      if (typeof v === 'number') {
        s.className = 'slot';
        const img = document.createElement('img'); img.src = artes.rosto[v] || ''; img.alt = '';
        const t = document.createElement('span'); t.textContent = ELENCO[v].curto;
        s.append(img, t);
      } else if (v === 'aleatorio') { s.className = 'slot aleatorio'; s.innerHTML = '<b>?</b><span>SORTEAR</span>'; }
      else { s.className = 'slot bloqueado'; s.innerHTML = '<b>?</b><span>EM BREVE</span>'; }
      s.addEventListener('click', () => {
        Som.ligar();
        if (this.selConfirmado) return;
        if (v === null) { Som.defesa(); return; }
        const atual = this.selEtapa === 'p1' ? this.cursor : this.cursor2;
        if (atual === i) this.confirmarSelecao(); else this.moverCursor(i);
      });
      g.appendChild(s);
    });
  },

  // Retrato grande (busto) e corpo inteiro de um lado da seleção
  mostrarLado(lado, indice) {
    const busto = $('busto' + lado), corpo = $('corpo' + lado);
    if (indice === null) { busto.style.visibility = corpo.style.visibility = 'hidden'; return; }
    busto.style.visibility = corpo.style.visibility = 'visible';
    busto.src = artes.busto[indice]; corpo.src = artes.corpo[indice];
    busto.classList.remove('entra'); void busto.offsetWidth; busto.classList.add('entra');
  },

  definirP2(indice) {
    const misterio = indice === null || indice === 'aleatorio';
    $('misterioP2').style.display = misterio ? '' : 'none';
    this.mostrarLado('P2', misterio ? null : indice);
    const nome = indice === null ? '???' : indice === 'aleatorio' ? 'SORTEAR' : this.treino ? 'BONECO (' + ELENCO[indice].curto + ')' : ELENCO[indice].nome;
    $('selNomeP2').textContent = nome;
    $('faixaP2').textContent = `${this.rotuloP2()} ${nome} · `.repeat(10);
  },

  moverCursor(i, silencioso) {
    if (GRADE[i] === null || GRADE[i] === undefined) return;
    const v = GRADE[i];
    const slots = [...$('grade').children];
    if (this.selEtapa === 'p2') {
      this.cursor2 = i;
      slots.forEach((s, k) => { s.classList.toggle('cpu', k === i); s.dataset.cpu = this.rotuloP2(); });
      this.definirP2(v);
    } else {
      this.cursor = i;
      slots.forEach((s, k) => s.classList.toggle('cursor', k === i));
      const nome = v === 'aleatorio' ? 'SORTEAR' : ELENCO[v].nome;
      $('selNomeP1').textContent = nome;
      $('faixaP1').textContent = `1P ${nome} · `.repeat(10);
      this.mostrarLado('P1', v === 'aleatorio' ? null : v);
    }
    if (!silencioso) Som.cursor();
  },

  confirmarSelecao() {
    if (this.selConfirmado) return;
    const validos = ELENCO.map((_, i) => i).filter((i) => !ELENCO[i].fora);
    const sortear = () => validos[Math.floor(Math.random() * validos.length)];
    if (this.selEtapa === 'p1') {
      let v = GRADE[this.cursor];
      if (v === 'aleatorio') { v = sortear(); this.moverCursor(GRADE.indexOf(v), true); }
      this.escolhaP1 = v;
      Som.confirma();
      const b = $('bustoP1'); b.classList.remove('entra', 'flash'); void b.offsetWidth; b.classList.add('flash');
      // agora o jogador escolhe o oponente
      this.selEtapa = 'p2';
      $('faixaTitulo').textContent = 'ESCOLHA O OPONENTE · '.repeat(8);
      $('selDica').textContent = `${this.rotuloP2()} · escolha contra quem vai lutar`;
      const inicial = GRADE.indexOf(this.escolhaP2) >= 0 ? GRADE.indexOf(this.escolhaP2) : this.cursor;
      this.moverCursor(inicial, true);
      return;
    }
    let v = GRADE[this.cursor2];
    if (v === 'aleatorio') { v = sortear(); this.moverCursor(GRADE.indexOf(v), true); }
    this.escolhaP2 = v; this.definirP2(v);
    this.selConfirmado = true;
    Som.confirma();
    const b2 = $('bustoP2'); b2.classList.remove('entra'); void b2.offsetWidth; b2.classList.add('flash');
    setTimeout(() => { if (this.fase === 'selecao') this.irMapas(); }, 700);
  },

  voltarSelecao() {
    if (this.fase !== 'selecao' || this.selConfirmado) return;
    if (this.selEtapa === 'p2') { this.voltarParaP1(); Som.cursor(); } else this.irMenu();
  },

  // ----- escolha do mapa
  irMapas() {
    this.fase = 'mapas';
    const lista = $('mapaLista'); lista.innerHTML = '';
    [...MAPAS.map((m, i) => i), 'aleatorio'].forEach((i) => {
      const b = document.createElement('button');
      b.className = 'mapa-item' + (i === 'aleatorio' ? ' aleatorio' : '');
      if (i === 'aleatorio') b.innerHTML = '<span class="mini">?</span><b>Sortear mapa</b>';
      else {
        const img = document.createElement('img'); img.src = previas[i] || ''; img.alt = ''; img.className = 'mini';
        const t = document.createElement('b'); t.textContent = MAPAS[i].nome;
        b.append(img, t);
      }
      b.addEventListener('click', () => { Som.ligar(); if (this.mapaCursor === i) this.confirmarMapa(); else this.moverMapa(i); });
      lista.appendChild(b);
    });
    this.moverMapa(this.mapaCursor ?? 0, true);
    mostrar('mapas');
  },

  moverMapa(i, silencioso) {
    this.mapaCursor = i;
    const itens = [...$('mapaLista').children];
    const pos = i === 'aleatorio' ? MAPAS.length : i;
    itens.forEach((b, k) => b.classList.toggle('foco', k === pos));
    itens[pos].scrollIntoView({ block: 'nearest' });
    const prev = $('mapaPrevia');
    if (i === 'aleatorio') { prev.removeAttribute('src'); prev.classList.add('vazia'); $('mapaNome').textContent = 'Sortear mapa'; $('mapaDesc').textContent = 'Deixa a sorte escolher onde vai ser a resenha.'; }
    else {
      prev.classList.remove('vazia'); prev.src = previas[i] || '';
      prev.classList.remove('entra'); void prev.offsetWidth; prev.classList.add('entra');
      $('mapaNome').textContent = MAPAS[i].nome; $('mapaDesc').textContent = MAPAS[i].desc;
    }
    if (!silencioso) Som.cursor();
  },

  passoMapa(d) {
    const ordem = [...MAPAS.map((m, i) => i), 'aleatorio'];
    const pos = ordem.indexOf(this.mapaCursor);
    this.moverMapa(ordem[(pos + d + ordem.length) % ordem.length]);
  },

  confirmarMapa() {
    if (this.fase !== 'mapas') return;
    this.mapa = this.mapaCursor === 'aleatorio' ? Math.floor(Math.random() * MAPAS.length) : this.mapaCursor;
    Som.confirma();
    this.irVS();
  },

  irVS() {
    this.fase = 'vs'; this.faseT = 0;
    const p1 = ELENCO[this.escolhaP1], p2 = ELENCO[this.escolhaP2];
    $('vsBustoP1').src = artes.busto[this.escolhaP1]; $('vsBustoP2').src = artes.busto[this.escolhaP2];
    $('vsNomeP1').textContent = p1.assinatura;
    $('vsNomeP2').textContent = this.treino ? 'Boneco' : p2.assinatura;
    $('vsGolpeP1').textContent = p1.magia;
    $('vsGolpeP2').textContent = this.treino ? 'Saco de pancada' : p2.magia;
    $('vsMapa').textContent = MAPAS[this.mapa ?? 0].nome;
    mostrar('vs');
    Som.queda(); setTimeout(() => this.fase === 'vs' && Som.anuncio(true), 450);
  },

  iniciarPartida() {
    this.limparLutadores();
    ativarMapa(this.mapa ?? 0);
    this.p1 = new Lutador(this.escolhaP1); this.p2 = new Lutador(this.escolhaP2);
    cena.add(this.p1.raiz, this.p2.raiz);
    this.p1.ctrl = controleJogador;
    this.vitorias = [0, 0]; this.round = 1;
    const n1 = ELENCO[this.escolhaP1].nome, n2 = this.treino ? 'BONECO' : ELENCO[this.escolhaP2].nome;
    document.querySelector('.lado.p1 .nome').textContent = n1;
    document.querySelector('.lado.p2 .nome').textContent = n2 + (this.treino ? '' : ' (CPU)');
    $('treinoPainel').classList.toggle('on', this.treino);
    $('tUltimo').textContent = '0 golpes · 0 dano';
    $('relogio').style.visibility = 'visible';
    this.atualizarBoneco();
    mostrar('hud');
    $('controles').classList.toggle('on', TOQUE);
    this.prepararRound(true);
  },

  atualizarBoneco() {
    this.bot = (!this.treino || this.modoBoneco === 'bot') ? new Bot(this.p2, this.p1, 1) : null;
    this.p2.ctrl.firme = this.treino && this.modoBoneco === 'defende';
    $('tModo').textContent = 'Boneco: ' + { parado: 'PARADO', defende: 'DEFENDE', bot: 'LUTA' }[this.modoBoneco];
  },

  prepararRound(comIntro) {
    this.p1.preparar(-1.7, 1); this.p2.preparar(1.7, -1);
    this.p1.ctrl = controleJogador; controleJogador.limpar();
    this.tempo = 60; this.podeLutar = false; this.combo.n = 0; this.combo.t = 0;
    this.limparMagias();
    $('combo').classList.remove('on');
    this.atualizarHud(true);
    this.faseT = 0;
    if (comIntro) {
      this.fase = 'intro'; this.introEtapa = -1;
      const sorteia = () => ENTRADAS[Math.floor(Math.random() * ENTRADAS.length)];
      this.entradaP1 = sorteia(); this.entradaP2 = sorteia();
      this.p1.x = -1.7 - Lutador.distanciaEntrada(this.entradaP1);
      this.p2.x = 1.7 + Lutador.distanciaEntrada(this.entradaP2);
      this.p1.sincronizar(); this.p2.sincronizar();
      const t1 = this.entradaP1.dur + 0.35, t2 = t1 + this.entradaP2.dur + 0.35;
      this.introTempos = [t1, t2, t2 + 1.0];
    }
    else { this.fase = 'anuncio'; this.anuncioEtapa = -1; }
  },

  nocaute(vencedor, perdedor) {
    this.podeLutar = false; this.fase = 'ko'; this.faseT = 0; this.lento = 0.3;
    this.vencedorRound = vencedor;
    anunciar('K.O.!', '', true); Som.anuncio(true);
  },

  tempoEsgotado() {
    this.podeLutar = false; this.fase = 'ko'; this.faseT = 0.6;
    const v = this.p1.vida === this.p2.vida ? null : this.p1.vida > this.p2.vida ? this.p1 : this.p2;
    this.vencedorRound = v;
    anunciar('TEMPO!', '', true); Som.anuncio(false);
  },

  fimDoRound() {
    const v = this.vencedorRound;
    if (v === this.p1) this.vitorias[0]++; else if (v === this.p2) this.vitorias[1]++;
    this.atualizarHud(true);
    if (v) { v.mudar('vitoria'); v.ctrl.limpar(); v.vx = 0; v.tocar('Scheming_Hand_Rub', { fade: 0.35 }); }
    const quem = v === this.p1 ? 'VOCÊ VENCEU O ROUND' : v ? 'CPU VENCEU O ROUND' : 'EMPATE';
    anunciar(v === this.p1 ? 'VITÓRIA' : v ? 'DERROTA' : 'EMPATE', quem, true);
    this.fase = 'fimRound'; this.faseT = 0;
  },

  depoisDoRound() {
    limparAnuncio();
    const [a, b] = this.vitorias;
    if (a >= 2 || b >= 2 || this.round >= 5) {
      this.fase = 'fim'; this.faseT = 0; this.podeLutar = false; this.fimMostrado = false;
      $('fimTitulo').textContent = a > b ? 'VOCÊ VENCEU!' : a < b ? 'VOCÊ PERDEU!' : 'EMPATE!';
      $('controles').classList.remove('on');
      // o campeão dança; o painel aparece depois de alguns segundos
      this.campeao = a > b ? this.p1 : a < b ? this.p2 : null;
      if (this.campeao) { this.campeao.dancar(); anunciar(this.campeao === this.p1 ? 'VOCÊ VENCEU!' : 'CPU VENCEU!', 'FIM DE LUTA', true); }
      return;
    }
    this.round++;
    this.prepararRound(false);
  },

  atualizarHud(tudo) {
    const lados = [this.p1, this.p2];
    document.querySelectorAll('.lado').forEach((el, i) => {
      const v = Math.max(0, lados[i].vida);
      el.querySelector('.cheia').style.width = v + '%';
      el.querySelector('.dano').style.width = v + '%';
      el.querySelector('.vida').classList.toggle('baixa', v < 30);
      if (tudo) el.querySelector('.vitorias').innerHTML = this.treino ? '' : `<i class="${this.vitorias[i] > 0 ? 'on' : ''}"></i><i class="${this.vitorias[i] > 1 ? 'on' : ''}"></i>`;
    });
    $('relogio').textContent = this.treino ? '∞' : Math.ceil(this.tempo);
    document.querySelectorAll('.especial').forEach((el, i) => {
      const f = lados[i], n = f.nivel();
      const base = n ? NIVEIS[n - 1] : 0, prox = NIVEIS[n];
      const k = n >= 3 ? 1 : (f.energia - base) / (prox - base);
      el.dataset.nivel = n;
      el.querySelector('b').textContent = n;
      el.querySelector('i').style.width = (k * 100) + '%';
    });
    const n1 = this.p1.nivel(), b1 = n1 ? NIVEIS[n1 - 1] : 0;
    const k1 = n1 >= 3 ? 1 : (this.p1.energia - b1) / (NIVEIS[n1] - b1);
    $('btnMagia').style.setProperty('--carga', k1); $('btnMagia').dataset.nivel = n1;
    $('btnMagia').classList.toggle('pronto', n1 > 0);
  },

  // ----- quadro a quadro
  atualizar(dtReal) {
    if (this.pausado) return;
    const dt = dtReal * this.lento;
    this.faseT += dtReal;
    switch (this.fase) {
      case 'vs': if (this.faseT > 3.2) this.iniciarPartida(); break;
      case 'intro': this.quadroIntro(dt); break;
      case 'anuncio': case 'luta': case 'ko': case 'fimRound': case 'fim': this.quadroLuta(dt, dtReal); break;
    }
    atualizarFaiscas(dtReal);
    atualizarParticulas(dt);
    atualizarRaios(dt);
  },

  // Abertura: cada lutador entra caminhando ou dançando, com a câmera acompanhando.
  quadroIntro(dt) {
    const t = this.faseT, p1 = this.p1, p2 = this.p2;
    for (const f of [p1, p2]) { f.atualizar(dt, f === p1 ? p2 : p1, this); f.sincronizar(dt); }
    const [t1, t2, t3] = this.introTempos;
    const etapa = t < t1 ? 0 : t < t2 ? 1 : t < t3 ? 2 : 3;
    if (etapa !== this.introEtapa) {
      this.introEtapa = etapa;
      if (etapa === 0) { p1.entrar(this.entradaP1, -1.7); anunciar(ELENCO[this.escolhaP1].nome, 'JOGADOR 1'); Som.anuncio(false); }
      if (etapa === 1) { p2.entrar(this.entradaP2, 1.7); anunciar(this.treino ? 'BONECO' : ELENCO[this.escolhaP2].nome, this.treino ? 'TREINO' : 'CPU'); Som.anuncio(false); }
    }
    const ar = Math.max(1, 1.5 / camera.aspect);
    if (etapa === 0 || etapa === 1) {
      const f = etapa === 0 ? p1 : p2;
      // câmera de lado-frente, um pouco à frente de quem está entrando
      camPosDesejada.set(f.x + f.lado * 2.1, 1.35, 3.3 * ar);
      camAlvoDesejado.set(f.x + f.lado * 0.35, 1.05, 0);
      if (t < 0.05) { camPos.copy(camPosDesejada).add(new THREE.Vector3(0, 2.5, 5)); camAlvo.copy(camAlvoDesejado); }
    } else if (etapa === 2) this.cameraLuta();
    else { this.fase = 'anuncio'; this.faseT = 0; this.anuncioEtapa = -1; }
  },

  pularIntro() {
    for (const [f, x] of [[this.p1, -1.7], [this.p2, 1.7]]) { f.preparar(x, Math.sign(-x)); }
    this.p1.ctrl = controleJogador;
    this.introEtapa = 2; this.faseT = this.introTempos[1];
  },

  cameraLuta() {
    const p1 = this.p1, p2 = this.p2;
    const meio = THREE.MathUtils.clamp((p1.x + p2.x) / 2, -LIMITE + 2.4, LIMITE - 2.4);
    const dist = Math.abs(p1.x - p2.x);
    const ar = Math.max(1, 1.7 / camera.aspect);
    const alto = Math.max(p1.y, p2.y) * 0.55; // sobe um pouco quando alguém voa alto
    camPosDesejada.set(meio, 1.6 + alto, (4.3 + dist * 0.55 + alto * 1.5) * ar);
    camAlvoDesejado.set(meio, 1.05 + alto, 0);
  },

  quadroLuta(dt, dtReal) {
    const p1 = this.p1, p2 = this.p2;
    // anúncios de começo de round
    if (this.fase === 'anuncio') {
      const etapa = this.faseT < 1.15 ? 0 : this.faseT < 2.0 ? 1 : 2;
      if (etapa !== this.anuncioEtapa) {
        this.anuncioEtapa = etapa;
        if (etapa === 0) { anunciar(this.treino ? 'TREINO' : `ROUND ${this.round}`, this.treino ? 'ARENA DE TESTE' : ''); Som.anuncio(false); }
        if (etapa === 1) { anunciar('LUTA!'); Som.anuncio(true); }
        if (etapa === 2) { this.fase = 'luta'; this.podeLutar = true; }
      }
    }
    if (this.fase === 'ko') {
      if (this.faseT > 1.0) this.lento = 1;
      if (this.faseT > 2.4) this.fimDoRound();
    }
    if (this.fase === 'fimRound' && this.faseT > 2.6) { this.depoisDoRound(); return; }

    // congelamento de impacto
    if (this.congelar > 0) { this.congelar -= dtReal; this.cameraLuta(); return; }

    if (this.bot) this.bot.atualizar(dt, this);
    if (this.treino && this.modoBoneco === 'defende') { p2.ctrl.esq = p2.lado > 0; p2.ctrl.dir = p2.lado < 0; p2.ctrl.baixo = p1.golpe === 'varrido'; }
    else if (this.treino && this.modoBoneco === 'parado') { p2.ctrl.esq = p2.ctrl.dir = false; }

    p1.atualizar(dt, p2, this); p2.atualizar(dt, p1, this);
    this.atualizarLatas(dt);
    this.atualizarPatinetes(dt);
    this.atualizarPernas(dt);
    this.atualizarFaixas(dt);
    this.atualizarEspinhas(dt);
    this.atualizarOndas(dt);

    // colisão de corpos e limites
    for (const f of [p1, p2]) f.x = THREE.MathUtils.clamp(f.x, -LIMITE, LIMITE);
    const dx = p2.x - p1.x;
    if (Math.abs(dx) < DIST_CORPO && p1.y < 0.9 && p2.y < 0.9 && !p1.invulneravel() && !p2.invulneravel() && !p1.atravessa && !p2.atravessa) {
      const s = Math.sign(dx) || 1, falta = DIST_CORPO - Math.abs(dx);
      let a = falta / 2, b = falta / 2;
      if (p1.x - s * a < -LIMITE || p1.x - s * a > LIMITE) { a = 0; b = falta; }
      if (p2.x + s * b < -LIMITE || p2.x + s * b > LIMITE) { b = 0; a = falta; }
      p1.x -= s * a; p2.x += s * b;
    }
    for (const f of [p1, p2]) { f.x = THREE.MathUtils.clamp(f.x, -LIMITE, LIMITE); f.sincronizar(dt); }

    // combo e treino
    const cb = this.combo;
    if (cb.t > 0 && cb.alvo && (LIVRES.has(cb.alvo.estado) || cb.alvo.estado === 'defesa')) {
      cb.t -= dt;
      if (cb.t <= 0) $('combo').classList.remove('on');
    }
    if (this.treino && this.podeLutar) {
      for (const f of [p1, p2]) {
        if (f.vida < 100 && (cb.t <= 0 || cb.alvo !== f) && LIVRES.has(f.estado)) f.vida = Math.min(100, f.vida + dt * 120);
        if (LIVRES.has(f.estado)) f.energia = ENERGIA_MAX; // no treino a barra de magia fica sempre cheia
      }
    }
    // relógio
    if (this.fase === 'luta' && !this.treino) {
      this.tempo -= dt;
      if (this.tempo <= 0) { this.tempo = 0; this.tempoEsgotado(); }
    }
    this.atualizarHud(false);
    if (this.fase === 'fim') this.cameraFim();
    else this.cameraLuta();
  },

  cameraFim() {
    if (!this.fimMostrado && (this.faseT > 3.5 || !this.campeao)) {
      this.fimMostrado = true; limparAnuncio(); mostrar('hud', 'fim');
    }
    const w = this.campeao;
    if (!w) return this.cameraLuta();
    const ang = Math.sin(this.faseT * 0.35) * 0.8;
    const ar = Math.max(1, 1.5 / camera.aspect);
    camPosDesejada.set(w.x + Math.sin(ang) * 3.2, 1.4, Math.cos(ang) * 3.2 * ar);
    camAlvoDesejado.set(w.x - (this.fimMostrado && camera.aspect > 1 ? 1.1 : 0), 1.0, 0);
  },
};

// ---------------------------------------------------------------- Retratos da grade
// Artes desenhadas a partir do próprio modelo 3D: rosto (grade), busto (seleção e VS),
// corpo inteiro (seleção) e o herói do menu principal.
const artes = { rosto: [], busto: [], corpo: [], heroi: null, herois: [] };
// Poses que se revezam no menu principal: lutador, animação, instante, giro do corpo, matiz do fundo (graus) e cor da luz de contorno.
const POSES_MENU = [
  { modelo: 'gustavo', indice: 0, clipe: 'mage_soell_cast_3', t: 1.3, giro: -0.55, matiz: 0, luz: 0xff4a1c },
  { modelo: 'marcos', clipe: 'Archery_Shot_2', t: 1.0, giro: -2.3, matiz: 205, luz: 0x2a8bff },
  { modelo: 'gustavo', indice: 0, clipe: 'Charged_Upward_Slash', t: 1.15, giro: -0.7, matiz: 28, luz: 0xff9a1a },
  { modelo: 'marcos', clipe: 'Rising_Flying_Kick', t: 0.45, giro: -1.0, matiz: 115, luz: 0x3cff6a },
  { modelo: 'gustavo', indice: 0, clipe: 'Jojo_pointing', t: 1.9, giro: -0.9, matiz: 270, luz: 0xb04aff },
  { modelo: 'pietro', clipe: 'Charged_Spell_Cast_1', t: 2.45, giro: -1.0, matiz: 175, luz: 0x2ae0e0 },
  { modelo: 'pietro', clipe: 'Charged_Spell_Cast', t: 1.8, giro: -0.6, matiz: 320, luz: 0xff4ad0 },
];
function gerarArtes() {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
  r.setClearColor(0x000000, 0);
  const c = new THREE.Scene();
  c.add(new THREE.HemisphereLight(0xffe2c8, 0x2a0c08, 0.9));
  const chave = new THREE.DirectionalLight(0xffe0c0, 3.2); chave.position.set(1.5, 2.5, 3); c.add(chave);
  const contra = new THREE.DirectionalLight(0xff4a1c, 4.5); contra.position.set(-2.5, 1.5, -2); c.add(contra);
  const contra2 = new THREE.DirectionalLight(0xffb070, 2.5); contra2.position.set(2.5, 1, -2.5); c.add(contra2);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 20);
  const foto = (w, h, pos, alvo, fov = 30) => {
    r.setSize(w, h, false); cam.aspect = w / h; cam.fov = fov; cam.updateProjectionMatrix();
    cam.position.set(...pos); cam.lookAt(...alvo);
    r.render(c, cam);
    return r.domElement.toDataURL('image/png');
  };
  const posar = (luta, clipe, t, giro) => {
    luta.mixer.stopAllAction();
    const a = luta.acoes[clipe]; a.reset().play(); luta.mixer.setTime(t);
    luta.vira.rotation.y = giro; luta.raiz.updateMatrixWorld(true);
  };
  ELENCO.forEach((f, i) => {
    if (f.fora) return;
    const luta = new Lutador(i);
    c.add(luta.raiz);
    // a câmera mira a cabeça de verdade (na guarda ela fica mais baixa e para o lado)
    const cabeca = () => luta.ossos.C.getWorldPosition(new THREE.Vector3());
    posar(luta, 'Idle_10', 0.6, 0.3);
    let h = cabeca();
    artes.rosto[i] = foto(192, 192, [h.x + 0.16, h.y + 0.14, h.z + 0.95], [h.x, h.y + 0.1, h.z]);
    posar(luta, 'Idle_10', 0.6, 0.55);
    h = cabeca();
    artes.busto[i] = foto(560, 720, [h.x + 0.2, h.y - 0.1, h.z + 1.75], [h.x + 0.04, h.y - 0.28, h.z], 34);
    artes.corpo[i] = foto(220, 400, [h.x + 0.2, 1.0, 4.4], [h.x, 0.9, 0], 28);
    c.remove(luta.raiz); luta.descartar();
  });
  // heróis do menu: enquadra o corpo inteiro de cada pose
  const caixa = new THREE.Box3(), centro = new THREE.Vector3(), tam = new THREE.Vector3();
  const luzContra = contra.color.getHex();
  for (const pose of POSES_MENU) {
    const i = pose.indice ?? ELENCO.findIndex((f) => (f.modelo || 'gustavo') === pose.modelo);
    if (i < 0 || ELENCO[i].fora) continue;
    const luta = new Lutador(i);
    c.add(luta.raiz);
    posar(luta, pose.clipe, pose.t, pose.giro);
    caixa.setFromObject(luta.modelo, true); caixa.getCenter(centro); caixa.getSize(tam);
    const fov = 34, dist = (Math.max(tam.y, tam.x * 900 / 820) / 2) / Math.tan(THREE.MathUtils.degToRad(fov / 2)) * 1.16;
    contra.color.setHex(pose.luz);
    artes.herois.push({ img: foto(820, 900, [centro.x - 0.25, centro.y + 0.1, centro.z + dist], [centro.x, centro.y, centro.z], fov), matiz: pose.matiz });
    c.remove(luta.raiz); luta.descartar();
  }
  contra.color.setHex(luzContra);
  artes.heroi = artes.herois[0]?.img || null;
  r.dispose(); r.forceContextLoss();
}

// Menu: o lutador desliza devagar para a esquerda e troca por outro, com outra pose e outra cor no fundo.
let heroiAtual = -1, heroiCamada = 0, heroiTimer = null;
function trocarHeroi() {
  if (jogo.fase !== 'menu') { clearInterval(heroiTimer); heroiTimer = null; return; }
  const lista = artes.herois; if (!lista.length) return;
  heroiAtual = (heroiAtual + 1) % lista.length;
  const h = lista[heroiAtual];
  const sai = $(heroiCamada ? 'menuHeroi2' : 'menuHeroi'), entra = $(heroiCamada ? 'menuHeroi' : 'menuHeroi2');
  heroiCamada = 1 - heroiCamada;
  sai.classList.remove('entra'); sai.classList.add('sai');
  entra.src = h.img; entra.classList.remove('sai', 'entra'); void entra.offsetWidth; entra.classList.add('entra');
  $('menu').style.setProperty('--matiz', h.matiz + 'deg');
}
function iniciarHerois() {
  if (heroiTimer) return;
  trocarHeroi();
  heroiTimer = setInterval(trocarHeroi, 5200);
}

// Pinceladas de tinta em SVG (fundo do menu e da tela de VS).
function pinceladas(tipo) {
  let semente = tipo === 'menu' ? 7 : 13;
  const rnd = () => ((semente = (semente * 16807) % 2147483647) / 2147483647);
  const id = 'pincel-' + tipo;
  const tracos = tipo === 'menu' ? [
    ['M 700 820 C 900 640 1150 520 1650 300', 170, '#8f0d07', 0.95],
    ['M 820 980 C 1050 760 1300 640 1700 560', 110, '#c41a0c', 0.85],
    ['M 600 120 C 900 200 1250 120 1650 40', 60, '#5a0704', 0.9],
    ['M 950 700 C 1150 600 1350 560 1650 520', 26, '#ff6a2a', 0.8],
    ['M -50 860 C 250 800 500 860 760 820', 90, '#000', 0.85],
  ] : [
    ['M 560 -40 C 760 300 840 600 1040 960', 210, '#0a0303', 0.95],
    ['M 200 980 C 500 760 900 700 1650 520', 90, '#7a0d05', 0.75],
    ['M -60 120 C 300 220 600 140 820 60', 120, '#1a0402', 0.85],
    ['M 980 900 C 1200 760 1420 760 1680 640', 140, '#1a0402', 0.85],
    ['M 700 480 C 900 420 1050 470 1200 380', 22, '#ffd27a', 0.6],
  ];
  let corpo = '';
  for (const [d, w, cor, op] of tracos) corpo += `<path d="${d}" stroke="${cor}" stroke-width="${w}" stroke-opacity="${op}" fill="none" stroke-linecap="round" filter="url(#${id})"/>`;
  for (let k = 0; k < 70; k++) {
    const [d] = tracos[k % tracos.length];
    const nums = d.match(/-?\d+/g).map(Number);
    const x = nums[nums.length - 2] * rnd() + nums[0] * (1 - rnd()) * 0.6, y = nums[nums.length - 1] * rnd() + nums[1] * (1 - rnd()) * 0.6;
    corpo += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(2 + rnd() * rnd() * 22).toFixed(1)}" fill="${tipo === 'menu' && rnd() > 0.4 ? '#a10f08' : '#000'}" opacity="${(0.5 + rnd() * 0.5).toFixed(2)}"/>`;
  }
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><filter id="${id}" x="-20%" y="-20%" width="140%" height="140%">
<feTurbulence type="fractalNoise" baseFrequency="0.022 0.06" numOctaves="3" seed="${semente}"/><feDisplacementMap in="SourceGraphic" scale="55"/></filter></defs>${corpo}</svg>`;
}
document.querySelectorAll('[data-tinta]').forEach((el) => { el.innerHTML = pinceladas(el.dataset.tinta); });

// Menu principal: foco por toque, mouse ou teclado
const itensMenu = [...document.querySelectorAll('#menuLista button')];
let menuFoco = 0;
function focarMenu(i) {
  menuFoco = (i + itensMenu.length) % itensMenu.length;
  itensMenu.forEach((b, k) => b.classList.toggle('foco', k === menuFoco));
  $('menuDesc').textContent = itensMenu[menuFoco].dataset.desc;
}
itensMenu.forEach((b, i) => b.addEventListener('pointerenter', () => { if (menuFoco !== i) { focarMenu(i); Som.cursor(); } }));

// ---------------------------------------------------------------- Entradas
const teclas = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
const cima = new Set(['ArrowUp', 'KeyW']), baixo = new Set(['ArrowDown', 'KeyS']);
const acoes = { KeyJ: 'soco', Space: 'soco', KeyK: 'chute', KeyL: 'magia' };
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  Som.ligar();
  const ok = e.code === 'Enter' || e.code === 'KeyJ' || e.code === 'Space';
  if (jogo.fase === 'menu') {
    if ($('ajuda').classList.contains('ativa')) { if (ok || e.code === 'Escape') mostrar('menu'); return; }
    if (cima.has(e.code)) { focarMenu(menuFoco - 1); Som.cursor(); }
    if (baixo.has(e.code)) { focarMenu(menuFoco + 1); Som.cursor(); }
    if (ok) { e.preventDefault(); itensMenu[menuFoco].click(); }
    return;
  }
  if (jogo.fase === 'selecao' && !jogo.selConfirmado) {
    const passo = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, ArrowUp: -3, KeyW: -3, ArrowDown: 3, KeyS: 3 }[e.code];
    if (passo) {
      let i = jogo.cursor;
      for (let n = 0; n < GRADE.length; n++) { i = (i + passo + GRADE.length) % GRADE.length; if (GRADE[i] !== null) break; }
      jogo.moverCursor(i);
    }
    if (ok) jogo.confirmarSelecao();
    if (e.code === 'Escape') jogo.voltarSelecao();
    return;
  }
  if (jogo.fase === 'mapas') {
    const passo = { ArrowLeft: -1, KeyA: -1, ArrowUp: -1, KeyW: -1, ArrowRight: 1, KeyD: 1, ArrowDown: 1, KeyS: 1 }[e.code];
    if (passo) jogo.passoMapa(passo);
    if (ok) { e.preventDefault(); jogo.confirmarMapa(); }
    if (e.code === 'Escape') jogo.irSelecao();
    return;
  }
  if (jogo.fase === 'vs') { if (ok || e.code === 'Escape') jogo.iniciarPartida(); return; }
  const c = controleJogador;
  if (e.code in teclas) c.apertar(teclas[e.code]);
  if (cima.has(e.code)) { c.definirCima(true); e.preventDefault(); }
  if (baixo.has(e.code)) { c.definirBaixo(true); e.preventDefault(); }
  if (e.code in acoes) { c[acoes[e.code]] = true; e.preventDefault(); }
  if (e.code === 'Escape' || e.code === 'KeyP') alternarPausa();
});
addEventListener('keyup', (e) => {
  const c = controleJogador;
  if (e.code in teclas) c.soltar(teclas[e.code]);
  if (cima.has(e.code)) c.definirCima(false);
  if (baixo.has(e.code)) c.definirBaixo(false);
});
addEventListener('blur', () => controleJogador.limpar());

// Direcional de toque em cruz: um dedo desliza entre as 8 direções.
{
  const dpad = document.querySelector('.dpad');
  const setas = { e: dpad.querySelector('.s-esq'), d: dpad.querySelector('.s-dir'), c: dpad.querySelector('.s-cima'), b: dpad.querySelector('.s-baixo') };
  let dedo = null, h = 0;
  const c = controleJogador;
  const ler = (e) => {
    const r = dpad.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1;
    return { h: x < -0.3 ? -1 : x > 0.3 ? 1 : 0, cima: y < -0.42, baixo: y > 0.42 };
  };
  const definir = (v) => {
    if (v.h !== h) { if (h) c.soltar(h); h = v.h; if (h) c.apertar(h); }
    c.definirCima(v.cima); c.definirBaixo(v.baixo);
    setas.e.classList.toggle('on', h < 0); setas.d.classList.toggle('on', h > 0);
    setas.c.classList.toggle('on', v.cima); setas.b.classList.toggle('on', v.baixo);
  };
  dpad.addEventListener('pointerdown', (e) => { Som.ligar(); dedo = e.pointerId; dpad.setPointerCapture(dedo); definir(ler(e)); e.preventDefault(); });
  dpad.addEventListener('pointermove', (e) => { if (e.pointerId === dedo) definir(ler(e)); });
  const fim = (e) => { if (e.pointerId === dedo) { dedo = null; definir({ h: 0, cima: false, baixo: false }); } };
  dpad.addEventListener('pointerup', fim); dpad.addEventListener('pointercancel', fim);
  for (const [id, acao] of [['btnSoco', 'soco'], ['btnChute', 'chute'], ['btnMagia', 'magia']]) {
    const b = $(id);
    b.addEventListener('pointerdown', (e) => { Som.ligar(); c[acao] = true; b.classList.add('on'); e.preventDefault(); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => b.classList.remove('on'));
  }
}
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
document.addEventListener('contextmenu', (e) => e.preventDefault());

$('vs').addEventListener('pointerdown', () => { if (jogo.fase === 'vs' && jogo.faseT > 0.6) jogo.iniciarPartida(); });
// Pular a intro tocando na tela
canvas.addEventListener('pointerdown', () => { if (jogo.fase === 'intro' && jogo.faseT > 0.4 && jogo.introEtapa < 2) jogo.pularIntro(); });

function alternarPausa(forcar) {
  if (!['anuncio', 'luta', 'ko', 'fimRound', 'intro'].includes(jogo.fase)) return;
  jogo.pausado = forcar ?? !jogo.pausado;
  controleJogador.limpar();
  $('pausa').classList.toggle('ativa', jogo.pausado);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) alternarPausa(true); });

// Botões das telas
document.querySelectorAll('[data-modo]').forEach((b) => b.addEventListener('click', () => { Som.ligar(); Som.confirma(); jogo.irSelecao(b.dataset.modo); }));
$('btnComoJogar').onclick = () => { Som.ligar(); mostrar('menu', 'ajuda'); };
$('btnFecharAjuda').onclick = () => mostrar('menu');
$('ajuda').addEventListener('click', (e) => { if (e.target.id === 'ajuda') mostrar('menu'); });
$('btnTelaCheia').onclick = () => {
  const el = document.documentElement;
  if (!document.fullscreenElement) (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.then?.(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch?.(() => {});
  else document.exitFullscreen?.();
};
$('selVoltar').onclick = () => jogo.voltarSelecao();
$('mapaVoltar').onclick = () => jogo.irSelecao();
$('mapaOk').onclick = () => { Som.ligar(); jogo.confirmarMapa(); };
$('btnPausa').onclick = () => alternarPausa();
$('pContinuar').onclick = () => alternarPausa(false);
$('pReiniciar').onclick = () => { alternarPausa(false); jogo.iniciarPartida(); };
$('pPersonagem').onclick = () => { jogo.pausado = false; jogo.irSelecao(); };
$('pMenu').onclick = () => { jogo.pausado = false; jogo.irMenu(); };
$('fRevanche').onclick = () => jogo.iniciarPartida();
$('fPersonagem').onclick = () => jogo.irSelecao();
$('fMenu').onclick = () => jogo.irMenu();
$('girarOk').onclick = () => document.body.classList.add('retrato-ok');
$('tModo').onclick = () => {
  const ordem = ['parado', 'defende', 'bot'];
  jogo.modoBoneco = ordem[(ordem.indexOf(jogo.modoBoneco) + 1) % 3];
  jogo.p2.ctrl.limpar(); jogo.atualizarBoneco();
};
$('tReset').onclick = () => { jogo.p1.preparar(-1.7, 1); jogo.p2.preparar(1.7, -1); jogo.p1.ctrl = controleJogador; };

// ---------------------------------------------------------------- Laço principal
const relogio = new THREE.Clock();
const TELAS_OPACAS = new Set(['menu', 'selecao', 'mapas', 'vs']);
function quadro() {
  requestAnimationFrame(quadro);
  const dt = Math.min(relogio.getDelta(), 1 / 20);
  if (jogo.fase !== 'carregando') jogo.atualizar(dt);
  if (mapaAtual && mapaAtual.atualizar && !TELAS_OPACAS.has(jogo.fase)) mapaAtual.atualizar(dt, relogio.elapsedTime);
  const k = 1 - Math.pow(0.0008, dt);
  camPos.lerp(camPosDesejada, jogo.fase === 'menu' ? k * 0.5 : k);
  camAlvo.lerp(camAlvoDesejado, k);
  camera.position.copy(camPos);
  if (tremor > 0) {
    tremor = Math.max(0, tremor - dt * 1.6);
    const s = tremor * tremor * 0.6;
    camera.position.x += (Math.random() - 0.5) * s; camera.position.y += (Math.random() - 0.5) * s;
  }
  camera.lookAt(camAlvo);
  if (!TELAS_OPACAS.has(jogo.fase)) renderer.render(cena, camera);
}

// ---------------------------------------------------------------- Início
construirMapas();
ativarMapa(0);
quadro();
// Carrega os lutadores (Gustavo e Marcos) juntos; a barra mostra a soma dos dois.
const carga = {};
const atualizarBarra = () => {
  const v = Object.values(carga), total = v.reduce((a, b) => a + b.total, 0), feito = v.reduce((a, b) => a + b.loaded, 0);
  if (total) $('barraCarga').style.width = Math.round((feito / total) * 100) + '%';
};
const carregar = (nome, url) => new Promise((ok, falha) => new GLTFLoader().load(url, ok,
  (p) => { carga[nome] = { loaded: p.loaded, total: p.total || 0 }; atualizarBarra(); }, falha));
const urlDe = (meta, padrao) => document.querySelector(`meta[name=${meta}]`)?.content || padrao;
// Lutadores extras: usam as animações do Gustavo (mesmo esqueleto) mais as próprias.
const EXTRAS = {
  marcos: { arquivo: 'assets/marcos.glb', proprias: (n) => n.startsWith('Archery') },
  pietro: { arquivo: 'assets/pietro.glb', proprias: (n) => n === 'Resenha_teste' || n.startsWith('Charged_Spell_Cast') },
};
Promise.all([
  carregar('gustavo', urlDe('modelo', 'assets/midnight.glb')),
  ...Object.entries(EXTRAS).map(([nome, e]) => carregar(nome, urlDe(nome, e.arquivo)).catch((err) => { console.warn(nome, err); return null; })),
]).then(([g, ...extras]) => {
  gltf = g;
  prepararClipes(g.animations);
  MODELOS.gustavo = { cena: g.scene, animacoes: g.animations };
  Object.entries(EXTRAS).forEach(([nome, e], k) => {
    const m = extras[k];
    if (m) MODELOS[nome] = { cena: m.scene, animacoes: [...g.animations, ...m.animations.filter((c) => e.proprias(c.name))] };
    else { // não carregou: tira da grade e do sorteio
      const i = ELENCO.findIndex((f) => f.modelo === nome);
      ELENCO[i].fora = true; if (GRADE.includes(i)) GRADE[GRADE.indexOf(i)] = null;
    }
  });
  $('textoCarga').textContent = 'Preparando a arena…';
  setTimeout(() => {
    try { gerarArtes(); } catch (e) { console.warn('artes', e); }
    try { gerarPrevias(); } catch (e) { console.warn('previas', e); }
    for (const nome of ['lata', 'patinete']) {
      new GLTFLoader().load(urlDe(nome, `assets/${nome}.glb`),
        (m) => { props[nome] = m.scene; if (nome === 'lata') jogo.latasLivres.length = 0; }, undefined, (e) => console.warn(nome, e));
    }
    jogo.irMenu();
    camPos.set(3, 2, 6);
    window.__jogo = jogo; // ajuda a testar pelo console
  }, 30);
}).catch((e) => {
  $('textoCarga').textContent = 'Não foi possível carregar o lutador. Abra por um servidor (veja o LEIA-ME).';
  console.error(e);
});
