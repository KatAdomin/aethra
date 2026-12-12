// Resenha Fighters — jogo de luta 2.5D de teste (Three.js r160).
import * as THREE from './lib/three.module.min.js';
import { GLTFLoader } from './lib/GLTFLoader.js';
import * as SkeletonUtils from './lib/SkeletonUtils.js';

const $ = (id) => document.getElementById(id);
const TOQUE = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const LIMITE = 6.4;          // metade da largura jogável da arena
const DIST_CORPO = 0.72;     // distância mínima entre os lutadores
const GRAVIDADE = 16;

// ---------------------------------------------------------------- Elenco
const ELENCO = [
  { nome: 'MIDNIGHT', estilo: 'Boxeador da madrugada', cor: null },
  { nome: 'MIDNIGHT BRASA', estilo: 'Cor alternativa', cor: 0xff8a66 },
  { nome: 'MIDNIGHT GELO', estilo: 'Cor alternativa', cor: 0x86b8ff },
  null, null, null, // vagas para novos lutadores
];

// Combo de 3 socos. Tempos em segundos do clipe original.
const ATAQUES = [
  { clipe: 'Left_Jab_from_Guard', vel: 1.6, impacto: 0.46, cadeia: 0.6, fim: 1.25, dano: 6, alcance: 1.55, empurra: 0.16, stun: 0.42, mao: 'E', avanco: 0.12 },
  { clipe: 'Right_Jab_from_Guard', vel: 1.6, impacto: 0.55, cadeia: 0.7, fim: 1.2, dano: 8, alcance: 1.4, empurra: 0.18, stun: 0.48, mao: 'D', avanco: 0.18 },
  { clipe: 'Right_Uppercut_from_Guard', vel: 1.2, impacto: 0.6, cadeia: 99, fim: 0.98, dano: 14, alcance: 1.25, lanca: true, stun: 0, mao: 'D', avanco: 0.22 },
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

function criarArena() {
  cena.background = texturaCanvas(4, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#05020c'); gr.addColorStop(0.45, '#1d0b35'); gr.addColorStop(0.75, '#5a1747'); gr.addColorStop(1, '#ff6a3d');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  cena.fog = new THREE.Fog(0x2a0f3a, 18, 46);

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
  vento() { const f = this.ruidoF(0.16, 900, 1.2, 0.25); if (f) f.frequency.exponentialRampToValueAtTime(2600, this.ctx.currentTime + 0.14); },
  acerto(forte) { this.tom(forte ? 150 : 190, 45, forte ? 0.3 : 0.18, 0.9); this.ruidoF(forte ? 0.22 : 0.12, 1400, 0.7, forte ? 0.8 : 0.55); },
  defesa() { this.ruidoF(0.08, 3200, 3, 0.5); this.tom(900, 600, 0.06, 0.15, 'square'); },
  queda() { this.tom(90, 35, 0.35, 0.9); this.ruidoF(0.3, 400, 0.8, 0.5, 'lowpass'); },
  passo() { this.ruidoF(0.05, 250, 1, 0.12, 'lowpass'); },
  anuncio(alto) { this.tom(alto ? 330 : 220, alto ? 660 : 440, 0.35, 0.25, 'sawtooth'); this.tom(alto ? 495 : 330, alto ? 990 : 660, 0.35, 0.12, 'square'); },
  cursor() { this.tom(880, 1100, 0.05, 0.12, 'square'); },
  confirma() { this.tom(440, 1320, 0.25, 0.25, 'sawtooth'); },
};

// ---------------------------------------------------------------- Controles
class Controle {
  constructor() { this.esq = false; this.dir = false; this.soco = false; this.toques = []; }
  eixo() { return (this.dir ? 1 : 0) - (this.esq ? 1 : 0); }
  apertar(d) { if (d < 0) { if (!this.esq) this.toques.push(-1); this.esq = true; } else { if (!this.dir) this.toques.push(1); this.dir = true; } }
  soltar(d) { if (d < 0) this.esq = false; else this.dir = false; }
  limpar() { this.esq = this.dir = this.soco = false; this.toques.length = 0; }
}
const controleJogador = new Controle();

// ---------------------------------------------------------------- Modelo
let gltf = null;
const vTmp = new THREE.Vector3();
const suave = (k) => k * k * (3 - 2 * k);

class Lutador {
  constructor(indice) {
    this.indice = indice;
    this.ficha = ELENCO[indice];
    this.raiz = new THREE.Group();
    this.inclina = new THREE.Group(); this.raiz.add(this.inclina);
    this.vira = new THREE.Group(); this.inclina.add(this.vira);
    this.modelo = SkeletonUtils.clone(gltf.scene);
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
    for (const c of gltf.animations) this.acoes[c.name] = this.mixer.clipAction(c);
    this.maos = { E: this.modelo.getObjectByName('mixamorigLeftHand'), D: this.modelo.getObjectByName('mixamorigRightHand') };
    this.ctrl = new Controle();
    this.atual = null;
    this.preparar(0, 1);
  }

  preparar(x, lado) {
    this.x = x; this.y = 0; this.vx = 0; this.vy = 0;
    this.lado = lado; this.anguloVira = lado * Math.PI / 2;
    this.vida = 100; this.estado = 'idle'; this.tEstado = 0; this.t = 0;
    this.golpe = -1; this.fila = false; this.acertou = false; this.ventou = false;
    this.correndo = false; this.ultimaFrente = -9; this.ko = false; this.queda = 0;
    this.ctrl.limpar();
    this.mixer.stopAllAction(); this.atual = null;
    this.tocar('Idle_10', { fade: 0 });
    this.sincronizar();
  }

  tocar(nome, { loop = true, fade = 0.15, vel = 1, inicio = 0 } = {}) {
    const a = this.acoes[nome];
    if (this.atual === a && loop) { a.timeScale = vel; return; }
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

  mudar(estado) { this.estado = estado; this.tEstado = 0; }
  posMao(m) { return this.maos[m].getWorldPosition(vTmp).clone(); }
  invulneravel() { return this.estado === 'caido' || this.estado === 'levantando' || this.ko; }
  defendendo() {
    return (this.estado === 'idle' || this.estado === 'andar' || this.estado === 'defesa') && this.y === 0 && this.ctrl.eixo() * this.lado === -1;
  }

  atacar(i) {
    const a = ATAQUES[i];
    this.golpe = i; this.fila = false; this.acertou = false; this.ventou = false; this.correndo = false;
    this.mudar('ataque');
    this.tocar(a.clipe, { loop: false, fade: i ? 0.07 : 0.1, vel: a.vel });
  }

  apanhar(a, atacante, jogo) {
    this.vida = Math.max(0, this.vida - a.dano);
    if (jogo.treino && this.vida <= 0) this.vida = 1;
    this.golpe = -1; this.correndo = false;
    const morreu = this.vida <= 0;
    const afastar = atacante.lado;
    if (a.lanca || morreu) {
      this.ko = morreu;
      this.mudar('voando');
      this.vy = a.lanca ? 6.2 : 4.2; this.vx = afastar * (a.lanca ? 3.2 : 2.6); this.y = 0.001;
      this.tocar('Hit_Reaction_1', { loop: false, fade: 0.05, vel: 1.4 });
    } else {
      this.mudar('atordoado'); this.stun = a.stun;
      this.vx = afastar * a.empurra / 0.12;
      this.tocar('Hit_Reaction_1', { loop: false, fade: 0.05, vel: 1.7, inicio: 0.1 });
    }
  }

  atualizar(dt, oponente, jogo) {
    this.t += dt; this.tEstado += dt;
    const c = this.ctrl;
    const livre = this.estado === 'idle' || this.estado === 'andar' || this.estado === 'correr';
    const pode = jogo.podeLutar;

    if (pode && livre) {
      const l = Math.sign(oponente.x - this.x) || this.lado;
      if (l !== this.lado) { this.lado = l; this.correndo = false; }
    }
    // Corrida: dois toques rápidos para frente.
    for (const d of c.toques) {
      if (d === this.lado) {
        if (this.t - this.ultimaFrente < 0.32) this.correndo = true;
        this.ultimaFrente = this.t;
      }
    }
    c.toques.length = 0;
    const soco = c.soco; c.soco = false;
    const rel = c.eixo() * this.lado;
    if (rel !== 1) this.correndo = false;

    switch (this.estado) {
      case 'idle': case 'andar': case 'correr': case 'defesa': {
        if (this.estado === 'defesa') {
          this.x += this.vx * dt; this.vx *= Math.pow(0.0005, dt);
          if (this.tEstado < 0.22) break;
        }
        if (!pode) { this.vx = 0; if (this.estado !== 'idle') { this.mudar('idle'); this.tocar('Idle_10', { fade: 0.25 }); } break; }
        if (soco) { this.atacar(0); break; }
        if (rel === 1 && this.correndo) {
          if (this.estado !== 'correr') { this.mudar('correr'); this.tocar('Running', { fade: 0.12, vel: 1.15 }); }
          this.vx = this.lado * 4.6;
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
        break;
      }
      case 'ataque': {
        const a = ATAQUES[this.golpe];
        const ct = this.atual.time;
        if (soco && this.tEstado > 0.05) this.fila = true;
        if (ct < a.impacto) this.x += this.lado * (a.avanco * a.vel / a.impacto) * dt;
        if (!this.ventou && ct >= a.impacto - 0.15) { this.ventou = true; Som.vento(); }
        if (!this.acertou && ct >= a.impacto) { this.acertou = true; jogo.golpear(this, oponente, a); }
        if (this.fila && ct >= a.cadeia && this.golpe < ATAQUES.length - 1) this.atacar(this.golpe + 1);
        else if (ct >= a.fim) { this.golpe = -1; this.mudar('idle'); this.tocar('Idle_10', { fade: 0.25 }); }
        break;
      }
      case 'atordoado':
        this.x += this.vx * dt; this.vx *= Math.pow(0.0005, dt);
        if (this.tEstado >= this.stun) { this.mudar('idle'); this.tocar('Idle_10', { fade: 0.2 }); }
        break;
      case 'voando':
        this.vy -= GRAVIDADE * dt; this.y += this.vy * dt; this.x += this.vx * dt;
        this.queda = Math.min(Math.PI / 2, this.queda + dt * 3.4);
        if (this.y <= 0 && this.vy < 0) {
          this.y = 0; this.vx *= 0.25; this.mudar('caido');
          this.atual.paused = true;
          Som.queda(); tremor = Math.max(tremor, 0.25);
        }
        break;
      case 'caido':
        this.x += this.vx * dt; this.vx *= Math.pow(0.001, dt);
        this.queda = Math.min(Math.PI / 2, this.queda + dt * 6);
        if (!this.ko && this.tEstado > 0.65) { this.mudar('levantando'); this.tocar('Idle_10', { fade: 0.3 }); }
        break;
      case 'levantando':
        this.queda = Math.max(0, Math.PI / 2 * (1 - suave(Math.min(1, this.tEstado / 0.45))));
        if (this.tEstado > 0.45) { this.queda = 0; this.mudar('idle'); }
        break;
      case 'vitoria':
        if (this.tEstado > 0.9 && this.atual === this.acoes.Right_Uppercut_from_Guard) this.tocar('Idle_10', { fade: 0.4 });
        break;
    }
    this.mixer.update(dt);
  }

  sincronizar(dt = 1) {
    const alvo = this.lado * Math.PI / 2;
    this.anguloVira += (alvo - this.anguloVira) * Math.min(1, dt * 18);
    this.raiz.position.set(this.x, Math.max(0, this.y), 0);
    this.vira.rotation.y = this.anguloVira;
    this.inclina.rotation.z = this.queda * this.lado;
    this.inclina.position.y = Math.sin(this.queda) * 0.12;
  }

  descartar() {
    cena.remove(this.raiz);
    this.mixer.stopAllAction();
    for (const m of this.materiais) m.dispose();
  }
}

// ---------------------------------------------------------------- Bot
class Bot {
  constructor(eu, alvo, nivel = 1) { this.eu = eu; this.alvo = alvo; this.nivel = nivel; this.t = 0; this.segurar = 0; this.acao = null; }
  atualizar(dt, jogo) {
    const c = this.eu.ctrl, eu = this.eu, alvo = this.alvo;
    if (!jogo.podeLutar) { c.esq = c.dir = false; return; }
    this.t -= dt; this.segurar -= dt;
    const dx = alvo.x - eu.x, dist = Math.abs(dx), frente = Math.sign(dx) || eu.lado;
    const pressionar = (d) => { c.esq = d < 0; c.dir = d > 0; };
    const ameaca = alvo.estado === 'ataque' && dist < 1.8;

    if (eu.estado === 'ataque') {
      if (eu.fila === false && Math.random() < dt * 9 * (0.55 + this.nivel * 0.2)) c.soco = true;
      pressionar(0); return;
    }
    if (this.segurar > 0) return;
    if (this.t > 0 && !ameaca) return;
    this.t = 0.16 + Math.random() * (0.35 - this.nivel * 0.08);

    if (ameaca && Math.random() < 0.3 + this.nivel * 0.15) { pressionar(-frente); this.segurar = 0.4; return; }
    if (dist > 4 && Math.random() < 0.5) {
      // corre: dois toques para frente
      pressionar(frente); eu.ultimaFrente = eu.t; c.toques.push(frente); this.segurar = 0.5; return;
    }
    if (dist > 1.35) { pressionar(frente); this.segurar = 0.12 + Math.random() * 0.25; return; }
    const r = Math.random();
    if (r < 0.5 + this.nivel * 0.1) { pressionar(0); c.soco = true; }
    else if (r < 0.72) { pressionar(-frente); this.segurar = 0.25 + Math.random() * 0.35; }
    else pressionar(0);
  }
}

// ---------------------------------------------------------------- Interface
const telas = ['carregando', 'menu', 'ajuda', 'selecao', 'hud', 'pausa', 'fim'];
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
  p1: null, p2: null, bot: null, vitrine: null,
  escolhaP1: 0, escolhaP2: 1, cursor: 0, selZoom: 0, selT: 0, selConfirmado: false,
  round: 1, vitorias: [0, 0], tempo: 60, faseT: 0, podeLutar: false, pausado: false,
  congelar: 0, lento: 1, combo: { n: 0, dano: 0, t: 0, alvo: null }, modoBoneco: 'parado',

  golpear(at, alvo, a) {
    const dx = (alvo.x - at.x) * at.lado;
    if (dx < 0.15 || dx > a.alcance || alvo.invulneravel()) return;
    const ponto = at.posMao(a.mao);
    ponto.x = alvo.x - at.lado * 0.22; ponto.z = 0.25;
    if (alvo.defendendo()) {
      alvo.vida = Math.max(this.treino ? 1 : 0.5, alvo.vida - a.dano * 0.1);
      alvo.mudar('defesa'); alvo.vx = at.lado * 2.2;
      faisca(ponto, 'defesa'); Som.defesa();
      this.congelar = 0.05; tremor = Math.max(tremor, 0.05);
      return;
    }
    alvo.apanhar(a, at, this);
    const forte = !!a.lanca || alvo.ko;
    faisca(ponto, forte ? 'forte' : 'normal'); Som.acerto(forte);
    this.congelar = forte ? 0.13 : 0.07;
    tremor = Math.max(tremor, forte ? 0.3 : 0.12);
    // contador de combo
    const cb = this.combo;
    if (cb.alvo !== alvo || cb.t <= 0) { cb.n = 0; cb.dano = 0; }
    cb.alvo = alvo; cb.n++; cb.dano += a.dano; cb.t = 1.1; cb.atacante = at;
    this.mostrarCombo();
    if (alvo.ko) this.nocaute(at, alvo);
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
    this.vitrine = new Lutador(0); cena.add(this.vitrine.raiz);
    this.vitrine.preparar(0, 1); this.vitrine.lado = 0; this.vitrine.anguloVira = 0.35;
    this.vitrineT = 2;
    $('controles').classList.remove('on');
    mostrar('menu');
  },

  limparLutadores() {
    for (const k of ['p1', 'p2', 'vitrine']) if (this[k]) { this[k].descartar(); this[k] = null; }
    this.bot = null;
  },

  irSelecao(modo) {
    if (modo) { this.modo = modo; this.treino = modo === 'treino'; }
    this.limparLutadores();
    this.fase = 'selecao'; this.selConfirmado = false; this.podeLutar = false;
    $('selModo').textContent = this.treino ? 'TREINO' : 'CONTRA BOT';
    $('selRotP2').textContent = this.treino ? 'BONECO' : 'CPU';
    $('selNomeP2').textContent = '???'; $('selEstiloP2').textContent = '';
    this.montarGrade();
    this.moverCursor(this.escolhaP1, true);
    $('controles').classList.remove('on');
    mostrar('selecao');
  },

  montarGrade() {
    const g = $('grade'); g.innerHTML = '';
    ELENCO.forEach((f, i) => {
      const s = document.createElement('button');
      s.className = 'slot' + (f ? '' : ' bloqueado');
      if (f) { s.style.backgroundImage = `url(${retratos[i]})`; s.innerHTML = `<span>${f.nome.replace('MIDNIGHT ', '')}</span>`; }
      else s.innerHTML = '<b>?</b><span>EM BREVE</span>';
      s.addEventListener('click', () => {
        Som.ligar();
        if (this.selConfirmado || !f) { if (!f) Som.defesa(); return; }
        if (this.cursor === i) this.confirmarSelecao(); else this.moverCursor(i);
      });
      g.appendChild(s);
    });
  },

  moverCursor(i, silencioso) {
    if (!ELENCO[i]) return;
    this.cursor = i;
    [...$('grade').children].forEach((s, k) => s.classList.toggle('cursor', k === i));
    $('selNomeP1').textContent = ELENCO[i].nome; $('selEstiloP1').textContent = ELENCO[i].estilo;
    if (this.p1) this.p1.descartar();
    this.p1 = new Lutador(i); cena.add(this.p1.raiz);
    this.p1.preparar(-1.15, 0); this.p1.anguloVira = 0.5;
    this.p1.atacar(0); this.p1.estado = 'pose';
    this.selZoom = 0; this.selT = 0;
    if (!silencioso) Som.cursor();
  },

  confirmarSelecao() {
    this.selConfirmado = true; this.escolhaP1 = this.cursor;
    Som.confirma();
    this.p1.tocar('Right_Uppercut_from_Guard', { loop: false, fade: 0.08, vel: 1.1 }); this.p1.estado = 'pose';
    faisca(new THREE.Vector3(-1.1, 1.7, 0.4), 'forte');
    // CPU sorteia
    const validos = ELENCO.map((f, i) => (f ? i : -1)).filter((i) => i >= 0);
    let sorteio = 0;
    const slots = [...$('grade').children];
    const giro = setInterval(() => {
      sorteio++;
      const i = validos[sorteio % validos.length];
      slots.forEach((s, k) => s.classList.toggle('cpu', k === i));
      Som.cursor();
      if (sorteio > 9) {
        clearInterval(giro);
        let esc = this.treino ? (this.escolhaP1 === 2 ? 1 : 2) : validos[Math.floor(Math.random() * validos.length)];
        slots.forEach((s, k) => s.classList.toggle('cpu', k === esc));
        this.escolhaP2 = esc;
        $('selNomeP2').textContent = this.treino ? 'BONECO DE TREINO' : ELENCO[esc].nome;
        $('selEstiloP2').textContent = this.treino ? 'Saco de pancada' : ELENCO[esc].estilo;
        this.p2 = new Lutador(esc); cena.add(this.p2.raiz);
        this.p2.preparar(1.15, 0); this.p2.anguloVira = -0.5;
        this.p2.atacar(1); this.p2.estado = 'pose';
        Som.confirma();
        this.selT = 0; this.selRevelado = true;
        setTimeout(() => { if (this.fase === 'selecao') this.iniciarPartida(); }, 1700);
      }
    }, 90);
    this.selRevelado = false; this.selT = 0;
  },

  iniciarPartida() {
    this.limparLutadores();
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
    $('combo').classList.remove('on');
    this.atualizarHud(true);
    this.faseT = 0;
    if (comIntro) { this.fase = 'intro'; this.introEtapa = -1; }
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
    if (v) { v.mudar('vitoria'); v.tocar('Right_Uppercut_from_Guard', { loop: false, fade: 0.2 }); }
    const quem = v === this.p1 ? 'VOCÊ VENCEU O ROUND' : v ? 'CPU VENCEU O ROUND' : 'EMPATE';
    anunciar(v === this.p1 ? 'VITÓRIA' : v ? 'DERROTA' : 'EMPATE', quem, true);
    this.fase = 'fimRound'; this.faseT = 0;
  },

  depoisDoRound() {
    limparAnuncio();
    const [a, b] = this.vitorias;
    if (a >= 2 || b >= 2 || this.round >= 5) {
      this.fase = 'fim'; this.podeLutar = false;
      $('fimTitulo').textContent = a > b ? 'VOCÊ VENCEU!' : a < b ? 'VOCÊ PERDEU!' : 'EMPATE!';
      $('controles').classList.remove('on');
      mostrar('hud', 'fim');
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
  },

  // ----- quadro a quadro
  atualizar(dtReal) {
    if (this.pausado) return;
    const dt = dtReal * this.lento;
    this.faseT += dtReal;
    switch (this.fase) {
      case 'menu': this.quadroMenu(dt); break;
      case 'selecao': this.quadroSelecao(dt); break;
      case 'intro': this.quadroIntro(dt); break;
      case 'anuncio': case 'luta': case 'ko': case 'fimRound': case 'fim': this.quadroLuta(dt, dtReal); break;
    }
    atualizarFaiscas(dtReal);
  },

  quadroMenu(dt) {
    const v = this.vitrine;
    this.vitrineT -= dt;
    if (v.estado === 'pose' && v.tEstado > 1.1) { v.mudar('idle'); v.tocar('Idle_10', { fade: 0.3 }); }
    if (this.vitrineT <= 0) {
      this.vitrineT = 3.5 + Math.random() * 2;
      const i = Math.floor(Math.random() * 3); v.atacar(i); v.estado = 'pose';
    }
    v.tEstado += dt; v.mixer.update(dt); v.sincronizar(dt);
    v.vira.rotation.y = -0.45;
    const a = performance.now() * 0.00012;
    const retrato = camera.aspect < 1;
    camPosDesejada.set(Math.sin(a) * 0.8 + (retrato ? 0.4 : -0.9), 1.3, (retrato ? 5.2 : 3.4) + Math.cos(a) * 0.3);
    camAlvoDesejado.set(retrato ? 0 : -0.9, retrato ? 0.75 : 1.0, 0);
  },

  quadroSelecao(dt) {
    this.selT += dt;
    for (const f of [this.p1, this.p2]) {
      if (!f) continue;
      f.tEstado += dt;
      if (f.estado === 'pose' && f.atual && f.atual.time >= (f.atual === f.acoes.Right_Uppercut_from_Guard ? 0.98 : 1.2)) { f.estado = 'parado'; f.tocar('Idle_10', { fade: 0.35 }); }
      f.mixer.update(dt); f.raiz.position.set(f.x, 0, 0); f.vira.rotation.y = f.anguloVira;
    }
    if (this.selRevelado) {
      // mostra os dois lado a lado
      const k = suave(Math.min(1, this.selT / 0.7));
      camPosDesejada.set(0, 1.3 + 0.2 * (1 - k), 5.2 * Math.max(1, 1.6 / camera.aspect));
      camAlvoDesejado.set(0, 0.95, 0);
    } else {
      // aproxima a câmera do lutador escolhido
      const k = suave(Math.min(1, this.selT / 0.75));
      const ar = Math.max(1, 1.6 / camera.aspect);
      camPosDesejada.set(-0.25 - 0.45 * k, 1.2 + 0.4 * k, (4.6 - 2.5 * k) * ar);
      camAlvoDesejado.set(-0.35 - 0.3 * k, 0.95 + 0.42 * k, 0);
      if (this.selT < 0.05) { camPos.copy(camPosDesejada); camAlvo.copy(camAlvoDesejado); camPos.z += 0.6; }
    }
  },

  quadroIntro(dt) {
    const t = this.faseT, p1 = this.p1, p2 = this.p2;
    for (const f of [p1, p2]) { f.atualizar(dt, f === p1 ? p2 : p1, this); f.sincronizar(dt); }
    const etapas = [0, 1.5, 3.0, 4.1];
    const etapa = etapas.filter((e) => t >= e).length - 1;
    if (etapa !== this.introEtapa) {
      this.introEtapa = etapa;
      if (etapa === 0) { anunciar(ELENCO[this.escolhaP1].nome, 'JOGADOR 1'); p1.atacar(2); p1.ctrl.soco = false; Som.anuncio(false); }
      if (etapa === 1) { anunciar(this.treino ? 'BONECO' : ELENCO[this.escolhaP2].nome, this.treino ? 'TREINO' : 'CPU'); p2.atacar(0); Som.anuncio(false); }
    }
    const ar = Math.max(1, 1.5 / camera.aspect);
    if (etapa === 0) {
      const k = suave(Math.min(1, t / 1.3));
      camPosDesejada.set(p1.x + 1.6 + 2 * (1 - k), 1.55 + 2 * (1 - k), 1.9 * ar + 4 * (1 - k));
      camAlvoDesejado.set(p1.x + 0.1, 1.35, 0);
      if (t < 0.05) { camPos.set(-1, 6, 14); camAlvo.set(0, 1, 0); }
    } else if (etapa === 1) {
      camPosDesejada.set(p2.x - 1.6, 1.55, 1.9 * ar);
      camAlvoDesejado.set(p2.x - 0.1, 1.35, 0);
    } else if (etapa === 2) {
      this.cameraLuta();
    } else { this.fase = 'anuncio'; this.faseT = 0; this.anuncioEtapa = -1; }
  },

  cameraLuta() {
    const p1 = this.p1, p2 = this.p2;
    const meio = THREE.MathUtils.clamp((p1.x + p2.x) / 2, -LIMITE + 2.4, LIMITE - 2.4);
    const dist = Math.abs(p1.x - p2.x);
    const ar = Math.max(1, 1.7 / camera.aspect);
    camPosDesejada.set(meio, 1.6, (4.3 + dist * 0.55) * ar);
    camAlvoDesejado.set(meio, 1.05, 0);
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
    if (this.treino && this.modoBoneco === 'defende') { p2.ctrl.esq = p2.lado > 0; p2.ctrl.dir = p2.lado < 0; }
    else if (this.treino && this.modoBoneco === 'parado') { p2.ctrl.esq = p2.ctrl.dir = false; }

    p1.atualizar(dt, p2, this); p2.atualizar(dt, p1, this);

    // colisão de corpos e limites
    for (const f of [p1, p2]) f.x = THREE.MathUtils.clamp(f.x, -LIMITE, LIMITE);
    const dx = p2.x - p1.x;
    if (Math.abs(dx) < DIST_CORPO && p1.y < 0.9 && p2.y < 0.9) {
      const s = Math.sign(dx) || 1, falta = DIST_CORPO - Math.abs(dx);
      let a = falta / 2, b = falta / 2;
      if (p1.x - s * a < -LIMITE || p1.x - s * a > LIMITE) { a = 0; b = falta; }
      if (p2.x + s * b < -LIMITE || p2.x + s * b > LIMITE) { b = 0; a = falta; }
      p1.x -= s * a; p2.x += s * b;
    }
    for (const f of [p1, p2]) { f.x = THREE.MathUtils.clamp(f.x, -LIMITE, LIMITE); f.sincronizar(dt); }

    // combo e treino
    const cb = this.combo;
    if (cb.t > 0 && cb.alvo && (cb.alvo.estado === 'idle' || cb.alvo.estado === 'andar' || cb.alvo.estado === 'defesa')) {
      cb.t -= dt;
      if (cb.t <= 0) $('combo').classList.remove('on');
    }
    if (this.treino && this.podeLutar) {
      for (const f of [p1, p2]) {
        if (f.vida < 100 && (cb.t <= 0 || cb.alvo !== f) && (f.estado === 'idle' || f.estado === 'andar')) f.vida = Math.min(100, f.vida + dt * 120);
      }
    }
    // relógio
    if (this.fase === 'luta' && !this.treino) {
      this.tempo -= dt;
      if (this.tempo <= 0) { this.tempo = 0; this.tempoEsgotado(); }
    }
    this.atualizarHud(false);
    this.cameraLuta();
  },
};

// ---------------------------------------------------------------- Retratos da grade
const retratos = [];
function gerarRetratos() {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(192, 192, false); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
  const c = new THREE.Scene();
  c.add(new THREE.HemisphereLight(0xd8ccff, 0x40203a, 1.6));
  const l = new THREE.DirectionalLight(0xffffff, 2.2); l.position.set(1, 2, 2); c.add(l);
  const l2 = new THREE.DirectionalLight(0xff3d8b, 1.5); l2.position.set(-2, 1, -1); c.add(l2);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 10);
  cam.position.set(0.22, 1.62, 1.05); cam.lookAt(0, 1.56, 0);
  ELENCO.forEach((f, i) => {
    if (!f) return;
    const luta = new Lutador(i);
    luta.vira.rotation.y = 0.3;
    luta.mixer.update(0.6);
    c.add(luta.raiz);
    const bg = new THREE.Color(['#5a1747', '#6b2a12', '#123a5a'][i % 3]);
    r.setClearColor(bg, 1);
    r.render(c, cam);
    retratos[i] = r.domElement.toDataURL('image/png');
    c.remove(luta.raiz); luta.descartar();
  });
  r.dispose(); r.forceContextLoss();
}

// ---------------------------------------------------------------- Entradas
const teclas = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  Som.ligar();
  if (jogo.fase === 'selecao' && !jogo.selConfirmado) {
    if (e.code in teclas) { let i = jogo.cursor; do { i = (i + teclas[e.code] + ELENCO.length) % ELENCO.length; } while (!ELENCO[i]); jogo.moverCursor(i); }
    if (e.code === 'Enter' || e.code === 'KeyJ' || e.code === 'Space') jogo.confirmarSelecao();
    if (e.code === 'Escape') jogo.irMenu();
    return;
  }
  if (e.code in teclas) controleJogador.apertar(teclas[e.code]);
  if (e.code === 'KeyJ' || e.code === 'KeyK' || e.code === 'Space') { controleJogador.soco = true; e.preventDefault(); }
  if (e.code === 'Escape' || e.code === 'KeyP') alternarPausa();
});
addEventListener('keyup', (e) => { if (e.code in teclas) controleJogador.soltar(teclas[e.code]); });
addEventListener('blur', () => controleJogador.limpar());

// Direcional de toque: um único dedo pode deslizar entre ◀ e ▶.
{
  const dpad = document.querySelector('.dpad');
  const botoes = [...dpad.querySelectorAll('.tecla')];
  let dedo = null, atual = 0;
  const definir = (d) => {
    if (d === atual) return;
    if (atual) controleJogador.soltar(atual);
    atual = d;
    if (d) controleJogador.apertar(d);
    botoes.forEach((b) => b.classList.toggle('on', +b.dataset.dir === d));
  };
  const ler = (e) => { const r = dpad.getBoundingClientRect(); return e.clientX < r.left + r.width / 2 ? -1 : 1; };
  dpad.addEventListener('pointerdown', (e) => { Som.ligar(); dedo = e.pointerId; dpad.setPointerCapture(dedo); definir(ler(e)); e.preventDefault(); });
  dpad.addEventListener('pointermove', (e) => { if (e.pointerId === dedo) definir(ler(e)); });
  const fim = (e) => { if (e.pointerId === dedo) { dedo = null; definir(0); } };
  dpad.addEventListener('pointerup', fim); dpad.addEventListener('pointercancel', fim);
  const soco = $('btnSoco');
  soco.addEventListener('pointerdown', (e) => { Som.ligar(); controleJogador.soco = true; soco.classList.add('on'); e.preventDefault(); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) soco.addEventListener(ev, () => soco.classList.remove('on'));
}
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
document.addEventListener('contextmenu', (e) => e.preventDefault());

// Pular a intro tocando na tela
canvas.addEventListener('pointerdown', () => { if (jogo.fase === 'intro' && jogo.faseT > 0.4) { jogo.faseT = 3.0; } });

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
$('btnTelaCheia').onclick = () => {
  const el = document.documentElement;
  if (!document.fullscreenElement) (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.then?.(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch?.(() => {});
  else document.exitFullscreen?.();
};
$('selVoltar').onclick = () => jogo.irMenu();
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
function quadro() {
  requestAnimationFrame(quadro);
  const dt = Math.min(relogio.getDelta(), 1 / 20);
  if (jogo.fase !== 'carregando') jogo.atualizar(dt);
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
  renderer.render(cena, camera);
}

// ---------------------------------------------------------------- Início
criarArena();
quadro();
new GLTFLoader().load(document.querySelector('meta[name=modelo]')?.content || 'assets/midnight.glb', (g) => {
  gltf = g;
  $('textoCarga').textContent = 'Preparando a arena…';
  setTimeout(() => {
    try { gerarRetratos(); } catch (e) { console.warn('retratos', e); }
    jogo.irMenu();
    camPos.set(3, 2, 6);
    window.__jogo = jogo; // ajuda a testar pelo console
  }, 30);
}, (p) => {
  if (p.total) $('barraCarga').style.width = Math.round((p.loaded / p.total) * 100) + '%';
}, (e) => {
  $('textoCarga').textContent = 'Não foi possível carregar o lutador. Abra por um servidor (veja o LEIA-ME).';
  console.error(e);
});
