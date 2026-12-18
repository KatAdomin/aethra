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
  { nome: 'DAVID', curto: 'DAVID', assinatura: 'David', estilo: 'Peso-pesado da resenha', magia: 'Ringue', cor: null, modelo: 'david' },
  // skins: lutam igual ao lutador de origem (skinDe), só muda o visual; ficam fora da grade e aparecem pelo botão SKINS
  { nome: 'DAVID BOWSER', curto: 'BOWSER', assinatura: 'David', estilo: 'Peso-pesado da resenha', magia: 'Ringue', cor: null, modelo: 'david', visual: 'davidBowser', skinDe: 3, skin: 'BOWSER', fx: 'bowser' },
  { nome: 'GUSTAVO MAID', curto: 'MAID', assinatura: 'Gustavo', estilo: 'Lutador da resenha', magia: 'Laser Roxo e Verde', cor: null, visual: 'gustavoMaid', skinDe: 0, skin: 'MAID', fx: 'maid' },
  { nome: 'GUSTAVO PIKACHU', curto: 'PIKACHU', assinatura: 'Gustavo', estilo: 'Lutador da resenha', magia: 'Laser Roxo e Verde', cor: null, visual: 'gustavoPikachu', skinDe: 0, skin: 'PIKACHU', fx: 'pikachu' },
  { nome: 'MARCOS PAPA-LÉGUAS', curto: 'PAPA-LÉGUAS', assinatura: 'Marcos', estilo: 'Velocista da resenha', magia: 'Perna de Cachorrinho de Bloco', cor: null, modelo: 'marcos', visual: 'marcosPapaLeguas', skinDe: 1, skin: 'PAPA-LÉGUAS', fx: 'papaleguas' },
  { nome: 'PIETRO ZÉ PORRINHA', curto: 'ZÉ PORRINHA', assinatura: 'Pietro', estilo: 'Feiticeiro da praia', magia: 'Faixa de Judô', cor: null, modelo: 'pietro', visual: 'pietroZePorrinha', skinDe: 2, skin: 'ZÉ PORRINHA', fx: 'zeporrinha' },
]
const visualDe = (f) => f.visual || f.modelo || 'gustavo'; // modelo 3D que aparece (a skin troca só isso)
const skinsDe = (i) => ELENCO.map((f, k) => k).filter((k) => ELENCO[k].skinDe === i && !ELENCO[k].fora);
// Grade da seleção (3 colunas): número = lutador do ELENCO, 'aleatorio' = sorteia, null = vaga para novos lutadores.
const GRADE = [0, 1, 2, 3, 'aleatorio', null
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
// coração (laser e patinete da Maid) e nuvenzinha de fumaça (corrida do Papa-léguas)
const texCoracao = texturaCanvas(128, 128, (g, w) => {
  g.translate(w / 2, w / 2 + 6); g.scale(w / 128, w / 128);
  const desenha = () => { g.beginPath(); g.moveTo(0, 36); g.bezierCurveTo(-60, -4, -44, -58, 0, -26); g.bezierCurveTo(44, -58, 60, -4, 0, 36); g.closePath(); };
  g.shadowColor = 'rgba(255,255,255,.9)'; g.shadowBlur = 18; g.fillStyle = '#fff'; desenha(); g.fill();
});
const texFumaca = texturaCanvas(128, 128, (g, w) => {
  const r = g.createRadialGradient(w / 2, w / 2, 4, w / 2, w / 2, w / 2);
  r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(0.55, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, w);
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
let ninhoParticulas = null; // cena onde as partículas aparecem (a do ringue, durante a cinemática)
function moverParticulas(destino) { ninhoParticulas = destino === cena ? null : destino; for (const p of particulas) destino.add(p.s); }
function emitir(pos, { cor = 0xff7a1a, vida = 0.35, vx = 0, vy = 0.8, tam = 0.3, largura = 1, fumaca = false, coracao = false } = {}) {
  let p = particulas.find((x) => !x.vivo);
  if (!p) {
    p = { s: new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrilho, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })) };
    (ninhoParticulas || cena).add(p.s); particulas.push(p);
  }
  p.vivo = true; p.t = 0; p.vida = vida; p.vx = vx; p.vy = vy; p.tam = tam; p.largura = largura; p.fumaca = fumaca;
  const mat = p.s.material;
  mat.map = coracao ? texCoracao : fumaca ? texFumaca : texBrilho;
  mat.blending = fumaca ? THREE.NormalBlending : THREE.AdditiveBlending;
  mat.color.setHex(cor); p.s.position.copy(pos); p.s.visible = true;
}
function atualizarParticulas(dt) {
  for (const p of particulas) {
    if (!p.vivo) continue;
    p.t += dt;
    const k = p.t / p.vida;
    if (k >= 1) { p.vivo = false; p.s.visible = false; continue; }
    p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt;
    const t = p.fumaca ? p.tam * (0.6 + k * 1.3) : p.tam * (1 - k * 0.6); // fumaça cresce e some devagar
    p.s.scale.set(t * p.largura, t, 1);
    p.s.material.opacity = p.fumaca ? (1 - k) * 0.75 : 1 - k;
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
  // David
  pancada() { this.tom(120, 55, 0.12, 0.5); this.ruidoF(0.08, 800, 1, 0.35, 'lowpass'); },
  vomito() { this.tom(230, 80, 0.45, 0.2, 'sawtooth'); this.ruidoF(0.9, 650, 0.5, 0.5, 'lowpass'); },
  furia() { this.tom(90, 45, 0.55, 0.4, 'sawtooth'); this.ruidoF(0.5, 700, 0.5, 0.35, 'lowpass'); setTimeout(() => this.tom(140, 70, 0.35, 0.3, 'square'), 120); },
  queimou() { this.ruidoF(0.45, 1800, 0.6, 0.3); this.tom(300, 120, 0.3, 0.12, 'sawtooth'); },
  magica() { [1320, 1760, 2350].forEach((f, i) => setTimeout(() => this.tom(f, f * 1.25, 0.12, 0.1, 'triangle'), i * 70)); },
  tapinha() { this.ruidoF(0.05, 3600, 1.5, 0.35); this.tom(1100, 700, 0.05, 0.07, 'square'); },
  grito() { this.tom(1150, 1900, 0.22, 0.12, 'triangle'); setTimeout(() => this.tom(1500, 2200, 0.35, 0.1, 'triangle'), 170); },
  agarra() { this.ruidoF(0.15, 700, 1, 0.4); this.tom(260, 140, 0.18, 0.22, 'square'); },
  sino() { [0, 300, 600].forEach((d) => setTimeout(() => { this.tom(1250, 1240, 0.9, 0.22); this.tom(2510, 2490, 0.6, 0.08); }, d)); },
  impacto() { this.tom(75, 22, 1.1, 1); this.ruidoF(0.8, 280, 0.6, 0.95, 'lowpass'); this.ruidoF(0.35, 2400, 0.8, 0.55); },
  torcida(dur) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.ruido; s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.4;
    const g = c.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.8);
    g.gain.setValueAtTime(0.22, t + dur - 1); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.mestre); s.start(t); s.stop(t + dur);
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
  // Pietro: nível 3 = no fim do movimento, estica a mão e solta um laser branco (como o do Gustavo) que deixa lento
  raioBranco: { clipe: 'Resenha_teste', vel: 1.25, liga: 2.45, dur: 1.4, fim: Infinity },
  // David: nível 1 = tapas na barriga e, no fim, se curva e vomita fogo no oponente
  barrigada: { clipe: 'Barriga_D_', vel: 1.45, tapas: [0.3, 0.87, 1.45, 2.03, 2.6, 3.17], vomita: 4.08, fim: 4.85 },
  // David: nível 2 = lança a Letícia, que corre e fica batendo no oponente
  leticia: { clipe: 'mage_soell_cast_6', vel: 1.35, solta: 1.02, fim: 1.95 },
  // David: nível 3 = agarrão; se pega, cinemática do ringue
  ringue: { clipe: 'Agarr_o_D_', vel: 1.2, pega: 1.0, fim: Infinity },
};
// Vida e fúria: a vida é maior que antes, e quem cai abaixo de 10% entra em FÚRIA e bate mais forte
const VIDA_MAX = 160;
const FURIA_LIMITE = 0.1, FURIA_DANO = 1.5;
const GOLPE_LATA = { dano: 13, stun: 0.75, empurra: 0.3, forte: true };
const GOLPE_LASER = { dano: 3, stun: 0.3, empurra: 0.04 };
// Barra de magia: cada golpe que acerta enche um pouco. 3 golpes = nível 1, +4 = nível 2, +4 = nível 3.
const NIVEIS = [3, 7, 11];
const ENERGIA_MAX = NIVEIS[2];
const CUSTO_NIVEL = { 1: 3, 2: 4, 3: 4 }; // usar um especial gasta o pedaço da barra do nível dele
// nível que cada especial pede
const NIVEL_MAGIA = { lata: 1, perna: 1, faixa: 1, barrigada: 1, patinete: 2, flash: 2, espinha: 2, leticia: 2, laser: 3, voadorFogo: 3, raioBranco: 3, ringue: 3 };
const GOLPE_PATINETE = { dano: 16, stun: 0.8, empurra: 0.4, derruba: true };
const GOLPE_PERNA = { dano: 11, stun: 0.65, empurra: 0.35 };
const GOLPE_FLASH = { dano: 3, stun: 0.4, empurra: 0.02 };
const GOLPE_FLASH_FINAL = { dano: 5, empurra: 0.3, derruba: true };
const GOLPE_VOADOR_FOGO = { dano: 30, derruba: true, forte: true, empurra: 0.7 };
const GOLPE_FAIXA = { dano: 8, stun: 1.25, empurra: 0 };
const GOLPE_ESPINHA = { dano: 17, derruba: true, forte: true, empurra: 0.3 };
const GOLPE_BARRIGADA = { dano: 9, stun: 0.7, empurra: 0.35, forte: true };
const GOLPE_QUEIMA = { dano: 5, stun: 0.35, empurra: 0, inevitavel: true }; // 1 tick de queimadura depois do vômito de fogo
const GOLPE_LETICIA = { dano: 2, stun: 0.3, empurra: 0.03, reacao: 'tapa' };
const GOLPE_RINGUE = { dano: 32, derruba: true, forte: true, empurra: 0, inevitavel: true };
// Todos os golpes e magias um pouco mais rápidos.
// tudo mais rápido para a luta ficar dinâmica (golpes um pouco mais que as magias)
const RAPIDEZ = 1.45, RAPIDEZ_MAGIA = 1.3;
for (const a of Object.values(ATAQUES)) a.vel *= RAPIDEZ;
for (const m of Object.values(MAGIAS)) m.vel *= RAPIDEZ_MAGIA;

// Entradas na arena (caminhadas e dança). vel: metros por segundo da caminhada; raiz: a própria animação anda.
const ENTRADAS = [
  { clipe: 'Proud_Strut', vel: 0.72, dur: 2.6, animVel: 1.15 },
  { clipe: 'Skip_Forward', vel: 1.56, dur: 2.2, animVel: 1 },
  { clipe: 'Texting_Walk', vel: 1.33, dur: 2.4, animVel: 1 },
  { clipe: 'Step_Hip_Hop_Dance', raiz: true, dur: 2.5, animVel: 1 },
];
const ENTRADA_DAVID = { clipe: 'Caminhada_D_', raiz: true, dur: 3.1, animVel: 1 };
const DANCAS = ['FunnyDancing_01', 'FunnyDancing_02', 'Hip_Hop_Dance_1', 'Hip_Hop_Dance_2', 'Step_Hip_Hop_Dance', 'Superlove_Pop_Dance'];

// Animações que andam sozinhas: o avanço do quadril vira deslocamento do lutador.
const RAIZ = {};
function prepararClipes(clipes) {
  for (const c of clipes) {
    if (!['Knock_Down', 'Lunge_Spin_Kick', 'Rising_Flying_Kick', 'Step_Hip_Hop_Dance', 'Hip_Hop_Dance_2', 'Caminhada_D_'].includes(c.name)) continue;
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
  constructor(indice, tinta = null) {
    this.indice = indice; this.tinta = tinta; this.time = 0;
    this.ficha = ELENCO[indice];
    this.fx = this.ficha.fx || null; // efeitos especiais da skin (cor da lata, laser, etc.)
    this.raiz = new THREE.Group();
    this.vira = new THREE.Group(); this.raiz.add(this.vira);
    const base = MODELOS[visualDe(this.ficha)];
    this.modelo = SkeletonUtils.clone(base.cena);
    this.materiais = [];
    this.modelo.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.frustumCulled = false;
      o.material = o.material.clone();
      if (this.ficha.cor) o.material.color.setHex(this.ficha.cor);
      if (tinta) { // repetido no mesmo jogo: outra cor para diferenciar (o brilho aparece até em roupa escura)
        o.material.color.lerp(new THREE.Color(tinta), 0.45);
        if (o.material.emissive) o.material.emissive.copy(new THREE.Color(tinta)).multiplyScalar(0.2);
      }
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
    this.queima = null; this.modelo.rotation.x = 0;
    if (this.pernaVis) { cena.remove(this.pernaVis); this.pernaVis = null; }
    this.vida = VIDA_MAX; this.emFuria = false; this.estado = 'idle'; this.tEstado = 0; this.t = 0;
    this.golpe = null; this.magia = null; this.fila = null; this.acertou = false; this.ventou = false; this.aereo = false;
    this.correndo = false; this.ultimaFrente = -9; this.ultimaTras = -9; this.ultimoBaixo = -9; this.duploBaixo = -9; this.duploTras = -9; this.ko = false;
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
    if (this.ficha.modelo === 'david') return this.t - this.duploBaixo < 0.6 ? 'ringue' : this.t - this.duploTras < 0.6 ? 'leticia' : 'barrigada';
    if (this.ficha.modelo === 'pietro') return this.t - this.duploBaixo < 0.6 ? 'raioBranco' : agachado ? 'espinha' : 'faixa';
    if (this.ficha.modelo === 'marcos') return this.estado === 'correr' ? 'voadorFogo' : this.t - this.duploBaixo < 0.6 ? 'flash' : 'perna';
    // ▼ ▼ e depois ◀ (para trás) rápido + magia = patinete
    const patinete = this.t - this.duploBaixo < 0.9 && this.ultimaTras >= this.duploBaixo - 0.1 && this.t - this.ultimaTras < 0.45;
    return patinete ? 'patinete' : agachado ? 'laser' : 'lata';
  }
  posOsso(o) { return this.ossos[o].getWorldPosition(vTmp).clone(); }
  invulneravel() { return this.estado === 'derrubado' || this.estado === 'levantando' || this.ko; }
  defendendo(g) {
    if (g.inevitavel) return false; // queimadura e agarrão não se defendem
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
    this.solto = false; this.ticks = 0; this.proxTick = 0; this.somLaser = false; this.ultimoCt = 0; this.somVomito = false; this.acertou = false;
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

  // Agarrão do David: avança com os braços abertos; se pega, começa a cinemática do ringue. Se erra, fica sem ar.
  quadroRingue(dt, oponente, jogo) {
    const ct = this.atual.time;
    if (this.etapa === 0) {
      if (ct > 0.7 && ct < MAGIAS.ringue.pega) this.x += this.lado * 1.6 * dt;
      if (ct >= MAGIAS.ringue.pega) {
        const dx = (oponente.x - this.x) * this.lado;
        if (dx > 0 && dx < 1.3 && oponente.y < 0.6 && !oponente.invulneravel() && jogo.podeLutar) { this.etapa = 9; jogo.iniciarRingue(this, oponente); }
        else { this.etapa = 1; this.tocar('Agarrao_D__Erro', { loop: false, fade: 0.12, vel: 1.25, inicio: 1.15 }); Som.vento(true); }
      }
    } else if (this.etapa === 1 && ct >= 2.2) this.encerrarMagia();
  }

  // Perna do cachorrinho: pega nas costas → passa para a mão esquerda → estica mirando → solta.
  quadroPerna(dt, jogo) {
    const ct = this.atual.time;
    if (this.etapa === 0) {
      if (!this.pernaVis && ct >= MAGIAS.perna.pega) { this.pernaVis = criarPerna(this.fx); Som.elastico(); }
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
    if (v.userData.rigida) { // dinamite: o pavio solta faísca
      v.userData.faisca.scale.setScalar(0.14 + Math.random() * 0.12);
      if (Math.random() < 0.5) emitir(pontaPavio(v), { cor: Math.random() < 0.5 ? 0xffd040 : 0xff7a1a, vida: 0.25, vx: (Math.random() - 0.5) * 1.5, vy: 0.5 + Math.random() * 1.5, tam: 0.1 });
    }
    if (!naEsquerda) { v.rotation.set(0.4, 0, 0.6); v.userData.giro.scale.set(1, 1, 1); return; }
    // presa entre as duas mãos como uma flecha: patinha na mão da frente (esquerda), quadril na mão que puxa
    const frente = this.posOsso('E'), tras = this.posOsso('D');
    const dir = frente.clone().sub(tras), dist = Math.max(0.25, dir.length());
    v.position.copy(frente).add(tras).multiplyScalar(0.5);
    v.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
    const k = this.etapa === 1 ? Math.min(1, this.tEtapa / 0.3) : 0;
    const comp = (dist / 0.55) * (1 + k * 0.25); // estica além da distância das mãos enquanto mira
    const fino = 1 / Math.sqrt(Math.max(1, comp)); // fica mais fina quanto mais estica
    if (v.userData.rigida) return;
    v.userData.giro.scale.set(fino, comp * (1 + Math.sin(this.t * 60) * 0.03 * k), fino);
  }

  pular(rel) {
    this.noAr = true; this.vy = 7; this.vx = rel * this.lado * (this.correndo ? 3.6 : 2.3);
    this.correndo = false;
    this.mudar('pulo');
    this.pose('Cautious_Crouch_Walk_Forward_inplace', 0.35, 0.08);
    Som.pulo();
  }

  furia() { return !this.fora && this.vida > 0 && this.vida < VIDA_MAX * FURIA_LIMITE; }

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
    // lentidão (laser branco do Pietro): o lutador inteiro anda e se mexe pela metade
    if (this.lentidao > 0) {
      this.lentidao -= dt; dt *= 0.5;
      if (Math.random() < 0.25) { const q = this.posOsso('Q'); q.y = 0.2 + Math.random() * 1.4; q.x += (Math.random() - 0.5) * 0.5; emitir(q, { cor: 0x7fd4ff, vida: 0.5, vy: -1.2, tam: 0.14 }); }
    }
    if (this.queima) {
      const q = this.queima; q.t -= dt;
      if (Math.random() < 0.6) {
        const o = this.posOsso(['Q', 'C', 'E', 'D', 'JE', 'JD'][Math.floor(Math.random() * 6)]);
        const verm = q.dono.fx === 'bowser';
        emitir(o, { cor: verm ? (Math.random() < 0.5 ? 0xff1a00 : 0xd40a00) : Math.random() < 0.5 ? 0xff5a00 : 0xffb21a, vida: 0.4, vx: (Math.random() - 0.5) * 0.6, vy: 1.4 + Math.random(), tam: 0.28 + Math.random() * 0.2 });
      }
      if (q.t <= 0) {
        this.queima = null;
        if (jogo.podeLutar && !this.invulneravel()) { jogo.aplicarGolpe(q.dono, this, GOLPE_QUEIMA, this.posOsso('Q')); Som.queimou(); }
      }
    }
    this.t += dt; this.tEstado += dt;
    if (this.fx === 'papaleguas' && this.estado === 'correr' && !this.noAr && Math.random() < 0.75) {
      const pe = this.posOsso(Math.random() < 0.5 ? 'PE' : 'PD'); pe.y = 0.06 + Math.random() * 0.15; pe.z = 0.05;
      emitir(pe, { fumaca: true, cor: Math.random() < 0.5 ? 0xe2dccf : 0xbdb5a6, vida: 0.75, vx: -this.lado * (0.8 + Math.random()), vy: 0.25 + Math.random() * 0.5, tam: 0.35 + Math.random() * 0.3 });
    }
    // fúria: avisa quando entra e solta labaredas vermelhas pelo corpo
    const furia = this.furia();
    if (furia && !this.emFuria) { Som.furia(); const p = this.posOsso('Q'); for (let k = 0; k < 14; k++) emitir(p, { cor: k % 2 ? 0xff2a1a : 0xff8a1a, vida: 0.5, vx: (Math.random() - 0.5) * 4, vy: 1 + Math.random() * 2.5, tam: 0.35 }); }
    this.emFuria = furia;
    if (furia && this.modelo.visible !== false) for (let k = 0; k < 2; k++) {
      const p = this.posOsso(['Q', 'E', 'D', 'PE', 'PD'][Math.floor(Math.random() * 5)]);
      p.x += (Math.random() - 0.5) * 0.25; p.z = 0.1;
      emitir(p, { cor: Math.random() < 0.6 ? 0xff2a1a : 0xff9a1a, vida: 0.5, vx: (Math.random() - 0.5) * 0.4, vy: 1.2 + Math.random(), tam: 0.24 + Math.random() * 0.2 });
    }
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
      } else {
        if (this.t - this.ultimaTras < 0.35) this.duploTras = this.t; // dois toques para trás
        this.ultimaTras = this.t; // para trás + soco rápido = tapa
      }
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
        if (this.magia === 'raioBranco') {
          // segura a mão esticada enquanto o laser sai
          if (!this.solto && ct >= m.liga) { this.solto = true; this.tEtapa = 0; this.atual.paused = true; Som.laser(m.dur); }
          if (this.solto) {
            this.tEtapa += dt;
            const ligado = this.tEtapa < m.dur;
            jogo.atualizarLaser(this, oponente, ligado, dt);
            if (!ligado) { this.atual.paused = false; this.encerrarMagia(); }
          }
          break;
        }
        if (this.magia === 'ringue') { this.quadroRingue(dt, oponente, jogo); break; }
        if (this.magia === 'barrigada') {
          for (const tp of m.tapas) if (this.ultimoCt < tp && ct >= tp) Som.pancada(); // tapa na barriga
          this.ultimoCt = ct;
          if (ct >= m.vomita && ct < m.vomita + 0.62) jogo.vomitarFogo(this, oponente, ct - m.vomita);
        }
        if (this.magia === 'leticia' && !this.solto && ct >= m.solta) { this.solto = true; jogo.chamarLeticia(this, oponente); }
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
    this.raiz.removeFromParent();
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
const COR_LATA = { maid: 0xff6fc0, pikachu: 0xffd21a }; // lata rosa (Maid) e amarela (Pikachu)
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
    m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material = o.material.clone(); } });
    grupo.add(m);
  } else grupo.add(corpo);
  // materiais com a cor original, para pintar a lata conforme a skin de quem joga
  const mats = []; grupo.traverse((o) => { if (o.isMesh) for (const mt of [].concat(o.material)) mats.push({ mt, cor: mt.color.clone() }); });
  grupo.userData.mats = mats;
  const aviso = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.55, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false }));
  aviso.rotation.x = -Math.PI / 2;
  const sombra = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
  sombra.rotation.x = -Math.PI / 2;
  cena.add(grupo, aviso, sombra);
  return { grupo, aviso, sombra };
}

// Dinamite (Papa-léguas): banana vermelha com pavio aceso; não estica como a perna
function criarDinamite() {
  const fora = new THREE.Group(), giro = new THREE.Group(); fora.add(giro);
  const vermelho = new THREE.MeshStandardMaterial({ color: 0xd3241c, roughness: 0.55 });
  const papel = new THREE.MeshStandardMaterial({ color: 0xf1e3bf, roughness: 0.8 });
  const corpo = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.42, 18), vermelho); corpo.castShadow = true; giro.add(corpo);
  for (const y of [-0.13, 0.13]) { const fita = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.05, 18), papel); fita.position.y = y; giro.add(fita); }
  const pavio = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6), new THREE.MeshStandardMaterial({ color: 0x3a2a1a })); pavio.position.y = 0.27; pavio.rotation.z = 0.3; giro.add(pavio);
  const faisca = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrilho, color: 0xffc040, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  faisca.position.set(-0.02, 0.33, 0); faisca.scale.setScalar(0.18); giro.add(faisca);
  fora.userData = { giro, faisca, rigida: true }; fora.scale.setScalar(1.5);
  cena.add(fora);
  return fora;
}
// ponta acesa do pavio (posição no mundo)
function pontaPavio(v) { return v.userData.faisca.getWorldPosition(new THREE.Vector3()); }

// Perna de cachorrinho de bloco (peças quadradas de plástico com pinos em cima)
function criarPerna(fx) {
  if (fx === 'papaleguas') return criarDinamite();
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
function criarFaixa(cor = 0xf7f4ec) {
  const g = new THREE.Group();
  const branco = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.85, side: THREE.DoubleSide });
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
// Seringa gigante (Zé Porrinha): sai do chão com a agulha para cima
function criarSeringa() {
  const g = new THREE.Group(), corpo = new THREE.Group();
  const vidro = new THREE.MeshStandardMaterial({ color: 0xe8f6ff, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.42, depthWrite: false });
  const plastico = new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.4 });
  const borracha = new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: 0.6 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xd8dde4, roughness: 0.15, metalness: 0.95 });
  const liquido = new THREE.MeshStandardMaterial({ color: 0x2fe0ff, emissive: 0x0a5a70, roughness: 0.2, transparent: true, opacity: 0.85 });
  const peca = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = mat !== vidro; corpo.add(m); return m; };
  peca(new THREE.CylinderGeometry(0.17, 0.17, 0.035, 24), plastico, 0.02);          // apoio do dedão
  peca(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 10), plastico, 0.19);            // haste do êmbolo
  peca(new THREE.CylinderGeometry(0.115, 0.115, 0.05, 20), borracha, 0.36);         // borracha do êmbolo
  peca(new THREE.CylinderGeometry(0.112, 0.112, 0.62, 20), liquido, 0.7);           // remédio
  peca(new THREE.CylinderGeometry(0.135, 0.135, 0.9, 24, 1, true), vidro, 0.72);   // tubo de vidro
  for (let i = 0; i < 6; i++) peca(new THREE.CylinderGeometry(0.137, 0.137, 0.008, 24, 1, true), borracha, 0.4 + i * 0.12); // risquinhos de medida
  peca(new THREE.BoxGeometry(0.46, 0.03, 0.14), plastico, 1.18);                   // aba dos dedos
  peca(new THREE.CylinderGeometry(0.045, 0.135, 0.13, 20), vidro, 1.235);           // bico
  peca(new THREE.CylinderGeometry(0.035, 0.04, 0.07, 12), plastico, 1.33);          // canhão da agulha
  peca(new THREE.CylinderGeometry(0.004, 0.013, 0.5, 8), metal, 1.61);             // agulha
  const buraco = new THREE.Mesh(new THREE.CircleGeometry(0.45, 28), new THREE.MeshBasicMaterial({ color: 0x1a1008, transparent: true, opacity: 0.8, depthWrite: false }));
  buraco.rotation.x = -Math.PI / 2; buraco.position.y = 0.015; buraco.scale.setScalar(0.01);
  corpo.position.y = -1.9;
  g.add(corpo, buraco); g.userData = { corpo, buraco, seringa: true };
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

function criarCoracaoGigante() {
  const g = new THREE.Group();
  const f = new THREE.Shape(); // coração de 1,4 m de altura, de pé no chão
  f.moveTo(0, 0); f.bezierCurveTo(-0.95, 0.62, -0.72, 1.45, 0, 0.98); f.bezierCurveTo(0.72, 1.45, 0.95, 0.62, 0, 0);
  const geo = new THREE.ExtrudeGeometry(f, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 4, curveSegments: 24 });
  geo.translate(0, 0.08, -0.15);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xff3d9a, emissive: 0xb0105a, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.1 }));
  m.castShadow = true;
  const brilho = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrilho, color: 0xff7ac8, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6 }));
  brilho.scale.set(2.6, 2.2, 1); brilho.position.set(0, 0.75, -0.3);
  const coracao = new THREE.Group(); coracao.add(m); g.add(coracao, brilho);
  g.userData.coracao = coracao;
  cena.add(g);
  return g;
}
function criarPatinete(fx) {
  if (fx === 'maid') return criarCoracaoGigante();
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

// cores: Gustavo = roxo e verde; Pietro = branco
const CORES_LASER = {
  gustavo: { fora: 0x10e070, meio: 0x8a1fff, nucleo: 0xd9b8ff, aneis: [0x9b30ff, 0x10e070], boca: 0xd6a8ff, luz: 0xb46bff },
  pietro:  { fora: 0xa8dcff, meio: 0xffffff, nucleo: 0xffffff, aneis: [0xffffff, 0xcfeaff], boca: 0xffffff, luz: 0xffffff },
  maid:    { fora: 0xff7ad0, meio: 0xff2a9a, nucleo: 0xffe0f2, aneis: [0xff5ab4, 0xffc4e6], boca: 0xffa8dc, luz: 0xff5ab4 },
  pikachu: { fora: 0xffd21a, meio: 0xfff27a, nucleo: 0xffffff, aneis: [0xffe14a, 0xffffff], boca: 0xfff0a0, luz: 0xffe14a },
  zeporrinha: { fora: 0x5aa8ff, meio: 0xe4f2ff, nucleo: 0xffffff, aneis: [0xffffff, 0x8fc8ff], boca: 0xd8ecff, luz: 0x9fd0ff },
};
function criarLaser(tipo = 'gustavo') {
  const k = CORES_LASER[tipo] || CORES_LASER.gustavo;
  const g = new THREE.Group();
  const mat = (cor, op) => new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const geo = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true); geo.rotateZ(-Math.PI / 2); geo.translate(0.5, 0, 0);
  const fora = new THREE.Mesh(geo, mat(k.fora, 0.5));
  const meio = new THREE.Mesh(geo, mat(k.meio, 0.85));
  const nucleo = new THREE.Mesh(geo, mat(k.nucleo, 0.7));
  const espiral = new THREE.Group();
  for (let i = 0; i < 20; i++) {
    const anel = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 24), mat(k.aneis[i % 2], 0.55));
    anel.rotation.y = Math.PI / 2; anel.position.x = i * 0.8 + 0.4; espiral.add(anel);
  }
  const boca = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrilho, color: k.boca, blending: THREE.AdditiveBlending, depthWrite: false }));
  const luz = new THREE.PointLight(k.luz, 0, 10);
  g.add(fora, meio, nucleo, espiral, boca, luz);
  g.userData = { fora, meio, nucleo, espiral, boca, luz };
  if (tipo === 'maid') { // corações correndo pelo laser
    const coracoes = [];
    for (let i = 0; i < 14; i++) {
      const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: texCoracao, color: i % 2 ? 0xffffff : 0xff6ac0, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
      g.add(c); coracoes.push(c);
    }
    g.userData.coracoes = coracoes;
  }
  if (tipo === 'pikachu') { // raio: três zigue-zagues que mudam o tempo todo, no lugar do tubo
    meio.visible = nucleo.visible = espiral.visible = false; fora.material.opacity = 0.22;
    const seg = new THREE.BoxGeometry(1, 1, 1), raios = [];
    for (let r = 0; r < 3; r++) {
      const linha = [];
      for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(seg, mat(r === 0 ? 0xffffff : 0xffe14a, r === 0 ? 1 : 0.85)); g.add(m); linha.push(m); }
      raios.push(linha);
    }
    g.userData.raios = raios;
  }
  g.visible = false;
  cena.add(g);
  return g;
}

// ---------------------------------------------------------------- Letícia (nível 2 do David)
// Criancinha bem magrinha, cabelo cacheado dourado e roupa rosinha, feita com formas simples.
function criarLeticia() {
  const g = new THREE.Group();
  const pele = new THREE.MeshStandardMaterial({ color: 0xf6cfb0, roughness: 0.7 });
  const rosa = new THREE.MeshStandardMaterial({ color: 0xff7fbf, roughness: 0.6 });
  const rosaClaro = new THREE.MeshStandardMaterial({ color: 0xffc4e2, roughness: 0.6 });
  const ouro = new THREE.MeshStandardMaterial({ color: 0xf2c14a, roughness: 0.45, metalness: 0.1, emissive: 0x3a2400 });
  const preto = new THREE.MeshBasicMaterial({ color: 0x1a0d08 });
  const malha = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; return m; };
  const pernas = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * 0.052, 0.44, 0);
    const perna = malha(new THREE.CylinderGeometry(0.026, 0.022, 0.42, 8), pele); perna.position.y = -0.21; p.add(perna);
    const sapato = malha(new THREE.BoxGeometry(0.065, 0.05, 0.12), rosa); sapato.position.set(0, -0.42, 0.025); p.add(sapato);
    g.add(p); pernas.push(p);
  }
  const saia = malha(new THREE.CylinderGeometry(0.08, 0.18, 0.26, 16), rosa); saia.position.y = 0.5; g.add(saia);
  const babado = malha(new THREE.TorusGeometry(0.18, 0.018, 6, 20), rosaClaro); babado.rotation.x = Math.PI / 2; babado.position.y = 0.38; g.add(babado);
  const blusa = malha(new THREE.CylinderGeometry(0.065, 0.08, 0.2, 12), rosaClaro); blusa.position.y = 0.72; g.add(blusa);
  const bracos = [];
  for (const s of [-1, 1]) {
    const b = new THREE.Group(); b.position.set(s * 0.09, 0.8, 0);
    b.add(new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), rosaClaro));
    const braco = malha(new THREE.CylinderGeometry(0.019, 0.016, 0.3, 6), pele); braco.position.y = -0.16; b.add(braco);
    const mao = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), pele); mao.position.y = -0.32; b.add(mao);
    b.rotation.z = s * 0.15;
    g.add(b); bracos.push(b);
  }
  const pescoco = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.07, 6), pele); pescoco.position.y = 0.85; g.add(pescoco);
  const cabeca = new THREE.Group(); cabeca.position.y = 0.97; g.add(cabeca);
  const rosto = malha(new THREE.SphereGeometry(0.11, 18, 14), pele); rosto.scale.set(0.95, 1.05, 0.95); cabeca.add(rosto);
  for (const s of [-1, 1]) {
    const olho = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), preto); olho.position.set(s * 0.037, 0.012, 0.098); cabeca.add(olho);
    const brilho = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff })); brilho.position.set(s * 0.037 + 0.005, 0.018, 0.111); cabeca.add(brilho);
    const bochecha = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff9db8 })); bochecha.position.set(s * 0.062, -0.03, 0.082); cabeca.add(bochecha);
  }
  const boca = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.005, 4, 10, Math.PI), new THREE.MeshBasicMaterial({ color: 0xc0405a }));
  boca.position.set(0, -0.042, 0.1); boca.rotation.z = Math.PI; cabeca.add(boca);
  // cachos dourados: em volta e atrás da cabeça, caindo até os ombros (a frente do rosto fica livre)
  const bola = new THREE.SphereGeometry(1, 9, 7);
  let sem = 5; const rnd = () => ((sem = (sem * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 70; i++) {
    const ang = rnd() * Math.PI * 2, alt = rnd();
    if (Math.cos(ang) > 0.35 && alt > 0.12) continue;
    const r = 0.03 + rnd() * 0.025;
    const m = new THREE.Mesh(bola, ouro); m.scale.setScalar(r); m.castShadow = true;
    const raio = 0.1 + Math.max(0, alt - 0.3) * 0.08;
    m.position.set(Math.sin(ang) * raio, 0.1 - alt * 0.27, Math.cos(ang) * raio - 0.015);
    cabeca.add(m);
  }
  for (let i = 0; i < 9; i++) { // franjinha cacheada
    const m = new THREE.Mesh(bola, ouro); m.scale.setScalar(0.03 + rnd() * 0.012);
    m.position.set(-0.075 + i * 0.019, 0.085 + Math.sin(i) * 0.008, 0.07); cabeca.add(m);
  }
  const laco = new THREE.Group(); laco.position.set(0.07, 0.11, 0.02); laco.rotation.z = -0.5;
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 8), rosa); c.rotation.z = s * Math.PI / 2; c.position.x = s * 0.03; laco.add(c); }
  laco.add(new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), rosa)); cabeca.add(laco);
  g.userData = { pernas, bracos, cabeca };
  cena.add(g);
  return g;
}

// Casco de tartaruga com espinhos (vai nas costas da Letícia do Bowser)
function criarCasco() {
  const c = new THREE.Group();
  const verde = new THREE.MeshStandardMaterial({ color: 0x2f9a3a, roughness: 0.45 });
  const creme = new THREE.MeshStandardMaterial({ color: 0xf3e6bf, roughness: 0.6 });
  const branco = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const domo = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), verde);
  domo.scale.set(1, 0.75, 1.15); domo.castShadow = true; c.add(domo);
  const borda = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.028, 8, 24), creme); borda.rotation.x = Math.PI / 2; borda.scale.set(1, 1.15, 1); c.add(borda);
  const espinho = new THREE.ConeGeometry(0.035, 0.09, 10);
  for (const [x, z] of [[0, 0], [0.085, 0.07], [-0.085, 0.07], [0.085, -0.07], [-0.085, -0.07]]) {
    const base = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.012, 6, 12), creme);
    const e = new THREE.Mesh(espinho, branco);
    const y = 0.13 * Math.sqrt(Math.max(0, 1 - (x * x + z * z / 1.3) / 0.03));
    base.position.set(x, y, z); base.rotation.x = Math.PI / 2; e.position.set(x, y + 0.045, z); e.castShadow = true;
    c.add(base, e);
  }
  // em pé nas costas: o domo aponta para trás
  c.rotation.x = -Math.PI / 2; c.position.set(0, 0.68, -0.06);
  return c;
}

// ---------------------------------------------------------------- Ringue de luta livre (cinemática do David)
let ringue = null;
const RINGUE_CANTO = new THREE.Vector3(2.9, 1.3, -2.9); // onde o David fica, em cima do poste
function criarRingue() {
  const sc = new THREE.Scene();
  sc.background = new THREE.Color(0x05030a);
  sc.fog = new THREE.Fog(0x05030a, 14, 44);
  sc.add(new THREE.HemisphereLight(0x9aa4ff, 0x1a0c10, 0.8));
  const topo = new THREE.SpotLight(0xfff4e0, 300, 40, 0.48, 0.45, 1.3);
  topo.position.set(0, 14, 1.5); topo.target.position.set(0, 0, 0);
  topo.castShadow = true; topo.shadow.mapSize.set(1024, 1024); topo.shadow.bias = -0.0005;
  sc.add(topo, topo.target);
  for (const [cor, x] of [[0xff2a4a, -9], [0x2a7bff, 9]]) {
    const s = new THREE.SpotLight(cor, 700, 32, 0.42, 0.6, 1.3); s.position.set(x, 9, 6); s.target.position.set(0, 0.5, 0); sc.add(s, s.target);
  }
  const frente = new THREE.PointLight(0xffd0a0, 30, 14); frente.position.set(0, 4, 6); sc.add(frente);
  const poste = new THREE.PointLight(0xffe0b0, 18, 6); poste.position.set(2.2, 3.4, -2.0); sc.add(poste); // ilumina o David lá em cima

  const lona = texturaCanvas(1024, 1024, (g, w, h) => {
    g.fillStyle = '#bdb7ad'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    g.strokeStyle = '#b0122a'; g.lineWidth = 26; g.strokeRect(13, 13, w - 26, h - 26);
    g.translate(w / 2, h / 2);
    g.fillStyle = 'rgba(176,18,42,.88)'; g.beginPath(); g.arc(0, 0, 220, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ffd23f'; g.lineWidth = 10; g.beginPath(); g.arc(0, 0, 200, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#fff'; g.font = '900 200px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RF', 0, 12);
  });
  const lado = new THREE.MeshStandardMaterial({ color: 0x1a1220, roughness: 0.8 });
  const tablado = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.3, 6.6), [lado, lado, new THREE.MeshStandardMaterial({ map: lona, roughness: 0.9 }), lado, lado, lado]);
  tablado.position.y = -0.15; tablado.receiveShadow = true; sc.add(tablado);
  const saiaTex = texturaCanvas(1024, 128, (g, w, h) => {
    g.fillStyle = '#120a16'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b0122a'; g.fillRect(0, h - 14, w, 14);
    g.fillStyle = '#ffd23f'; g.font = 'italic 900 72px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RESENHA FIGHTERS', w / 2, h / 2 - 4);
  });
  const saia = new THREE.Mesh(new THREE.BoxGeometry(6.7, 1.25, 6.7), new THREE.MeshStandardMaterial({ map: saiaTex, roughness: 0.7 }));
  saia.position.y = -0.925; sc.add(saia);
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: 0x120e14, roughness: 1 }));
  chao.rotation.x = -Math.PI / 2; chao.position.y = -1.55; chao.receiveShadow = true; sc.add(chao);
  // postes, protetores e cordas (vermelha, branca e azul)
  const metal = new THREE.MeshStandardMaterial({ color: 0xb8bcc8, metalness: 0.8, roughness: 0.3 });
  const almofada = new THREE.MeshStandardMaterial({ color: 0xb0122a, roughness: 0.6 });
  const cantos = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  for (const [sx, sz] of cantos) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.95, 10), metal); p.position.set(sx * 3.2, 0.42, sz * 3.2); p.castShadow = true; sc.add(p);
    for (const hgt of [0.45, 0.85, 1.25]) {
      const a = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.2), almofada); a.position.set(sx * 3.12, hgt, sz * 3.12); a.rotation.y = Math.PI / 4; sc.add(a);
    }
  }
  const coresCorda = [0xd01030, 0xf2f2f2, 0x1f4fd0];
  for (let i = 0; i < 4; i++) {
    const [ax, az] = cantos[i], [bx, bz] = cantos[(i + 1) % 4];
    [0.45, 0.85, 1.25].forEach((hgt, k) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 6.3, 8), new THREE.MeshStandardMaterial({ color: coresCorda[k], roughness: 0.5 }));
      c.position.set((ax + bx) * 1.6, hgt, (az + bz) * 1.6);
      if (ax === bx) c.rotation.x = Math.PI / 2; else c.rotation.z = Math.PI / 2;
      c.castShadow = true; sc.add(c);
    });
  }
  // plateia em arquibancadas em volta
  const n = 900;
  const corpos = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.75, 0.3), new THREE.MeshStandardMaterial({ roughness: 0.9 }), n);
  const cabecas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.8 }), n);
  const m4 = new THREE.Matrix4(), cor = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2, dist = 9 + Math.random() * 12;
    const x = Math.cos(ang) * dist, z = Math.sin(ang) * dist, y = -1.55 + (dist - 9) * 0.6;
    m4.makeRotationY(-ang + Math.PI / 2).setPosition(x, y + 0.38, z); corpos.setMatrixAt(i, m4);
    cor.setHSL(Math.random(), 0.5, 0.18 + Math.random() * 0.25); corpos.setColorAt(i, cor);
    m4.makeTranslation(x, y + 0.88, z); cabecas.setMatrixAt(i, m4);
    cor.setHSL(0.07, 0.45, 0.25 + Math.random() * 0.35); cabecas.setColorAt(i, cor);
  }
  sc.add(corpos, cabecas);
  // flashes de câmera da plateia
  const flashes = [];
  for (let i = 0; i < 40; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrilho, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    const ang = Math.random() * Math.PI * 2, dist = 9 + Math.random() * 12;
    s.position.set(Math.cos(ang) * dist, -1.55 + (dist - 9) * 0.6 + 1.0, Math.sin(ang) * dist); s.scale.setScalar(0.6); s.visible = false;
    sc.add(s); flashes.push(s);
  }
  // treliça de luzes lá em cima
  const trelica = new THREE.MeshStandardMaterial({ color: 0x2a2a30, metalness: 0.6, roughness: 0.5 });
  const lampada = new THREE.MeshBasicMaterial({ color: 0xfff3d0 });
  for (const [sx, sz, rot] of [[0, 4.5, 0], [0, -4.5, 0], [4.5, 0, 1], [-4.5, 0, 1]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.25, 0.25), trelica); b.position.set(sx, 8, sz); b.rotation.y = rot * Math.PI / 2; sc.add(b);
    for (let k = -3; k <= 3; k += 2) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.2, 0.35), lampada); l.position.set(sx + (rot ? 0 : k), 7.8, sz + (rot ? k : 0)); sc.add(l); }
  }
  return {
    cena: sc,
    atualizar() { for (const f of flashes) f.visible = Math.random() < 0.06; },
  };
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
    const pernaVindo = jogo.pernas.some((p) => p.dono.time === alvo.time && p.fase === 'voa' && (eu.x - p.x) * p.dir > 0 && (eu.x - p.x) * p.dir < 4)
      || jogo.faixas.some((f) => f.dono.time === alvo.time && f.fase === 'vai');
    if (pernaVindo && Math.random() < 0.3 + this.nivel * 0.2) { pressionar(0, true); this.segurar = 0.35; return; } // abaixa para desviar
    const espinha = jogo.espinhas.find((e) => e.dono.time === alvo.time && e.fase === 'cresce' && Math.abs(e.x - eu.x) < 1.2);
    if (espinha && Math.random() < 0.4 + this.nivel * 0.15) { pressionar(Math.sign(eu.x - espinha.x) || 1); this.segurar = 0.4; return; }
    // a Letícia está batendo em mim: bate nela para ela ir embora
    const pirralha = jogo.leticias.some((l) => l.dono.time === alvo.time && l.fase === 'bate' && Math.abs(l.x - eu.x) < 1.1);
    if (pirralha && LIVRES.has(eu.estado) && Math.random() < dt * (2 + this.nivel)) { pressionar(0); c.soco = true; return; }
    const ameaca = (alvo.estado === 'ataque' && dist < 2.2) || (alvo.estado === 'magia' && ['laser', 'flash', 'voadorFogo', 'raioBranco', 'barrigada', 'ringue'].includes(alvo.magia))
      || jogo.patinetes.some((p) => p.dono.time === alvo.time && !p.acertou && (eu.x - p.x) * p.dir > 0 && (eu.x - p.x) * p.dir < 5);

    if (eu.estado === 'ataque') {
      if (!eu.fila && Math.random() < dt * 9 * (0.3 + this.nivel * 0.2)) { if (Math.random() < 0.25) c.chute = true; else c.soco = true; }
      pressionar(0); return;
    }
    const marcos = eu.ficha.modelo === 'marcos', pietro = eu.ficha.modelo === 'pietro', david = eu.ficha.modelo === 'david';
    if (david && eu.nivel() >= 1 && Math.random() < dt * 1.6) {
      const nv = eu.nivel();
      if (nv >= 3 && dist < 1.2 && !alvo.invulneravel()) { pressionar(0); eu.duploBaixo = eu.t; c.magia = true; this.segurar = 0.3; return; } // ▼▼ = ringue
      if (nv === 2 && dist > 1.8 && !jogo.leticias.some((l) => l.dono === eu) && Math.random() < 0.3) { pressionar(0); eu.duploBaixo = -9; eu.duploTras = eu.t; c.magia = true; this.segurar = 0.3; return; } // ◀◀ = Letícia
      if (nv === 1 && dist > 1.3 && dist < 3.2 && Math.random() < 0.2) { pressionar(0); eu.duploBaixo = -9; eu.duploTras = -9; c.magia = true; this.segurar = 0.3; return; } // barrigada (às vezes guarda a barra)
    }
    if (pietro && eu.nivel() >= 1 && dist > 2 && Math.random() < dt * 1.5) {
      const nv = eu.nivel(), r2 = Math.random();
      if (nv >= 3 && r2 < 0.35) { pressionar(0); eu.duploBaixo = eu.t; c.magia = true; this.segurar = 0.3; return; } // ▼▼ = laser branco
      if (nv >= 2 && r2 < 0.7) { pressionar(0, true); eu.duploBaixo = -9; c.magia = true; this.segurar = 0.3; return; } // agachado = espinha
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
    if (!marcos && !pietro && !david && dist > 3 && eu.nivel() >= 1 && Math.random() < 0.35) {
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
const telas = ['carregando', 'menu', 'modos', 'galeria', 'ajuda', 'selecao', 'mapas', 'vs', 'hud', 'pausa', 'fim', 'online'];
function mostrar(...ids) { for (const t of telas) $(t).classList.toggle('ativa', ids.includes(t)); }
function anunciar(texto, sub = '', fica = false) {
  const el = $('anuncio');
  el.innerHTML = (sub ? `<small>${sub}</small>` : '') + texto;
  el.classList.remove('mostra', 'fica'); void el.offsetWidth;
  el.classList.add(fica ? 'fica' : 'mostra');
}
function limparAnuncio() { $('anuncio').classList.remove('mostra', 'fica'); }

// ---------------------------------------------------------------- Modos de jogo
// Etapas da escolha de lutadores em cada modo
const PASSOS = { online: ['p1'], treino: ['p1'], '1v1': ['p1', 'p2'], '2v2': ['p1', 'p1b', 'p2', 'p2b'], helper: ['p1', 'ajuda', 'p2'] };
const TITULOS_PASSO = { p1: 'ESCOLHA SEU LUTADOR', p1b: 'ESCOLHA SEU PARCEIRO', ajuda: 'ESCOLHA SEU HELPER', p2: 'ESCOLHA O OPONENTE', p2b: 'ESCOLHA O PARCEIRO DO CPU' };
const ROTULO_PASSO = { p1: '1P', p1b: 'PARCEIRO', ajuda: 'HELPER', p2: 'CPU', p2b: 'CPU 2' };
const NOMES_MODO = { online: 'ONLINE', treino: 'TREINO', '1v1': 'BATALHA LIVRE · 1V1', '2v2': 'BATALHA LIVRE · 2V2', helper: '1V1 C/ HELPER' };
const TINTAS = [0x3f86ff, 0xff3f4a, 0x3fff6a]; // cor de quem aparece repetido na partida
const MAGIA_HELPER = { gustavo: 'lata', marcos: 'perna', pietro: 'faixa', david: 'barrigada' }; // o helper usa a magia de nível 1
const HELPER_RECARGA = 10; // segundos para voltar uma carga do helper

// ---------------------------------------------------------------- Jogo
const jogo = {
  fase: 'carregando', modo: '1v1', treino: false, todos: [], equipes: [], helpers: null, trocas: [],
  p1: null, p2: null, bot: null,
  escolhaP1: 0, escolhaP2: 1, cursor: 1, selConfirmado: false,
  round: 1, vitorias: [0, 0], tempo: 60, faseT: 0, podeLutar: false, pausado: false,
  congelar: 0, lento: 1, latas: [], latasLivres: [], patinetes: [], pernas: [], faixas: [], espinhas: [], gosmas: [], leticias: [], cinema: null, combo: { n: 0, dano: 0, t: 0, alvo: null }, modoBoneco: 'parado',

  golpear(at, alvo, a) {
    // quem bate na Letícia faz ela sair correndo
    const l = this.leticias.find((l) => l.dono.time !== at.time && (l.fase === 'bate' || l.fase === 'corre') && (l.x - at.x) * at.lado > -0.1 && (l.x - at.x) * at.lado < a.alcance + 0.25);
    if (l) this.espantarLeticia(l, at);
    const dx = (alvo.x - at.x) * at.lado;
    if (dx < 0.1 || dx > a.alcance || alvo.invulneravel()) return;
    if (a.baixo && alvo.y > 0.25) return; // pulou o chute varrido
    const ponto = at.posOsso(a.osso);
    ponto.x = alvo.x - at.lado * 0.22; ponto.z = 0.25;
    if (this.aplicarGolpe(at, alvo, a, ponto)) {
      const antes = at.nivel();
      at.ganharEnergia(1);
      if (at.nivel() > antes && at === this.eu()) Som.nivel(at.nivel());
    }
  },

  aplicarGolpe(at, alvo, g0, ponto) {
    const furia = at.furia?.();
    const g = furia ? { ...g0, dano: Math.round(g0.dano * FURIA_DANO) } : g0;
    if (alvo.defendendo(g)) {
      alvo.vida = Math.max(this.treino ? 1 : 0.5, alvo.vida - g.dano * 0.1);
      alvo.defender(at);
      faisca(ponto, 'defesa'); Som.defesa();
      this.congelar = 0.05; tremor = Math.max(tremor, 0.05);
      return false;
    }
    alvo.apanhar(g, at, this);
    const forte = !!g.derruba || !!g.forte || alvo.ko;
    faisca(ponto, forte || furia ? 'forte' : 'normal'); Som.acerto(forte);
    if (furia) for (let k = 0; k < 6; k++) emitir(ponto, { cor: 0xff2a1a, vida: 0.35, vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.3) * 4, tam: 0.3 });
    this.congelar = forte ? 0.13 : g0 === GOLPE_LASER ? 0.02 : 0.07;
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
    const tinta = COR_LATA[dono.fx];
    for (const { mt, cor } of vis.grupo.userData.mats) { mt.color.copy(cor); if (tinta) mt.color.multiply(new THREE.Color(tinta)); }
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
        const alvo = this.alvoDe(l.dono);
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
    const vis = criarPatinete(dono.fx);
    vis.rotation.y = vis.userData.coracao ? 0 : dir > 0 ? Math.PI : 0; // a frente do modelo aponta para -x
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
      if (p.vis.userData.coracao) { // coração gigante: pulsa e solta coraçõezinhos pelo caminho
        p.vis.position.y = Math.abs(Math.sin(p.t * 9)) * 0.18;
        p.vis.userData.coracao.scale.setScalar(1 + Math.sin(p.t * 18) * 0.06);
        if (Math.random() < 0.7) emitir(new THREE.Vector3(p.x - p.dir * 0.6, 0.3 + Math.random() * 1.1, -0.6), { coracao: true, cor: Math.random() < 0.6 ? 0xff5ab4 : 0xffb3dd, vida: 0.7, vx: -p.dir * 1.5, vy: 0.6 + Math.random(), tam: 0.22 + Math.random() * 0.15 });
      }
      const alvo = this.alvoDe(p.dono);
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
        if (p.vis.userData.rigida) { p.vis.rotation.z += dt * 14; p.vis.userData.faisca.scale.setScalar(0.14 + Math.random() * 0.12); }
        else { g.scale.set(fino, p.estica, fino); g.rotation.y += dt * 18; }
        const alvo = this.alvoDe(p.dono);
        const abaixou = alvo.estado === 'agachado'; // agachar desvia da perna
        if (alvo && Math.abs(alvo.x - p.x) < 0.45 && alvo.y < 0.9 && !abaixou && !alvo.invulneravel()) {
          const antigo = p.dono.lado; p.dono.lado = p.dir;
          const acertou = this.aplicarGolpe(p.dono, alvo, GOLPE_PERNA, new THREE.Vector3(p.x, p.y, 0.3));
          p.dono.lado = antigo;
          if (p.vis.userData.rigida) { this.explodir(new THREE.Vector3(p.x, p.y, 0.3)); p.fim = true; }
          else { if (acertou) Som.latido(); p.fase = 'quica'; p.vx = -p.dir * 2.5; p.vy = 4; }
        }
        if (Math.abs(p.x) > LIMITE + 8) p.fim = true;
      } else {
        p.vy -= 16 * dt; p.y += p.vy * dt; p.x += p.vx * dt; p.vis.rotation.z += dt * 12;
        if (p.y < 0.1) p.fim = true;
      }
      p.vis.position.set(p.x, p.y, 0.1);
      if (p.vis.userData.rigida) { if (p.fase === 'voa' && !p.fim) emitir(pontaPavio(p.vis), { cor: Math.random() < 0.5 ? 0xffd040 : 0xff7a1a, vida: 0.3, vx: -p.dir * 2, vy: Math.random(), tam: 0.14 }); }
      else if (p.fase === 'voa' && p.t % 0.05 < dt) emitir(p.vis.position, { cor: 0xffd27a, vida: 0.2, vy: 0, tam: 0.22 });
    }
    for (const p of this.pernas.filter((x) => x.fim)) cena.remove(p.vis);
    this.pernas = this.pernas.filter((x) => !x.fim);
  },

  // Explosão da dinamite: bola de fogo, fumaça e tremor
  explodir(pos) {
    Som.estouro(); tremor = Math.max(tremor, 0.55);
    for (let i = 0; i < 34; i++) {
      const ang = Math.random() * Math.PI * 2, v = 2 + Math.random() * 4;
      emitir(pos, { cor: [0xfff0a0, 0xffb21a, 0xff5a00, 0xff2200][i % 4], vida: 0.45 + Math.random() * 0.3, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, tam: 0.35 + Math.random() * 0.45 });
    }
    for (let i = 0; i < 12; i++) emitir(pos, { fumaca: true, cor: 0x6a6460, vida: 1.1, vx: (Math.random() - 0.5) * 2.5, vy: 0.6 + Math.random() * 1.5, tam: 0.5 + Math.random() * 0.4 });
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
    // rastro de raio amarelo e vermelho (Papa-léguas: nuvem de fumaça)
    const q = f.posOsso('Q');
    if (f.fx === 'papaleguas') for (let i = 0; i < 4; i++) {
      q.y = 0.1 + Math.random() * (i < 2 ? 0.3 : 1.3); q.z = 0.05 + Math.random() * 0.2;
      emitir(q, { fumaca: true, cor: Math.random() < 0.5 ? 0xeae4d8 : 0xb8b0a2, vida: 0.8, vx: -f.dirFlash * (1 + Math.random()), vy: 0.3 + Math.random() * 0.4, tam: 0.45 + Math.random() * 0.35 });
    }
    else for (let i = 0; i < 4; i++) {
      q.y = 0.3 + Math.random() * 1.4; q.z = 0.1 + Math.random() * 0.2;
      const r = Math.random();
      emitir(q, { cor: r < 0.45 ? 0xffe14a : r < 0.8 ? 0xff3b2b : 0xffffff, vida: 0.35, vx: -f.dirFlash * 1.5, vy: 0, tam: 0.3, largura: 5 });
    }
    if (f.fx !== 'papaleguas' && Math.random() < 0.5) zigueZague(f.posOsso('Q'));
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
    const vis = criarFaixa(dono.fx === 'zeporrinha' ? 0x2fcf4f : undefined); // Zé Porrinha: faixa verde
    this.faixas.push({ vis, dono, mao, dir: dono.lado, comp: 0, fase: 'vai', t: 0 });
    Som.chicote();
  },

  atualizarFaixas(dt) {
    for (const f of this.faixas) {
      f.t += dt;
      const alvo = this.alvoDe(f.dono);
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
    const vis = dono.fx === 'zeporrinha' ? criarSeringa() : criarEspinha();
    vis.position.set(alvo.x, 0, 0.05);
    this.espinhas.push({ vis, dono, x: alvo.x, t: 0, fase: 'cresce' });
    Som.borbulha();
  },

  // Seringa: a ponta da agulha aparece (dá tempo de sair), depois sobe de uma vez e esguicha remédio
  atualizarSeringa(e, u) {
    if (e.fase === 'cresce') {
      const k = Math.min(1, e.t / 0.6);
      u.buraco.scale.setScalar(0.2 + k * 0.8);
      u.corpo.position.y = -1.9 + k * 0.32 + Math.sin(e.t * 50) * 0.015;
      if (e.t >= 0.6) {
        e.fase = 'estoura'; e.t = 0;
        Som.estouro(); tremor = Math.max(tremor, 0.3);
        const alvo = this.alvoDe(e.dono);
        if (Math.abs(alvo.x - e.x) < 0.85 && alvo.y < 1.6 && !alvo.invulneravel()) {
          const antigo = e.dono.lado; e.dono.lado = Math.sign(alvo.x - e.dono.x) || antigo;
          this.aplicarGolpe(e.dono, alvo, GOLPE_ESPINHA, new THREE.Vector3(alvo.x, 0.9, 0.3));
          e.dono.lado = antigo;
        }
      }
    } else {
      const sobe = Math.min(1, e.t / 0.12), desce = Math.max(0, (e.t - 0.9) / 0.5);
      u.corpo.position.y = -1.9 + 0.32 + (1.58 * sobe) - 1.9 * desce;
      if (e.t > 0.1 && e.t < 0.75) for (let i = 0; i < 3; i++) // esguicho de remédio na ponta da agulha
        emitir(new THREE.Vector3(e.x + (Math.random() - 0.5) * 0.1, u.corpo.position.y + 1.86, 0.1),
          { cor: Math.random() < 0.6 ? 0x2fe0ff : 0xbff6ff, vida: 0.55, vx: (Math.random() - 0.5) * 2, vy: 4 + Math.random() * 4, tam: 0.18 + Math.random() * 0.18 });
      u.buraco.material.opacity = Math.max(0, 0.8 - Math.max(0, e.t - 1.2) * 2);
      if (e.t > 1.6) e.fim = true;
    }
  },

  atualizarEspinhas(dt) {
    for (const e of this.espinhas) {
      e.t += dt;
      const u = e.vis.userData;
      if (u.seringa) { this.atualizarSeringa(e, u); continue; }
      if (e.fase === 'cresce') {
        const k = Math.min(1, e.t / 0.6);
        u.corpo.scale.set(0.3 + k * 0.7, (0.2 + k * 0.8) * (1 + Math.sin(e.t * 40) * 0.04 * k), 0.3 + k * 0.7);
        if (e.t >= 0.6) {
          e.fase = 'estoura'; e.t = 0; u.corpo.visible = false; u.cratera.visible = true;
          Som.estouro(); tremor = Math.max(tremor, 0.3);
          const alvo = this.alvoDe(e.dono);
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

  // ----- especiais do David
  // Fim da barrigada: curvado, vomita fogo para a frente; se pega, queima de novo 1 segundo depois.
  vomitarFogo(dono, alvo, k) {
    const boca = dono.posOsso('C'); boca.x += dono.lado * 0.16; boca.y -= 0.12; boca.z = 0.2;
    const vermelho = dono.fx === 'bowser'; // Bowser: fogo bem mais avermelhado
    for (let i = 0; i < 5; i++) {
      const r = Math.random();
      emitir(boca, { cor: vermelho ? (r < 0.45 ? 0xff1a00 : r < 0.8 ? 0xd40a00 : r < 0.93 ? 0xff4a1a : 0xff9a6a) : r < 0.4 ? 0xff5a00 : r < 0.75 ? 0xffb21a : r < 0.9 ? 0xff2200 : 0xfff0a0, vida: 0.42, vx: dono.lado * (6.5 + Math.random() * 3.5), vy: (Math.random() - 0.65) * 1.6, tam: 0.3 + Math.random() * 0.4 });
    }
    tremor = Math.max(tremor, 0.06);
    if (!dono.somVomito) { dono.somVomito = true; Som.vomito(); }
    if (!dono.acertou && k >= 0.08) {
      dono.acertou = true;
      const dx = (alvo.x - dono.x) * dono.lado;
      if (dx > 0.2 && dx < 3.4 && alvo.y < 1.4 && !alvo.invulneravel()) {
        const pegou = this.aplicarGolpe(dono, alvo, GOLPE_BARRIGADA, new THREE.Vector3(alvo.x - dono.lado * 0.2, 1.35, 0.3));
        if (pegou) alvo.queima = { t: 1.0, dono };
      }
    }
  },

  // Letícia: surge num brilho rosa na frente do David, corre até o oponente e fica batendo nele.
  chamarLeticia(dono, alvo) {
    for (const l of this.leticias) if (l.dono === dono && l.fase !== 'foge') { l.fase = 'sai'; l.dirFuga = Math.sign(l.x - alvo.x) || -dono.lado; }
    const vis = criarLeticia();
    if (dono.fx === 'bowser') vis.add(criarCasco()); // a Letícia do Bowser usa casco de tartaruga igual ao dele
    const x = THREE.MathUtils.clamp(dono.x + dono.lado * 0.7, -LIMITE, LIMITE);
    vis.scale.setScalar(0.01);
    this.leticias.push({ vis, dono, x, olha: dono.lado, fase: 'surge', t: 0, anim: 0, tapas: 0, proxTapa: 0.25, golpeT: 9 });
    for (let i = 0; i < 22; i++) emitir(new THREE.Vector3(x + (Math.random() - 0.5) * 0.6, 0.2 + Math.random() * 1.1, 0.35),
      { cor: Math.random() < 0.6 ? 0xff7ac8 : 0xffe07a, vida: 0.6, vx: (Math.random() - 0.5) * 2, vy: Math.random() * 1.5, tam: 0.18 + Math.random() * 0.2 });
    Som.magica();
  },

  espantarLeticia(l, quem) {
    l.fase = 'foge'; l.dirFuga = Math.sign(l.x - quem.x) || quem.lado; l.t = 0;
    for (let i = 0; i < 10; i++) emitir(new THREE.Vector3(l.x, 0.15 + Math.random() * 0.3, 0.3), { cor: 0xd8cbb8, vida: 0.5, vx: (Math.random() - 0.5) * 3, vy: Math.random() * 1.2, tam: 0.3 });
    Som.grito();
  },

  atualizarLeticias(dt) {
    for (const l of this.leticias) {
      l.t += dt; l.golpeT += dt;
      const alvo = this.alvoDe(l.dono);
      const u = l.vis.userData;
      let vel = 0;
      if (l.fase === 'surge') {
        l.vis.scale.setScalar(Math.min(1, l.t / 0.25));
        if (l.t >= 0.3) l.fase = 'corre';
      } else if (l.fase === 'corre' || l.fase === 'bate') {
        const lado = Math.sign(l.x - alvo.x) || -alvo.lado; // fica do lado de onde veio (entre os dois)
        const destino = THREE.MathUtils.clamp(alvo.x + lado * 0.62, -LIMITE - 0.3, LIMITE + 0.3);
        const falta = destino - l.x;
        if (l.fase === 'corre') {
          vel = Math.sign(falta) * 4.2; l.olha = Math.sign(falta) || l.olha;
          if (Math.abs(falta) <= 4.2 * dt) { l.x = destino; l.fase = 'bate'; l.proxTapa = 0.15; }
        } else {
          l.olha = -lado;
          if (Math.abs(falta) > 0.35) l.fase = 'corre';
          l.proxTapa -= dt;
          if (l.proxTapa <= 0) {
            l.proxTapa = 0.55; l.golpeT = 0; Som.tapinha();
            if (alvo.y < 0.9 && !alvo.invulneravel() && alvo.estado !== 'agarrado') {
              const antigo = l.dono.lado; l.dono.lado = -lado;
              this.aplicarGolpe(l.dono, alvo, GOLPE_LETICIA, new THREE.Vector3(alvo.x + lado * 0.18, 1.35, 0.35));
              l.dono.lado = antigo;
              this.congelar = Math.min(this.congelar, 0.03);
              l.tapas++;
            }
            if (l.tapas >= 10 || l.t > 9) { l.fase = 'sai'; l.dirFuga = lado; }
          }
        }
        l.x += vel * dt;
      } else { // foge (apanhou) ou sai (cansou): corre para fora da tela
        vel = l.dirFuga * (l.fase === 'foge' ? 7 : 5); l.olha = l.dirFuga;
        l.x += vel * dt;
        if (Math.abs(l.x) > LIMITE + 8) l.fim = true;
      }
      // animação feita à mão: pernas e braços balançando, tapa com a mão direita
      const correndo = vel !== 0;
      l.anim += dt * (correndo ? (l.fase === 'foge' ? 22 : 17) : 0);
      const sa = Math.sin(l.anim);
      u.pernas[0].rotation.x = sa * 0.8 * (correndo ? 1 : 0); u.pernas[1].rotation.x = -sa * 0.8 * (correndo ? 1 : 0);
      const [be, bd] = u.bracos;
      if (l.fase === 'foge') { be.rotation.x = -2.9 + Math.sin(l.t * 30) * 0.35; bd.rotation.x = -2.9 - Math.sin(l.t * 30) * 0.35; }
      else if (l.fase === 'sai') { be.rotation.x = sa * 0.8; bd.rotation.x = -2.7; bd.rotation.z = -0.15 + Math.sin(l.t * 14) * 0.45; }
      else if (l.fase === 'bate') {
        const k = Math.min(1, l.golpeT / 0.2);
        bd.rotation.x = -Math.sin(k * Math.PI) * 2.3 - 0.2; bd.rotation.z = -0.15;
        be.rotation.x = -0.4 + Math.sin(l.t * 9) * 0.2;
      } else { be.rotation.x = sa * 0.9; bd.rotation.x = -sa * 0.9; bd.rotation.z = -0.15; }
      const pulinho = l.fase === 'bate' ? Math.max(0, Math.sin(Math.min(1, l.golpeT / 0.2) * Math.PI)) * 0.05 : Math.abs(sa) * (correndo ? 0.05 : 0);
      l.vis.position.set(l.x, pulinho, 0.28);
      l.vis.rotation.y = l.olha * Math.PI / 2;
      u.cabeca.rotation.z = l.fase === 'foge' ? Math.sin(l.t * 25) * 0.2 : 0;
    }
    for (const l of this.leticias.filter((x) => x.fim)) cena.remove(l.vis);
    this.leticias = this.leticias.filter((x) => !x.fim);
  },

  // Ringue: tela preta, cortina da direita para a esquerda, o oponente caído no meio do ringue,
  // a câmera vira para o David em cima do poste, ele pula de barriga e o impacto pisca a tela.
  iniciarRingue(dono, alvo) {
    this.limparMagias();
    if (this.helpers) for (const h of this.helpers) this.dispensarHelper(h);
    Object.assign(alvo, { golpe: null, magia: null, correndo: false, preso: null, lentidao: 0, queima: null, giro: 0, grav: 1, atravessa: false, noAr: false, y: 0, vx: 0, vy: 0 });
    if (alvo.laserVis) alvo.laserVis.visible = false;
    if (alvo.pernaVis) { cena.remove(alvo.pernaVis); alvo.pernaVis = null; }
    alvo.mudar('agarrado');
    alvo.tocar('Hit_Reaction_1', { loop: false, fade: 0.05, vel: 1.1 });
    this.cinema = { t: 0, dono, alvo, x0: dono.x, xAlvo: THREE.MathUtils.clamp(dono.x + dono.lado * 0.8, -LIMITE, LIMITE),
      escalaAlvo: alvo.modelo.scale.clone(), naRingue: false, impactou: false, voltou: false };
    this.fase = 'cinema'; this.podeLutar = false;
    $('combo').classList.remove('on');
    const el = $('cinema'), preto = el.querySelector('.preto');
    el.className = ''; preto.style.transition = 'none'; preto.style.opacity = 0; preto.style.clipPath = 'none';
    document.body.classList.add('cinema');
    Som.agarra(); tremor = Math.max(tremor, 0.3);
  },

  quadroCinema(dt) {
    const C = this.cinema, d = C.dono, a = C.alvo;
    C.t += dt;
    const t = C.t, el = $('cinema'), preto = el.querySelector('.preto');
    if (t < 0.45) { // ainda na arena: segura o agarrão e a tela escurece
      if (d.atual.time >= 1.3) d.atual.paused = true;
      a.x += (C.xAlvo - a.x) * Math.min(1, dt * 12);
      d.mixer.update(dt); a.mixer.update(dt); d.sincronizar(dt); a.sincronizar(dt);
      preto.style.opacity = THREE.MathUtils.clamp((t - 0.12) / 0.28, 0, 1);
      this.cameraLuta();
      return;
    }
    if (!ringue) ringue = criarRingue();
    if (!C.naRingue) {
      C.naRingue = true;
      ringue.cena.add(d.raiz, a.raiz);
      moverParticulas(ringue.cena);
      limparParticulas();
      // oponente caído no meio do ringue
      a.tocar('Knock_Down', { loop: false, fade: 0 }); a.rm = null;
      a.atual.time = a.atual.getClip().duration - 0.02; a.atual.paused = true;
      a.raiz.position.set(0, 0, 0); a.vira.rotation.y = Math.PI / 2;
      // David em cima do poste do canto, olhando para o meio
      d.tocar('Pulo_D_', { loop: false, fade: 0 }); d.rm = null; d.atual.paused = true;
      d.raiz.position.copy(RINGUE_CANTO); d.vira.rotation.y = -Math.PI / 4;
      el.classList.add('faixas');
      Som.sino(); Som.torcida(7.6);
    }
    ringue.atualizar(dt);
    // cortina: preto até 1,3 s, depois abre da direita para a esquerda
    if (t < 1.3) { preto.style.opacity = 1; preto.style.clipPath = 'none'; }
    else if (t < 1.9) {
      const k = suave((t - 1.3) / 0.6) * 100;
      preto.style.clipPath = `inset(0 ${k}% 0 0)`; preto.style.setProperty('--corte', k + '%'); preto.style.setProperty('--risco', 1);
    } else if (t < 7.75) { preto.style.opacity = 0; preto.style.setProperty('--risco', 0); }
    else { preto.style.clipPath = 'none'; preto.style.opacity = THREE.MathUtils.clamp((t - 7.75) / 0.3, 0, 1); }

    // pose do David no Pulo D. (provoca → agacha → salta)
    const mapa = (t0, t1, c0, c1) => c0 + (c1 - c0) * THREE.MathUtils.clamp((t - t0) / (t1 - t0), 0, 1);
    d.atual.time = t < 3.2 ? mapa(0.45, 3.2, 0.6, 2.0) : t < 4.9 ? mapa(3.2, 4.9, 2.0, 5.6) : t < 6.0 ? mapa(4.9, 6.0, 6.6, 9.4) : 9.45;
    const fim = new THREE.Vector3(0.67, 0.42, -0.67); // os pés; a barriga cai bem em cima do oponente
    if (t >= 6.0 && t < 6.7) {
      const s = (t - 6.0) / 0.7;
      d.raiz.position.lerpVectors(RINGUE_CANTO, fim, s); d.raiz.position.y += Math.sin(Math.PI * s) * 1.5;
      if (d.fx === 'bowser') { // Bowser: vira de costas no ar e cai com o casco de espinhos
        d.vira.rotation.y = -Math.PI / 4 + suave(Math.min(1, s * 2.2)) * Math.PI;
        d.modelo.rotation.x = -suave(Math.min(1, s * 1.3)) * Math.PI / 2;
      } else d.modelo.rotation.x = suave(Math.min(1, s * 1.3)) * Math.PI / 2; // deita de barriga no ar
    } else if (t >= 6.7) {
      const k = t - 6.7;
      d.raiz.position.copy(fim); d.raiz.position.y += Math.abs(Math.sin(k * 11)) * 0.22 * Math.exp(-k * 5);
      if (d.fx === 'bowser') { d.vira.rotation.y = 3 * Math.PI / 4; d.modelo.rotation.x = -Math.PI / 2; }
      else d.modelo.rotation.x = Math.PI / 2;
      a.modelo.scale.copy(C.escalaAlvo); a.modelo.scale.y *= 1 - 0.4 * Math.exp(-k * 5); // amassa
    }
    d.mixer.update(0); a.mixer.update(0);

    // impacto: flash branco → quadro invertido com linhas de velocidade → vermelho estourado → normal
    if (t >= 6.7 && !C.impactou) {
      C.impactou = true; Som.impacto(); tremor = 1.3;
      for (let i = 0; i < 46; i++) {
        const ang = Math.random() * Math.PI * 2, r = 0.4 + Math.random() * 1.2;
        emitir(new THREE.Vector3(Math.cos(ang) * r, 0.1 + Math.random() * 0.3, Math.sin(ang) * r),
          { cor: Math.random() < 0.7 ? 0xd8cbb0 : 0xffe14a, vida: 0.9, vx: Math.cos(ang) * 4, vy: 1 + Math.random() * 2.5, tam: 0.5 + Math.random() * 0.5 });
      }
    }
    const fi = t - 6.7;
    const quadroImpacto = fi < 0 ? 0 : fi < 0.06 ? 1 : fi < 0.2 ? 2 : fi < 0.3 ? 3 : 0;
    for (const n of [1, 2, 3]) { el.classList.toggle('impacto' + n, quadroImpacto === n); document.body.classList.toggle('impacto' + n, quadroImpacto === n); }

    // câmera
    const pos = new THREE.Vector3(), alvoCam = new THREE.Vector3();
    const v = (x, y, z) => new THREE.Vector3(x, y, z);
    const lerp = (A, B, k) => A.clone().lerp(B, k);
    if (t < 3.2) { const k = suave(THREE.MathUtils.clamp((t - 1.3) / 1.9, 0, 1)); pos.copy(lerp(v(2.6, 0.55, 2.3), v(-1.7, 0.8, 2.7), k)); alvoCam.set(-0.3, 0.25, 0); }
    else if (t < 4.9) { const k = suave((t - 3.2) / 1.7); pos.copy(lerp(v(-1.7, 0.8, 2.7), v(0.1, 1.05, 1.7), k)); alvoCam.copy(lerp(v(-0.3, 0.25, 0), v(2.9, 2.25, -2.9), k)); }
    else if (t < 6.0) { const k = (t - 4.9) / 1.1; pos.copy(lerp(v(0.1, 1.05, 1.7), v(0.8, 1.25, 0.9), k)); alvoCam.set(2.9, 2.2, -2.9); }
    else if (t < 6.7) { pos.set(-2.6, 1.7, 4.6); alvoCam.copy(d.raiz.position).lerp(v(0, 0.4, 0), 0.5); alvoCam.y += 0.4; }
    else { const k = Math.min(1, (t - 6.7) / 1.1); pos.copy(lerp(v(2.0, 0.5, 2.2), v(1.3, 0.95, 2.8), k)); alvoCam.set(0, 0.35, 0); }
    camPos.copy(pos); camPosDesejada.copy(pos); camAlvo.copy(alvoCam); camAlvoDesejado.copy(alvoCam);
    if (t >= 8.05) this.finalizarRingue();
  },

  // Volta para a luta: o oponente já caído onde foi agarrado e o David no mesmo lugar.
  finalizarRingue() {
    const C = this.cinema; if (!C) return;
    this.cinema = null;
    const d = C.dono, a = C.alvo;
    cena.add(d.raiz, a.raiz);
    moverParticulas(cena); limparParticulas();
    d.modelo.rotation.x = 0; a.modelo.scale.copy(C.escalaAlvo);
    for (const n of [1, 2, 3]) document.body.classList.remove('impacto' + n);
    d.x = C.x0; d.y = 0; d.noAr = false; d.encerrarMagia();
    a.x = C.xAlvo; a.y = 0;
    this.fase = 'luta'; this.podeLutar = true;
    this.aplicarGolpe(d, a, GOLPE_RINGUE, new THREE.Vector3(a.x, 0.5, 0.3));
    if (a.estado === 'derrubado') { a.atual.time = 1.0; if (a.rm) a.rm.t = 1.0; a.caiu = true; }
    this.congelar = 0;
    d.sincronizar(); a.sincronizar();
    this.cameraLuta(); camPos.copy(camPosDesejada); camAlvo.copy(camAlvoDesejado);
    // a tela preta some devagar já na arena
    const el = $('cinema'), preto = el.querySelector('.preto');
    el.classList.remove('faixas');
    preto.style.clipPath = 'none'; preto.style.opacity = 1;
    requestAnimationFrame(() => { preto.style.transition = 'opacity .4s'; preto.style.opacity = 0; });
    setTimeout(() => { if (!this.cinema) document.body.classList.remove('cinema'); }, 420);
  },

  abortarCinema() {
    const C = this.cinema; if (!C) return;
    this.cinema = null;
    moverParticulas(cena);
    C.dono.modelo.rotation.x = 0; C.alvo.modelo.scale.copy(C.escalaAlvo);
    for (const n of [1, 2, 3]) document.body.classList.remove('impacto' + n);
    document.body.classList.remove('cinema');
  },

  limparMagias() {
    for (const lista of ['faixas', 'espinhas']) { for (const o of this[lista]) cena.remove(o.vis); this[lista] = []; }
    for (const g of this.gosmas) cena.remove(g.m);
    this.gosmas = [];
    for (const l of this.leticias) cena.remove(l.vis);
    this.leticias = [];
    for (const p of this.pernas) cena.remove(p.vis);
    this.pernas = [];
    limparParticulas();
    for (const l of this.latas) { l.vis.grupo.visible = l.vis.aviso.visible = l.vis.sombra.visible = false; this.latasLivres.push(l.vis); }
    this.latas = [];
    for (const p of this.patinetes) cena.remove(p.vis);
    this.patinetes = [];
  },

  atualizarLaser(dono, alvo, ligado, dt) {
    if (!dono.laserVis) dono.laserVis = criarLaser(CORES_LASER[dono.fx] ? dono.fx : dono.ficha.modelo || 'gustavo');
    const L = dono.laserVis, u = L.userData;
    if (!ligado) { L.visible = false; u.luz.intensity = 0; dono.laserT = 0; return; }
    dono.laserT = (dono.laserT || 0) + dt;
    const a = dono.posOsso('E'), b = dono.posOsso('D');
    // Gustavo: entre as duas mãos. Pietro: da mão que está esticada para a frente.
    const origem = dono.ficha.modelo === 'pietro' ? ((a.x - b.x) * dono.lado > 0 ? a : b) : a.add(b).multiplyScalar(0.5);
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
    if (u.coracoes) u.coracoes.forEach((c, i) => {
      const x = (dono.laserT * 7 + i * 1.1) % 15.4;
      c.visible = x < comp;
      c.position.set(x, Math.sin(dono.laserT * 9 + i * 1.7) * 0.32 * abre, Math.cos(dono.laserT * 7 + i) * 0.25 + 0.1);
      c.scale.setScalar((0.32 + Math.sin(dono.laserT * 20 + i) * 0.06) * abre);
    });
    if (u.raios && (dono.laserT - (u.ultimoRaio || 0) > 0.045 || !u.ultimoRaio)) { // redesenha o raio
      u.ultimoRaio = dono.laserT;
      const A = new THREE.Vector3(), B = new THREE.Vector3(), d = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
      u.raios.forEach((linha, r) => {
        const n = linha.length, amp = (r === 0 ? 0.16 : 0.32) * abre, grossura = r === 0 ? 0.06 : 0.035;
        let ant = new THREE.Vector3(0, 0, 0);
        for (let i = 0; i < n; i++) {
          const x = comp * (i + 1) / n, fim = i === n - 1;
          const prox = new THREE.Vector3(x, fim ? 0 : (Math.random() - 0.5) * 2 * amp, fim ? 0 : (Math.random() - 0.5) * 2 * amp);
          A.copy(ant); B.copy(prox); d.subVectors(B, A); const len = d.length();
          const m = linha[i]; m.position.addVectors(A, B).multiplyScalar(0.5);
          m.quaternion.setFromUnitVectors(X, d.normalize()); m.scale.set(len, grossura, grossura);
          ant = prox;
        }
      });
      if (Math.random() < 0.6) zigueZague(origem.clone().add(new THREE.Vector3(dono.lado * Math.random() * comp, (Math.random() - 0.5) * 0.4, 0)));
    }
    tremor = Math.max(tremor, 0.06);
    // dano em pulsos enquanto o oponente estiver na frente e não tiver pulado por cima
    dono.proxTick -= dt;
    const dx = (alvo.x - dono.x) * dono.lado;
    if (dono.proxTick <= 0 && dx > 0 && alvo.y < 0.75 && !alvo.invulneravel()) {
      dono.proxTick = 0.2; dono.ticks++;
      const g = dono.ticks >= 6 ? { ...GOLPE_LASER, dano: 7, derruba: true } : GOLPE_LASER;
      const pegou = this.aplicarGolpe(dono, alvo, g, new THREE.Vector3(alvo.x - dono.lado * 0.25, origem.y, 0.3));
      if (pegou && dono.ficha.modelo === 'pietro') alvo.lentidao = Math.max(alvo.lentidao || 0, 3); // o laser branco deixa lento
    }
  },

  mostrarCombo() {
    const cb = this.combo, el = $('combo');
    if (cb.n >= 2) {
      el.innerHTML = `${cb.n} GOLPES<small>${cb.dano} de dano</small>`;
      el.style.left = cb.atacante.time === 0 ? '' : 'auto';
      el.style.right = cb.atacante.time === 0 ? '' : 'max(16px, env(safe-area-inset-right))';
      el.classList.add('on');
    }
    if (this.treino) $('tUltimo').textContent = `${cb.n} ${cb.n === 1 ? 'golpe' : 'golpes'} · ${cb.dano} dano`;
  },

  // ----- fluxo
  irMenu() {
    Online.sair();
    this.fase = 'menu'; this.podeLutar = false; this.pausado = false;
    this.limparLutadores();
    $('controles').classList.remove('on');
    mostrar('menu');
    iniciarHerois();
    focarMenu(menuFoco);
  },

  limparLutadores() {
    this.abortarCinema();
    for (const f of new Set([...(this.todos || []), this.p1, this.p2])) if (f) f.descartar();
    this.p1 = this.p2 = null; this.todos = []; this.equipes = []; this.helpers = null; this.trocas = [];
    this.bot = null;
    this.limparMagias();
  },

  // Tela de modos (depois do JOGAR): lista arrastável à esquerda, logo e um lutador à direita.
  irGaleria() {
    piscarBranco(() => {
      this.limparLutadores();
      this.fase = 'galeria'; this.podeLutar = false; this.pausado = false;
      $('controles').classList.remove('on');
      mostrar('galeria');
      Galeria.abrir();
    });
  },

  irModos(comFlash, livre = false) {
    const abrir = () => {
      this.limparLutadores();
      this.fase = 'modos'; this.podeLutar = false; this.pausado = false;
      $('controles').classList.remove('on');
      mostrar('modos');
      Modos.abrir(livre);
    };
    if (comFlash) piscarBranco(abrir); else abrir();
  },

  // modo: 'treino' | '1v1' | '2v2' | 'helper'
  irSelecao(modo) {
    if (modo) { this.modo = modo; this.treino = modo === 'treino'; }
    this.limparLutadores();
    this.fase = 'selecao'; this.selConfirmado = false; this.podeLutar = false;
    this.passos = PASSOS[this.modo];
    this.escolhas = {}; this.gradeSkins = null;
    $('selModo').textContent = NOMES_MODO[this.modo];
    $('faixaJogo').textContent = 'RESENHA FIGHTERS · '.repeat(8);
    this.montarGrade();
    this.irPasso(0, true);
    $('controles').classList.remove('on');
    mostrar('selecao');
  },

  passo() { return this.passos[this.passoI]; },
  ladoPasso(p = this.passo()) { return p.startsWith('p2') ? 'P2' : 'P1'; },
  cursorAtual() { return this.ladoPasso() === 'P2' ? this.cursor2 : this.cursor; },

  // Vai para uma etapa da escolha (seu lutador, parceiro, helper, oponente...)
  irPasso(i, inicio) {
    this.passoI = i;
    const p = this.passo(), lado = this.ladoPasso(p);
    for (const k of this.passos.slice(i)) delete this.escolhas[k];
    $('faixaTitulo').textContent = (TITULOS_PASSO[p] + ' · ').repeat(8);
    $('selDica').textContent = lado === 'P1'
      ? `${ROTULO_PASSO[p]} · toque para ver · toque de novo para escolher`
      : `${this.rotuloP2()} · escolha contra quem vai lutar`;
    this.atualizarTimes();
    if (lado === 'P1') {
      [...$('grade').children].forEach((s) => s.classList.remove('cpu'));
      this.definirP2(null);
      const ant = this.escolhas[this.passos[i - 1]] ?? (this.modo === 'online' ? Online.minhaEscolha : this.escolhaP1);
      this.moverCursor(Math.max(0, this.posNaLista(ant)), true);
    } else {
      const ant = p === 'p2' ? this.escolhaP2 : this.escolhas.p2;
      this.moverCursor(this.posNaLista(ant) >= 0 ? this.posNaLista(ant) : this.cursor, true);
    }
  },

  // Fichinhas de quem já foi escolhido (2v2 e helper)
  atualizarTimes() {
    for (const lado of ['P1', 'P2']) {
      const el = $('time' + lado); el.innerHTML = '';
      const meus = this.passos.filter((p) => this.ladoPasso(p) === lado);
      if (meus.length < 2) { el.style.display = 'none'; continue; }
      el.style.display = '';
      const vistos = {};
      for (const p of meus) {
        const v = this.escolhas[p];
        const d = document.createElement('div'); d.className = 'ficha' + (p === this.passo() ? ' agora' : '');
        if (v !== undefined) {
          const img = document.createElement('img'); img.src = artes.rosto[v] || ''; img.alt = '';
          const n = vistos[v] = (vistos[v] || 0) + 1;
          if (n > 1 || (lado === 'P2' && Object.entries(this.escolhas).some(([k, x]) => x === v && this.ladoPasso(k) === 'P1'))) img.style.filter = 'hue-rotate(160deg) saturate(1.4)';
          d.append(img);
        } else d.innerHTML = '<b>?</b>';
        const s = document.createElement('span'); s.textContent = ROTULO_PASSO[p]; d.append(s);
        el.append(d);
      }
    }
  },

  rotuloP2() { return this.treino ? 'BONECO' : 'CPU'; },

  // A grade mostra os lutadores ou, com o botão SKINS, as skins do lutador escolhido (a primeira é a padrão)
  lista() { return this.gradeSkins === null || this.gradeSkins === undefined ? GRADE : [this.gradeSkins, ...skinsDe(this.gradeSkins)]; },
  posNaLista(v) {
    const l = this.lista(); let i = l.indexOf(v);
    if (i < 0 && typeof v === 'number' && ELENCO[v]?.skinDe !== undefined) i = l.indexOf(ELENCO[v].skinDe);
    return i;
  },
  // botão SKINS: só aparece quando o lutador no cursor tem skins
  atualizarBotaoSkin() {
    const v = this.lista()[this.cursorAtual()];
    const base = typeof v === 'number' ? (ELENCO[v].skinDe ?? v) : null;
    const tem = base !== null && skinsDe(base).length > 0 && !this.selConfirmado;
    const b = $('btnSkin');
    b.style.display = tem || (this.gradeSkins != null && !this.selConfirmado) ? '' : 'none';
    b.classList.toggle('on', this.gradeSkins != null);
    b.textContent = this.gradeSkins != null ? '◀ LUTADORES' : '★ SKINS';
  },
  alternarSkins() {
    if (this.fase !== 'selecao' || this.selConfirmado) return;
    const v = this.lista()[this.cursorAtual()];
    if (this.gradeSkins != null) this.gradeSkins = null;
    else {
      if (typeof v !== 'number') return;
      const base = ELENCO[v].skinDe ?? v;
      if (!skinsDe(base).length) return;
      this.gradeSkins = base;
    }
    Som.cursor();
    this.montarGrade();
    this.moverCursor(Math.max(0, this.posNaLista(v)), true);
  },

  montarGrade() {
    const g = $('grade'); g.innerHTML = '';
    const emSkins = this.gradeSkins != null;
    g.classList.toggle('skins', emSkins);
    this.lista().forEach((v, i) => {
      const s = document.createElement('button');
      if (typeof v === 'number') {
        s.className = 'slot' + (emSkins ? ' skin' : '');
        const img = document.createElement('img'); img.src = artes.rosto[v] || ''; img.alt = '';
        const t = document.createElement('span'); t.textContent = emSkins ? (ELENCO[v].skin || 'PADRÃO') : ELENCO[v].curto;
        s.append(img, t);
      } else if (v === 'aleatorio') { s.className = 'slot aleatorio'; s.innerHTML = '<b>?</b><span>SORTEAR</span>'; }
      else { s.className = 'slot bloqueado'; s.innerHTML = '<b>?</b><span>EM BREVE</span>'; }
      s.addEventListener('click', () => {
        Som.ligar();
        if (this.selConfirmado) return;
        if (v === null) { Som.defesa(); return; }
        if (this.cursorAtual() === i) this.confirmarSelecao(); else this.moverCursor(i);
      });
      g.appendChild(s);
    });
    // escolhendo o lado da CPU: a marca do 1P continua no lutador dele
    if (!emSkins && this.passos && this.passo() && this.ladoPasso() === 'P2') g.children[this.cursor]?.classList.add('cursor');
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
    const l = this.lista();
    if (l[i] === null || l[i] === undefined) return;
    const v = l[i];
    const slots = [...$('grade').children];
    if (this.ladoPasso() === 'P2') {
      this.cursor2 = i;
      slots.forEach((s, k) => { s.classList.toggle('cpu', k === i); s.dataset.cpu = this.rotuloP2(); });
      this.definirP2(v);
    } else {
      this.cursor = i;
      slots.forEach((s, k) => s.classList.toggle('cursor', k === i));
      const nome = v === 'aleatorio' ? 'SORTEAR' : ELENCO[v].nome;
      const p = this.passo();
      $('selNomeP1').textContent = (p === 'p1' ? '' : ROTULO_PASSO[p] + ': ') + nome;
      $('faixaP1').textContent = `1P ${nome} · `.repeat(10);
      this.mostrarLado('P1', v === 'aleatorio' ? null : v);
    }
    this.atualizarBotaoSkin();
    if (!silencioso) Som.cursor();
  },

  confirmarSelecao() {
    if (this.selConfirmado) return;
    const validos = ELENCO.map((_, i) => i).filter((i) => !ELENCO[i].fora && ELENCO[i].skinDe === undefined);
    const sortear = () => validos[Math.floor(Math.random() * validos.length)];
    const p = this.passo(), lado = this.ladoPasso(p);
    let v = this.lista()[this.cursorAtual()];
    if (v === 'aleatorio') { v = sortear(); this.moverCursor(GRADE.indexOf(v), true); }
    this.escolhas[p] = v;
    if (this.gradeSkins != null) { // escolheu a skin: a grade volta a mostrar os lutadores
      this.gradeSkins = null; this.montarGrade();
      const k = this.posNaLista(v), slots = [...$('grade').children];
      if (lado === 'P2') { this.cursor2 = k; slots.forEach((s, j) => { s.classList.toggle('cpu', j === k); s.dataset.cpu = this.rotuloP2(); }); }
      else { this.cursor = k; slots.forEach((s, j) => s.classList.toggle('cursor', j === k)); }
    }
    if (p === 'p1') this.escolhaP1 = v;
    if (p === 'p2') this.escolhaP2 = v;
    Som.confirma();
    const b = $('busto' + lado); b.classList.remove('entra', 'flash'); void b.offsetWidth; b.classList.add('flash');
    if (lado === 'P2') this.definirP2(v);
    if (this.passoI < this.passos.length - 1) { this.irPasso(this.passoI + 1); return; }
    this.atualizarTimes();
    this.selConfirmado = true;
    this.atualizarBotaoSkin();
    if (this.modo === 'online') { Online.minhaEscolha = v; setTimeout(() => { if (this.fase === 'selecao') Online.abrir(); }, 600); return; }
    if (this.treino) { // treino: o boneco é o mesmo lutador (com outra cor), na arena de teste
      this.escolhas.p2 = this.escolhaP2 = v; this.mapa = 0;
      setTimeout(() => { if (this.fase === 'selecao') this.irVS(); }, 600);
      return;
    }
    setTimeout(() => { if (this.fase === 'selecao') this.irMapas(); }, 700);
  },

  voltarSelecao() {
    if (this.fase !== 'selecao' || this.selConfirmado) return;
    if (this.passoI > 0) { this.irPasso(this.passoI - 1); Som.cursor(); } else this.irModos(false, this.modo !== 'treino' && this.modo !== 'online');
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
    mostrar('mapas');
    this.moverMapa(this.mapaCursor ?? 0, true); // depois de mostrar, para a fila de baixo centralizar o escolhido
  },

  moverMapa(i, silencioso) {
    this.mapaCursor = i;
    const itens = [...$('mapaLista').children];
    const pos = i === 'aleatorio' ? MAPAS.length : i;
    itens.forEach((b, k) => b.classList.toggle('foco', k === pos));
    itens[pos].scrollIntoView({ block: 'nearest', inline: 'center', behavior: silencioso ? 'auto' : 'smooth' });
    $('mapaConta').textContent = i === 'aleatorio' ? '?' : `${i + 1} / ${MAPAS.length}`;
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
    const e = this.escolhas, p1 = ELENCO[e.p1], p2 = ELENCO[e.p2];
    $('vsBustoP1').src = artes.busto[e.p1]; $('vsBustoP2').src = artes.busto[e.p2];
    $('vsBustoP2').style.filter = this.treino || (e.p2 === e.p1 && !e.p1b) ? 'hue-rotate(160deg) saturate(1.3)' : '';
    const dupla = this.modo === '2v2';
    $('vsNomeP1').textContent = dupla ? `${p1.assinatura} & ${ELENCO[e.p1b].assinatura}` : p1.assinatura;
    $('vsNomeP2').textContent = this.treino ? 'Boneco' : dupla ? `${p2.assinatura} & ${ELENCO[e.p2b].assinatura}` : p2.assinatura;
    $('vsGolpeP1').textContent = this.modo === 'helper' ? 'Helper: ' + ELENCO[e.ajuda].assinatura : dupla ? 'Dupla' : p1.magia;
    $('vsGolpeP2').textContent = this.treino ? 'Saco de pancada' : dupla ? 'Dupla' : p2.magia;
    $('vsMapa').textContent = MAPAS[this.mapa ?? 0].nome;
    mostrar('vs');
    Som.queda(); setTimeout(() => this.fase === 'vs' && Som.anuncio(true), 450);
  },

  iniciarPartida() {
    const online = this.modo === 'online';
    if (online) Online.antesDeIniciar();
    try { this.iniciarPartidaSemente(); } finally { if (online) Online.depoisDeIniciar(); }
  },

  iniciarPartidaSemente() {
    this.limparLutadores(); this.pausado = false;
    ativarMapa(this.mapa ?? 0);
    const e = this.escolhas, usados = {};
    // o mesmo lutador repetido na partida ganha outra cor
    const criar = (i, time) => {
      const n = usados[i] || 0; usados[i] = n + 1;
      const f = new Lutador(i, n ? TINTAS[(n - 1) % TINTAS.length] : null);
      f.time = time; f.bot = time === 1; this.todos.push(f);
      return f;
    };
    this.equipes = [[criar(e.p1, 0)], [criar(e.p2, 1)]];
    if (this.modo === '2v2') { this.equipes[0].push(criar(e.p1b, 0)); this.equipes[1].push(criar(e.p2b, 1)); }
    if (this.modo === 'helper') {
      const validos = ELENCO.map((_, i) => i).filter((i) => !ELENCO[i].fora && ELENCO[i].skinDe === undefined);
      const ajudaCpu = validos[Math.floor(Math.random() * validos.length)];
      this.helpers = [criar(e.ajuda, 0), criar(ajudaCpu, 1)].map((luta) => ({ luta, cargas: 2, recarga: 0, ativo: null }));
    }
    this.p1 = this.equipes[0][0]; this.p2 = this.equipes[1][0];
    cena.add(this.p1.raiz, this.p2.raiz);
    this.p1.ctrl = this.ctrlEsquerda();
    this.vitorias = [0, 0]; this.round = 1;
    this.atualizarNomes();
    document.body.classList.toggle('modo-dupla', this.modo === '2v2');
    document.body.classList.toggle('modo-online', this.modo === 'online');
    document.body.classList.toggle('modo-helper', this.modo === 'helper');
    $('treinoPainel').classList.toggle('on', this.treino);
    $('tUltimo').textContent = '0 golpes · 0 dano';
    $('relogio').style.visibility = 'visible';
    this.atualizarBoneco();
    mostrar('hud');
    $('controles').classList.toggle('on', TOQUE);
    this.prepararRound(true);
  },

  atualizarNomes() {
    const n1 = this.p1.ficha.nome, n2 = this.treino ? 'BONECO' : this.p2.ficha.nome;
    const on = this.modo === 'online';
    document.querySelector('.lado.p1 .nome').textContent = n1 + (on ? ` · ${Online.nomes[0]}${Online.lado === 0 ? ' (VOCÊ)' : ''}` : '');
    document.querySelector('.lado.p2 .nome').textContent = n2 + (on ? ` · ${Online.nomes[1]}${Online.lado === 1 ? ' (VOCÊ)' : ''}` : this.treino ? '' : ' (CPU)');
    if (this.helpers) this.helpers.forEach((h, i) => { document.querySelector(`.lado.p${i + 1} .cargas small`).textContent = 'HELPER ' + h.luta.ficha.curto; });
  },

  atualizarBoneco() {
    this.bot = (!this.treino || this.modoBoneco === 'bot') ? new Bot(this.p2, this.p1, 1) : null;
    this.p2.ctrl.firme = this.treino && this.modoBoneco === 'defende';
    $('tModo').textContent = 'Boneco: ' + { parado: 'PARADO', defende: 'DEFENDE', bot: 'LUTA' }[this.modoBoneco];
  },

  prepararRound(comIntro) {
    // no 2v2 cada round começa com o primeiro de cada dupla; o parceiro espera fora
    for (const eq of this.equipes) for (const f of eq) { f.fora = false; f.raiz.removeFromParent(); f.preparar(0, 1); }
    this.p1 = this.equipes[0][0]; this.p2 = this.equipes[1][0];
    cena.add(this.p1.raiz, this.p2.raiz);
    if (this.bot) { this.bot.eu = this.p2; this.bot.alvo = this.p1; }
    this.trocas = [];
    if (this.helpers) for (const h of this.helpers) { h.cargas = 2; h.recarga = 0; this.dispensarHelper(h); }
    this.atualizarNomes();
    this.p1.preparar(-1.7, 1); this.p2.preparar(1.7, -1);
    this.p1.ctrl = this.ctrlEsquerda(); this.p1.ctrl.limpar();
    this.tempo = 60; this.podeLutar = false; this.combo.n = 0; this.combo.t = 0;
    this.limparMagias();
    $('combo').classList.remove('on');
    this.atualizarHud(true);
    this.faseT = 0;
    if (comIntro) {
      this.fase = 'intro'; this.introEtapa = -1;
      const sorteia = (f) => f.ficha.modelo === 'david' ? ENTRADA_DAVID : ENTRADAS[Math.floor(Math.random() * ENTRADAS.length)];
      this.entradaP1 = sorteia(this.p1); this.entradaP2 = sorteia(this.p2);
      this.p1.x = -1.7 - Lutador.distanciaEntrada(this.entradaP1);
      this.p2.x = 1.7 + Lutador.distanciaEntrada(this.entradaP2);
      this.p1.sincronizar(); this.p2.sincronizar();
      const t1 = this.entradaP1.dur + 0.35, t2 = t1 + this.entradaP2.dur + 0.35;
      this.introTempos = [t1, t2, t2 + 1.0];
    }
    else { this.fase = 'anuncio'; this.anuncioEtapa = -1; }
  },

  // online: os dois lados são controlados pela rede; fora dele, o lado esquerdo é você
  ctrlEsquerda() { return this.modo === 'online' ? Online.ctrl[0] : controleJogador; },
  // o seu lutador (no online, quem entrou depois fica à direita)
  eu() { return this.modo === 'online' && Online.lado === 1 ? this.p2 : this.p1; },
  oponente() { return this.eu() === this.p1 ? this.p2 : this.p1; },

  alvoDe(dono) { return dono.time === 0 ? this.p2 : this.p1; },
  // vida que sobra de uma dupla (para o tempo esgotado)
  vidaTime(t) { return this.equipes[t].reduce((s, f) => s + (f.fora ? 0 : Math.max(0, f.vida)), 0); },

  nocaute(vencedor, perdedor) {
    perdedor.fora = true;
    const reserva = this.equipes[perdedor.time].find((f) => !f.fora && f !== perdedor);
    if (reserva && !this.trocas.some((t) => t.entra === reserva)) {
      // 2v2: o parceiro entra no lugar de quem caiu, e a luta continua
      this.trocas.push({ sai: perdedor, entra: reserva, t: 0 });
      anunciar('K.O.!', 'ENTRA ' + reserva.ficha.nome); Som.anuncio(true);
      return;
    }
    this.podeLutar = false; this.fase = 'ko'; this.faseT = 0; this.lento = 0.3;
    this.vencedorRound = perdedor.time === 0 ? this.p2 : this.p1;
    anunciar('K.O.!', '', true); Som.anuncio(true);
  },

  atualizarTrocas(dt) {
    for (const tr of this.trocas) {
      tr.t += dt;
      if (tr.feito || tr.t < 1.3) continue;
      tr.feito = true;
      const sai = tr.sai, f = tr.entra, time = sai.time;
      const q = sai.posOsso('Q');
      for (let i = 0; i < 16; i++) emitir(q, { cor: 0xd8cbb8, vida: 0.6, vx: (Math.random() - 0.5) * 3, vy: Math.random() * 2, tam: 0.4 });
      sai.raiz.removeFromParent();
      const outro = time === 0 ? this.p2 : this.p1;
      const x = outro.x > 0 ? -LIMITE + 0.8 : LIMITE - 0.8;
      f.preparar(x, Math.sign(outro.x - x) || 1);
      f.y = 6; f.noAr = true; f.vy = -2; f.vx = 0; f.mudar('pulo'); f.pose('Cautious_Crouch_Walk_Forward_inplace', 0.35, 0);
      cena.add(f.raiz); f.sincronizar();
      if (time === 0) { this.p1 = f; f.ctrl = this.ctrlEsquerda(); }
      else this.p2 = f;
      if (this.bot) { this.bot.eu = this.p2; this.bot.alvo = this.p1; this.p2.bot = true; }
      if (this.treino) this.p2.ctrl.firme = this.modoBoneco === 'defende';
      this.atualizarNomes(); this.atualizarHud(true);
      anunciar(f.ficha.nome, time === 0 ? 'SEU PARCEIRO ENTROU' : 'O PARCEIRO DO CPU ENTROU');
      Som.pulo();
    }
    this.trocas = this.trocas.filter((t) => !t.feito);
  },

  // ----- Helper: cai do céu onde o dono está, solta a magia de nível 1 e vai embora voando
  chamarHelper(time) {
    const h = this.helpers?.[time];
    if (!h || h.ativo || h.cargas < 1 || this.fase !== 'luta' || !this.podeLutar) { if (time === 0 && h) Som.negado(); return false; }
    const dono = time === 0 ? this.p1 : this.p2, f = h.luta;
    h.cargas--;
    f.preparar(THREE.MathUtils.clamp(dono.x - dono.lado * 0.85, -LIMITE, LIMITE), dono.lado);
    f.y = 10; f.noAr = true; f.vy = -9; f.vx = 0; f.mudar('pulo'); f.pose('Cautious_Crouch_Walk_Forward_inplace', 0.35, 0);
    f.energia = 0; f.bot = true;
    cena.add(f.raiz); f.sincronizar();
    h.ativo = { fase: 'cai', t: 0 };
    Som.magica();
    return true;
  },

  dispensarHelper(h) {
    if (!h.ativo) return;
    h.luta.raiz.removeFromParent();
    if (h.luta.pernaVis) { cena.remove(h.luta.pernaVis); h.luta.pernaVis = null; }
    if (h.luta.laserVis) h.luta.laserVis.visible = false;
    h.ativo = null;
  },

  atualizarHelpers(dt) {
    if (!this.helpers) return;
    for (const h of this.helpers) {
      if (h.cargas < 2) { if (this.fase === 'luta') { h.recarga += dt; if (h.recarga >= HELPER_RECARGA) { h.recarga = 0; h.cargas++; } } }
      else h.recarga = 0;
      const A = h.ativo; if (!A) continue;
      const f = h.luta, alvo = this.alvoDe(f);
      A.t += dt;
      const rastro = () => { const q = f.posOsso('Q'); for (let i = 0; i < 2; i++) emitir(q, { cor: Math.random() < 0.5 ? 0xffffff : 0xffd23f, vida: 0.4, vx: (Math.random() - 0.5), vy: f.vy > 0 ? -3 : 3, tam: 0.3 }); };
      if (A.fase === 'cai') {
        f.atualizar(dt, alvo, this); rastro();
        if (!f.noAr) {
          A.fase = 'magia'; A.t = 0; tremor = Math.max(tremor, 0.2); Som.queda();
          for (let i = 0; i < 14; i++) emitir(new THREE.Vector3(f.x, 0.1, 0.2), { cor: 0xd8cbb8, vida: 0.5, vx: (Math.random() - 0.5) * 4, vy: Math.random() * 1.5, tam: 0.35 });
          f.lado = Math.sign(alvo.x - f.x) || f.lado; f.anguloVira = f.lado * Math.PI / 2;
          f.lancarMagia(MAGIA_HELPER[f.ficha.modelo || 'gustavo'], alvo);
        }
      } else if (A.fase === 'magia') {
        f.atualizar(dt, alvo, this);
        if ((f.estado !== 'magia' && A.t > 0.2) || A.t > 6) {
          A.fase = 'sobe'; A.t = 0;
          if (f.magia) f.encerrarMagia();
          f.mudar('helper'); f.vy = 0; f.pose('Cautious_Crouch_Walk_Forward_inplace', 0.35, 0.1);
          Som.pulo();
        }
      } else {
        f.vy = 4 + A.t * 40; f.y += f.vy * dt; f.mixer.update(dt); rastro();
        if (f.y > 12) this.dispensarHelper(h);
      }
      if (h.ativo) { f.x = THREE.MathUtils.clamp(f.x, -LIMITE, LIMITE); f.sincronizar(dt); }
    }
  },

  tempoEsgotado() {
    this.podeLutar = false; this.fase = 'ko'; this.faseT = 0.6;
    const a = this.vidaTime(0), b = this.vidaTime(1);
    this.vencedorRound = a === b ? null : a > b ? this.p1 : this.p2;
    anunciar('TEMPO!', '', true); Som.anuncio(false);
  },

  fimDoRound() {
    const v = this.vencedorRound;
    if (v === this.p1) this.vitorias[0]++; else if (v === this.p2) this.vitorias[1]++;
    this.atualizarHud(true);
    if (v) { v.mudar('vitoria'); v.ctrl.limpar(); v.vx = 0; v.tocar('Scheming_Hand_Rub', { fade: 0.35 }); }
    const eu = this.eu(), outro = this.modo === 'online' ? 'OPONENTE' : 'CPU';
    const quem = v === eu ? 'VOCÊ VENCEU O ROUND' : v ? `${outro} VENCEU O ROUND` : 'EMPATE';
    anunciar(v === eu ? 'VITÓRIA' : v ? 'DERROTA' : 'EMPATE', quem, true);
    this.fase = 'fimRound'; this.faseT = 0;
  },

  depoisDoRound() {
    limparAnuncio();
    const [a, b] = this.vitorias;
    if (a >= 2 || b >= 2 || this.round >= 5) {
      this.fase = 'fim'; this.faseT = 0; this.podeLutar = false; this.fimMostrado = false;
      const meu = this.eu() === this.p1 ? a : b, dele = this.eu() === this.p1 ? b : a;
      $('fimTitulo').textContent = meu > dele ? 'VOCÊ VENCEU!' : meu < dele ? 'VOCÊ PERDEU!' : 'EMPATE!';
      if (this.modo === 'online') Online.prepararFim();
      else { $('fRevanche').textContent = 'REVANCHE'; $('fPersonagem').textContent = 'TROCAR LUTADOR'; }
      $('controles').classList.remove('on');
      // o campeão dança; o painel aparece depois de alguns segundos
      this.campeao = a > b ? this.p1 : a < b ? this.p2 : null;
      if (this.campeao) { this.campeao.dancar(); anunciar(this.campeao === this.eu() ? 'VOCÊ VENCEU!' : this.modo === 'online' ? 'OPONENTE VENCEU!' : 'CPU VENCEU!', 'FIM DE LUTA', true); }
      return;
    }
    this.round++;
    this.prepararRound(false);
  },

  atualizarHud(tudo) {
    const lados = [this.p1, this.p2];
    document.querySelectorAll('.lado').forEach((el, i) => {
      const v = Math.max(0, lados[i].vida) / VIDA_MAX * 100;
      el.querySelector('.cheia').style.width = v + '%';
      el.querySelector('.dano').style.width = v + '%';
      el.querySelector('.vida').classList.toggle('baixa', v < 30);
      el.classList.toggle('furia', lados[i].furia());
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
    if (this.modo === '2v2') document.querySelectorAll('.lado .reserva').forEach((el, i) => {
      const f = this.equipes[i]?.find((x) => x !== lados[i]); if (!f) return;
      el.querySelector('b').textContent = f.ficha.curto;
      el.querySelector('u').style.width = (f.fora ? 0 : Math.max(0, f.vida) / VIDA_MAX * 100) + '%';
      el.classList.toggle('fora', !!f.fora);
    });
    if (this.helpers) this.helpers.forEach((h, i) => {
      const pips = document.querySelectorAll(`.lado.p${i + 1} .cargas i`);
      pips.forEach((p, k) => p.style.setProperty('--k', k < h.cargas ? 1 : k === h.cargas ? h.recarga / HELPER_RECARGA : 0));
      if (i === 0) { const b = $('btnHelper'); b.dataset.cargas = h.cargas; b.style.setProperty('--carga', h.cargas >= 2 ? 1 : h.recarga / HELPER_RECARGA); b.classList.toggle('pronto', h.cargas > 0 && !h.ativo); }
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
      case 'cinema': this.quadroCinema(dtReal); break;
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
      if (etapa === 0) { p1.entrar(this.entradaP1, -1.7); anunciar(ELENCO[this.escolhaP1].nome, this.modo === 'online' ? Online.nomes[0] : 'JOGADOR 1'); Som.anuncio(false); }
      if (etapa === 1) { p2.entrar(this.entradaP2, 1.7); anunciar(this.treino ? 'BONECO' : ELENCO[this.escolhaP2].nome, this.treino ? 'TREINO' : this.modo === 'online' ? Online.nomes[1] : 'CPU'); Som.anuncio(false); }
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
    this.p1.ctrl = this.ctrlEsquerda();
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

    if (this.bot && this.helpers && this.helpers[1].cargas > 0 && !this.helpers[1].ativo && this.fase === 'luta'
      && LIVRES.has(p2.estado) && Math.random() < dt * 0.3) this.chamarHelper(1); // o CPU também chama o helper dele
    p1.atualizar(dt, p2, this); p2.atualizar(dt, p1, this);
    this.atualizarHelpers(dt);
    this.atualizarTrocas(dt);
    this.atualizarLatas(dt);
    this.atualizarPatinetes(dt);
    this.atualizarPernas(dt);
    this.atualizarFaixas(dt);
    this.atualizarEspinhas(dt);
    this.atualizarLeticias(dt);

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
        if (f.vida < VIDA_MAX && (cb.t <= 0 || cb.alvo !== f) && LIVRES.has(f.estado)) f.vida = Math.min(VIDA_MAX, f.vida + dt * 190);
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
  { modelo: 'david', clipe: 'Agarr_o_D_', t: 1.1, giro: -0.9, matiz: 45, luz: 0xffc21a },
  { modelo: 'david', clipe: 'Pulo_D_', t: 3.0, giro: -0.5, matiz: 340, luz: 0xff2a4a },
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
  // ordem totalmente aleatória (só não repete a que já está na tela)
  let i = Math.floor(Math.random() * lista.length);
  if (lista.length > 1 && i === heroiAtual) i = (i + 1 + Math.floor(Math.random() * (lista.length - 1))) % lista.length;
  heroiAtual = i;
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

// ---------------------------------------------------------------- Tela de modos
// Lista à esquerda que se arrasta para cima e para baixo; à direita o logo e um lutador
// que entra, faz um movimento e para (um diferente para cada modo).
const MODOS = [
  { id: 'historia', nome: 'HISTÓRIA', breve: true, desc: 'A história da resenha, capítulo por capítulo. Em breve!',
    heroi: { modelo: 'gustavo', clipe: 'mage_soell_cast_3', de: 0, ate: 1.3, giro: -0.3, luz: 0xb04aff } },
  { id: 'treino', nome: 'TREINO', desc: 'Escolha um lutador e treine combos e magias à vontade contra um boneco.',
    heroi: { modelo: 'marcos', clipe: 'Archery_Shot_2', de: 0, ate: 1.0, giro: -1.25, luz: 0x2a8bff } },
  { id: 'multi', nome: 'ONLINE', desc: 'Lute contra outras pessoas pela internet: partida rápida (matchmaking) ou sala privada com código para jogar com os amigos.',
    heroi: { modelo: 'pietro', clipe: 'Charged_Spell_Cast_1', de: 0.3, ate: 2.45, giro: -0.5, luz: 0x2ae0e0 } },
  { id: 'livre', nome: 'BATALHA LIVRE', desc: 'Contra o CPU: 1v1, 2v2 ou 1v1 com Helper.',
    heroi: { modelo: 'david', clipe: 'Pulo_D_', de: 0.2, ate: 3.0, giro: -0.35, luz: 0xff2a4a } },
];
const OPCOES_LIVRE = [
  { id: '1v1', nome: '1 V 1', desc: 'A luta padrão: você contra o CPU, melhor de 3 rounds.' },
  { id: '2v2', nome: '2 V 2', desc: 'Escolha dois lutadores (pode repetir). Quando um cai, o parceiro entra na luta.' },
  { id: 'helper', nome: '1 V 1 C/ HELPER', desc: 'Escolha seu lutador e um Helper: ele cai do céu, solta a magia de nível 1 e vai embora. 2 cargas, 10 s cada.' },
];
const corCss = (hex) => '#' + hex.toString(16).padStart(6, '0');

const Modos = {
  foco: 3, pos: 3, arrasto: null, livreAberto: false, livreFoco: 0, montado: false,
  figuras: {}, atual: null, saindo: null,

  montar() {
    this.montado = true;
    const lista = $('modosLista');
    MODOS.forEach((m, i) => {
      const d = document.createElement('div');
      d.className = 'modo-item' + (m.breve ? ' breve' : ''); d.dataset.i = i;
      d.innerHTML = `<b>${m.nome}</b>${m.breve ? '<small>EM BREVE</small>' : ''}`;
      lista.appendChild(d);
    });
    // arrastar para cima e para baixo (dedo ou mouse), rodinha e toque
    lista.addEventListener('pointerdown', (e) => {
      Som.ligar();
      this.arrasto = { y0: e.clientY, p0: this.pos, moveu: false, id: e.pointerId, alvo: e.target.closest('.modo-item') };
      lista.setPointerCapture(e.pointerId);
    });
    lista.addEventListener('pointermove', (e) => {
      const a = this.arrasto; if (!a || a.id !== e.pointerId) return;
      const dy = e.clientY - a.y0;
      if (Math.abs(dy) > 8) a.moveu = true;
      if (!a.moveu) return;
      this.pos = THREE.MathUtils.clamp(a.p0 - dy / (innerHeight * 0.17), -0.4, MODOS.length - 0.6);
      const r = THREE.MathUtils.clamp(Math.round(this.pos), 0, MODOS.length - 1);
      if (r !== this.foco) this.focar(r);
    });
    const soltar = (e) => {
      const a = this.arrasto; if (!a || a.id !== e.pointerId) return;
      this.arrasto = null;
      if (a.moveu || !a.alvo || e.type === 'pointercancel') return;
      const i = +a.alvo.dataset.i;
      if (i === this.foco) this.confirmar(); else this.focar(i);
    };
    lista.addEventListener('pointerup', soltar); lista.addEventListener('pointercancel', soltar);
    $('modos').addEventListener('wheel', (e) => { if (!this.livreAberto && Math.abs(e.deltaY) > 4) this.focar(this.foco + Math.sign(e.deltaY)); }, { passive: true });
    OPCOES_LIVRE.forEach((o, i) => {
      const b = document.createElement('button'); b.className = 'livre-op'; b.innerHTML = `<b>${o.nome}</b>`;
      b.addEventListener('click', () => { Som.ligar(); if (this.livreFoco === i) this.confirmarLivre(); else this.focarLivre(i); });
      b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && this.livreFoco !== i) this.focarLivre(i); });
      $('livreOpcoes').appendChild(b);
    });
    $('livrePainel').addEventListener('click', (e) => { if (e.target.id === 'livrePainel') this.fecharLivre(); });
    $('modosVoltar').onclick = () => { Som.ligar(); this.voltar(); };
    this.montar3d();
  },

  montar3d() {
    const c = this.cena = new THREE.Scene();
    c.background = texturaCanvas(512, 256, (g, w, h) => {
      const f = g.createLinearGradient(0, 0, w, h);
      f.addColorStop(0, '#07040a'); f.addColorStop(0.55, '#1a0710'); f.addColorStop(1, '#2c0b0a');
      g.fillStyle = f; g.fillRect(0, 0, w, h);
      const r = g.createRadialGradient(w * 0.72, h * 0.55, 10, w * 0.72, h * 0.55, w * 0.42);
      r.addColorStop(0, 'rgba(255,120,40,.35)'); r.addColorStop(1, 'rgba(255,120,40,0)');
      g.fillStyle = r; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,200,120,.06)'; g.lineWidth = 7;
      for (let x = -h; x < w; x += 26) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h * 0.9, 0); g.stroke(); }
    });
    c.background.colorSpace = THREE.SRGBColorSpace;
    this.cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 60);
    this.cam.position.set(0, 1.25, 4.3); this.cam.lookAt(0, 1.25, 0);
    c.add(new THREE.HemisphereLight(0xfff2e0, 0x2a1408, 1.3));
    const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(-2.5, 3, 5); c.add(key);
    this.rim = new THREE.DirectionalLight(0xff2a4a, 5); this.rim.position.set(3, 2.5, -3); c.add(this.rim);
    const rim2 = new THREE.DirectionalLight(0xffd29a, 1.6); rim2.position.set(-3, 1.5, -2); c.add(rim2);
    // brilho redondo no chão, embaixo do lutador
    const tex = texturaCanvas(128, 128, (g, w) => {
      const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(0.35, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(0, 0, w, w);
    });
    this.chao = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: 0xff2a4a, blending: THREE.AdditiveBlending }));
    this.chao.rotation.x = -Math.PI / 2; this.chao.position.y = -0.11; c.add(this.chao);
  },

  figura(modelo) {
    if (this.figuras[modelo]) return this.figuras[modelo];
    const base = MODELOS[modelo]; if (!base) return null;
    const m = SkeletonUtils.clone(base.cena);
    m.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; } });
    const raiz = new THREE.Group(); raiz.add(m);
    return (this.figuras[modelo] = { raiz, mixer: new THREE.AnimationMixer(m), base, t: 0 });
  },

  abrir(livre) {
    if (!this.montado) this.montar();
    this.pos = this.foco; this.atual = null;
    for (const f of Object.values(this.figuras)) f.raiz.removeFromParent();
    this.focar(this.foco, true, true);
    if (livre && MODOS[this.foco].id === 'livre') this.abrirLivre(true); else this.fecharLivre(true);
  },

  focar(i, silencioso, forcar) {
    i = THREE.MathUtils.clamp(i, 0, MODOS.length - 1);
    if (i === this.foco && !forcar) return;
    this.foco = i;
    const m = MODOS[i];
    [...$('modosLista').children].forEach((d, k) => d.classList.toggle('foco', k === i));
    $('modosDesc').textContent = m.desc;
    $('modos').style.setProperty('--cor', corCss(m.heroi.luz));
    this.mostrarHeroi(m.heroi);
    if (!silencioso) Som.cursor();
  },

  mostrarHeroi(h) {
    const fig = this.figura(h.modelo); if (!fig) return;
    if (this.atual && this.atual !== fig) { if (this.saindo && this.saindo !== fig) this.saindo.raiz.removeFromParent(); this.saindo = this.atual; this.saindo.t = 0; }
    if (this.saindo === fig) this.saindo = null;
    const clipe = fig.base.animacoes.find((c) => c.name === h.clipe);
    fig.mixer.stopAllAction();
    if (clipe) {
      const a = fig.mixer.clipAction(clipe);
      a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.time = h.de; a.timeScale = 1; a.paused = false; a.play();
      fig.acao = a;
    }
    fig.h = h; fig.t = 0;
    this.cena.add(fig.raiz);
    this.rim.color.setHex(h.luz); this.chao.material.color.setHex(h.luz);
    this.atual = fig;
  },

  confirmar() {
    const m = MODOS[this.foco];
    if (m.breve) {
      Som.negado();
      const d = $('modosLista').children[this.foco]; d.classList.remove('nega'); void d.offsetWidth; d.classList.add('nega');
      return;
    }
    Som.confirma();
    if (m.id === 'treino') piscarBranco(() => jogo.irSelecao('treino'));
    else if (m.id === 'multi') piscarBranco(() => jogo.irSelecao('online'));
    else this.abrirLivre();
  },

  abrirLivre(silencioso) {
    this.livreAberto = true; $('livrePainel').classList.add('on');
    this.focarLivre(this.livreFoco, true);
    if (!silencioso) Som.cursor();
  },
  fecharLivre() { this.livreAberto = false; $('livrePainel').classList.remove('on'); },
  focarLivre(i, silencioso) {
    this.livreFoco = (i + OPCOES_LIVRE.length) % OPCOES_LIVRE.length;
    [...$('livreOpcoes').children].forEach((b, k) => b.classList.toggle('foco', k === this.livreFoco));
    $('livreDesc').textContent = OPCOES_LIVRE[this.livreFoco].desc;
    if (!silencioso) Som.cursor();
  },
  confirmarLivre() { Som.confirma(); const id = OPCOES_LIVRE[this.livreFoco].id; piscarBranco(() => jogo.irSelecao(id)); },
  voltar() { if (this.livreAberto) { this.fecharLivre(); Som.cursor(); } else { Som.cursor(); jogo.irMenu(); } },

  quadro(dt) {
    // a lista desliza até o modo em foco (ou segue o dedo)
    if (!this.arrasto) this.pos += (this.foco - this.pos) * Math.min(1, dt * 12);
    [...$('modosLista').children].forEach((d, i) => {
      const k = i - this.pos, a = Math.abs(k);
      d.style.transform = `translate(${-Math.min(a, 2.5) * 2.2}vw, calc(-50% + ${k * 17}vh)) scale(${1 - Math.min(a, 2) * 0.17})`;
      d.style.opacity = Math.max(0, 1 - a * 0.36 - Math.max(0, a - 1.2) * 0.5);
    });
    // lutador da direita: entra deslizando, faz o movimento e para
    const cam = this.cam;
    cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
    const meiaAlt = Math.tan(THREE.MathUtils.degToRad(15)) * 4.3, retrato = cam.aspect < 1;
    const xFinal = retrato ? 0.35 : meiaAlt * cam.aspect * 0.4;
    const f = this.atual;
    if (f) {
      f.t += dt;
      const e = suave(Math.min(1, f.t / 0.4));
      f.raiz.position.set(xFinal + (1 - e) * 3.2, -0.12, 0);
      f.raiz.rotation.y = f.h.giro + (1 - e) * 0.6;
      if (f.acao && f.acao.time >= f.h.ate) f.acao.paused = true;
      f.mixer.update(dt);
      this.chao.position.x = f.raiz.position.x;
      this.chao.material.opacity = e * (0.75 + Math.sin(f.t * 3) * 0.1);
    }
    const s = this.saindo;
    if (s) {
      s.t += dt;
      s.raiz.position.x += dt * 14;
      if (s.t > 0.35) { s.raiz.removeFromParent(); this.saindo = null; }
    }
    renderer.render(this.cena, cam);
  },
};

// ---------------------------------------------------------------- Galeria (toque no selo do menu)
// Escolha um lutador: ele cai numa plataforma à esquerda; escolha qualquer animação, a velocidade e se ele fica girando.
const NOMES_ANIM = {
  Agarr_o_D_: 'Agarrão D', Agarrao_D__Erro: 'Agarrão D (erro)', Barriga_D_: 'Barrigada D', Caminhada_D_: 'Caminhada D',
  Caminhada_D__Tr_s: 'Caminhada D (trás)', Pulo_D_: 'Pulo D', Idle_10: 'Posição de luta',
  Block2: 'Defesa', Cautious_Crouch_Walk_Backward_inplace: 'Agachado para trás', Cautious_Crouch_Walk_Forward_inplace: 'Agachado para frente',
  Face_Punch_Reaction: 'Reação ao tapa', Hit_Reaction_1: 'Reação a golpe', Knock_Down: 'Derrubado', Left_Jab_from_Guard: 'Jab de esquerda',
  Right_Jab_from_Guard: 'Direto de direita', Right_Uppercut_from_Guard: 'Soco para cima', Left_Hook_from_Guard: 'Gancho de esquerda',
  Lunge_Spin_Kick: 'Chute giratório', Spartan_Kick: 'Chute espartano', Sweeping_Kick: 'Chute varrido', Rising_Flying_Kick: 'Chute voador',
  RunFast: 'Corrida rápida', Running: 'Correndo', Walking: 'Andando', Walk_Backward_inplace: 'Andando para trás',
  Scheming_Hand_Rub: 'Esfregando as mãos', Jojo_pointing: 'Apontando', Proud_Strut: 'Andar se achando', Skip_Forward: 'Pulinhos para frente',
  Texting_Walk: 'Andando no celular', FunnyDancing_01: 'Dança engraçada 1', FunnyDancing_02: 'Dança engraçada 2', Hip_Hop_Dance_1: 'Hip hop 1',
  Hip_Hop_Dance_2: 'Hip hop 2', Step_Hip_Hop_Dance: 'Hip hop de passinho', Superlove_Pop_Dance: 'Dança pop', Charged_Upward_Slash: 'Golpe carregado para cima',
  mage_soell_cast_3: 'Lançar magia', mage_soell_cast_6: 'Lançar magia 2', Charged_Spell_Cast: 'Magia carregada', Charged_Spell_Cast_1: 'Magia carregada 2',
  Archery_Shot_1: 'Arco: puxar', Archery_Shot_2: 'Arco: mirar', Archery_Shot_3: 'Arco: atirar', Resenha_teste: 'Resenha (teste)',
};
const nomeAnim = (n) => NOMES_ANIM[n] || n.replace(/_+/g, ' ').trim().replace(/\b\w/g, (c) => c.toUpperCase());
const LUZ_LUTADOR = { gustavo: 0xff4a1c, marcos: 0x2a8bff, pietro: 0x2ae0e0, david: 0xff2a4a };

const Galeria = {
  montado: false, figuras: {}, atual: null, anim: 'Idle_10', girar: false, vel: 1, angulo: 0.5, arrasto: null,

  montar() {
    this.montado = true;
    const c = this.cena = new THREE.Scene();
    c.background = texturaCanvas(512, 256, (g, w, h) => {
      const f = g.createLinearGradient(0, 0, 0, h);
      f.addColorStop(0, '#0b0712'); f.addColorStop(0.6, '#150b1c'); f.addColorStop(1, '#07050a');
      g.fillStyle = f; g.fillRect(0, 0, w, h);
      const r = g.createRadialGradient(w * 0.3, h * 0.5, 5, w * 0.3, h * 0.5, w * 0.36);
      r.addColorStop(0, 'rgba(255,255,255,.13)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.05)';
      for (let i = 0; i < 90; i++) g.fillRect((i * 97) % w, (i * 53) % (h * 0.7), 1.5, 1.5);
    });
    this.cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 60);
    c.add(new THREE.HemisphereLight(0xfff2e0, 0x1a1020, 1.25));
    const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-2, 3.5, 5); c.add(key);
    key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -2, right: 2, top: 3, bottom: -1, near: 0.5, far: 15 });
    this.rim = new THREE.DirectionalLight(0xff2a4a, 4.5); this.rim.position.set(2.5, 2.5, -3); c.add(this.rim);
    const rim2 = new THREE.DirectionalLight(0xbfd8ff, 1.4); rim2.position.set(-3, 1.5, -2.5); c.add(rim2);
    // plataforma: base metálica, tampa clara e anel que brilha na cor do lutador
    const plat = this.plat = new THREE.Group(); c.add(plat);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.12, 0.22, 64), new THREE.MeshStandardMaterial({ color: 0x24202c, metalness: 0.75, roughness: 0.35 }));
    base.position.y = -0.11; base.receiveShadow = true; plat.add(base);
    const tampa = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 0.94, 0.02, 64), new THREE.MeshStandardMaterial({ color: 0x3a3442, metalness: 0.4, roughness: 0.55 }));
    tampa.position.y = 0.0; tampa.receiveShadow = true; plat.add(tampa);
    this.anel = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.025, 12, 96), new THREE.MeshBasicMaterial({ color: 0xff2a4a }));
    this.anel.rotation.x = Math.PI / 2; this.anel.position.y = 0.012; plat.add(this.anel);
    this.anel2 = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.02, 12, 96), new THREE.MeshBasicMaterial({ color: 0xff2a4a }));
    this.anel2.rotation.x = Math.PI / 2; this.anel2.position.y = -0.2; plat.add(this.anel2);
    const tex = texturaCanvas(128, 128, (g, w) => {
      const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      r.addColorStop(0, 'rgba(255,255,255,.8)'); r.addColorStop(0.5, 'rgba(255,255,255,.25)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(0, 0, w, w);
    });
    this.brilho = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: 0xff2a4a, blending: THREE.AdditiveBlending, opacity: 0.6 }));
    this.brilho.rotation.x = -Math.PI / 2; this.brilho.position.y = -0.21; plat.add(this.brilho);
    // feixe de luz quando o lutador cai na plataforma
    this.feixe = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 6, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0xff2a4a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.feixe.position.y = 3; plat.add(this.feixe);

    // lista de lutadores
    const lista = $('galLutadores');
    ELENCO.forEach((f, i) => {
      if (f.fora || !MODELOS[visualDe(f)]) return;
      const b = document.createElement('button'); b.className = 'gal-lutador'; b.dataset.i = i;
      const img = document.createElement('img'); img.src = artes.rosto[i] || ''; img.alt = '';
      const s = document.createElement('span'); s.textContent = f.curto;
      b.append(img, s);
      b.onclick = () => { Som.ligar(); this.escolher(i); };
      lista.appendChild(b);
    });
    $('galGirar').onclick = () => { Som.ligar(); this.girar = !this.girar; this.atualizarBotoes(); Som.cursor(); };
    document.querySelectorAll('#galVel button').forEach((b) => b.onclick = () => { Som.ligar(); this.vel = +b.dataset.vel; if (this.atual?.acao) this.atual.acao.timeScale = this.vel; this.atualizarBotoes(); Som.cursor(); });
    $('galVoltar').onclick = () => { Som.ligar(); Som.cursor(); jogo.irMenu(); };
    // arrastar na área do lutador gira ele na mão
    const area = $('galArea');
    area.addEventListener('pointerdown', (e) => { this.arrasto = { x: e.clientX, a: this.angulo, id: e.pointerId }; area.setPointerCapture(e.pointerId); });
    area.addEventListener('pointermove', (e) => { const a = this.arrasto; if (a && a.id === e.pointerId) this.angulo = a.a + (e.clientX - a.x) * 0.012; });
    const fim = (e) => { if (this.arrasto?.id === e.pointerId) this.arrasto = null; };
    area.addEventListener('pointerup', fim); area.addEventListener('pointercancel', fim);
  },

  abrir() {
    if (!this.montado) this.montar();
    this.atualizarBotoes();
    if (!this.atual) { $('galNome').textContent = 'ESCOLHA UM LUTADOR'; $('galAnims').innerHTML = '<p class="gal-vazio">Toque em um lutador para ele subir na plataforma.</p>'; }
  },

  figura(modelo) {
    if (this.figuras[modelo]) return this.figuras[modelo];
    const base = MODELOS[modelo]; if (!base) return null;
    const m = SkeletonUtils.clone(base.cena);
    m.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; } });
    const raiz = new THREE.Group(); raiz.add(m);
    const quadril = m.getObjectByName('mixamorigHips');
    // animações que andam para longe (quadril se mexe muito na horizontal) ficam presas no lugar
    const presas = new Set();
    const altura = quadril ? quadril.position.y : 1;
    for (const c of base.animacoes) {
      const tr = c.tracks.find((t) => t.name.endsWith('Hips.position')); if (!tr) continue;
      let mx = Infinity, Mx = -Infinity, mz = Infinity, Mz = -Infinity;
      for (let i = 0; i < tr.values.length; i += 3) { mx = Math.min(mx, tr.values[i]); Mx = Math.max(Mx, tr.values[i]); mz = Math.min(mz, tr.values[i + 2]); Mz = Math.max(Mz, tr.values[i + 2]); }
      if (Mx - mx > altura * 0.45 || Mz - mz > altura * 0.45) presas.add(c.name);
    }
    return (this.figuras[modelo] = { raiz, modelo: m, mixer: new THREE.AnimationMixer(m), base, quadril, q0: quadril?.position.clone(), presas, t: 0 });
  },

  escolher(i) {
    const ficha = ELENCO[i], modelo = ficha.modelo || 'gustavo';
    const fig = this.figura(visualDe(ficha)); if (!fig) return;
    if (this.atual && this.atual !== fig) this.atual.raiz.removeFromParent();
    this.atual = fig; fig.indice = i; fig.t = 0;
    this.cena.add(fig.raiz);
    const cor = LUZ_LUTADOR[modelo] ?? 0xffd23f;
    for (const o of [this.anel, this.anel2, this.brilho, this.feixe]) o.material.color.setHex(cor);
    this.rim.color.setHex(cor);
    $('galeria').style.setProperty('--cor', corCss(cor));
    [...$('galLutadores').children].forEach((b) => b.classList.toggle('foco', +b.dataset.i === i));
    $('galNome').textContent = ficha.nome;
    // lista de animações desse lutador (a posição de luta primeiro)
    const nomes = fig.base.animacoes.map((c) => c.name).sort((a, b) => (a === 'Idle_10' ? -1 : b === 'Idle_10' ? 1 : nomeAnim(a).localeCompare(nomeAnim(b), 'pt')));
    const box = $('galAnims'); box.innerHTML = '';
    for (const n of nomes) {
      const b = document.createElement('button'); b.className = 'gal-anim'; b.dataset.nome = n; b.textContent = nomeAnim(n);
      b.onclick = () => { Som.ligar(); Som.cursor(); this.tocar(n); };
      box.appendChild(b);
    }
    $('galConta').textContent = nomes.length + ' animações';
    this.tocar(fig.base.animacoes.some((c) => c.name === this.anim) ? this.anim : 'Idle_10', true);
    Som.queda();
  },

  tocar(nome, semFade) {
    const fig = this.atual; if (!fig) return;
    const clipe = fig.base.animacoes.find((c) => c.name === nome); if (!clipe) return;
    this.anim = nome;
    const a = fig.mixer.clipAction(clipe);
    if (fig.acao !== a) {
      a.reset(); a.setLoop(THREE.LoopRepeat, Infinity); a.timeScale = this.vel; a.setEffectiveWeight(1); a.play();
      if (fig.acao && !semFade) fig.acao.crossFadeTo(a, 0.25, false); else if (fig.acao) fig.acao.stop();
      fig.acao = a;
    }
    fig.presa = fig.presas.has(nome);
    [...$('galAnims').children].forEach((b) => b.classList.toggle('foco', b.dataset.nome === nome));
    $('galAnimNome').textContent = nomeAnim(nome);
  },

  atualizarBotoes() {
    $('galGirar').classList.toggle('on', this.girar);
    $('galGirar').textContent = this.girar ? '⟳ GIRANDO' : '⟳ GIRAR';
    document.querySelectorAll('#galVel button').forEach((b) => b.classList.toggle('on', +b.dataset.vel === this.vel));
  },

  quadro(dt) {
    const cam = this.cam, asp = innerWidth / innerHeight;
    cam.aspect = asp; cam.updateProjectionMatrix();
    const dist = 5.6, meiaAlt = Math.tan(THREE.MathUtils.degToRad(15)) * dist;
    // o lutador fica no lado esquerdo da tela (em pé no celular deitado; em cima no retrato)
    const dx = asp >= 1 ? meiaAlt * asp * 0.47 : 0, dy = asp >= 1 ? 0 : -meiaAlt * 0.45;
    cam.position.set(dx, 1.15 + dy, dist); cam.lookAt(dx, 0.78 + dy, 0);
    const t = performance.now() / 1000;
    this.anel.material.opacity = 1; this.brilho.material.opacity = 0.5 + Math.sin(t * 2.2) * 0.12;
    const f = this.atual;
    if (f) {
      f.t += dt;
      if (this.girar && !this.arrasto) this.angulo += dt * 0.9;
      // cai do alto na plataforma
      const k = Math.min(1, f.t / 0.38);
      f.raiz.position.y = (1 - k * k) * 3;
      f.raiz.rotation.y = this.angulo;
      this.feixe.material.opacity = f.t < 0.9 ? Math.max(0, 0.35 * (1 - Math.abs(f.t - 0.38) / 0.5)) : 0;
      f.mixer.update(dt);
      if (f.presa && f.quadril) { f.quadril.position.x = f.q0.x; f.quadril.position.z = f.q0.z; }
    } else this.feixe.material.opacity = 0;
    renderer.render(this.cena, cam);
  },
};

// Pisca a tela em branco (troca de tela no estilo dos jogos de luta de anime)
function piscarBranco(depois) {
  const f = $('flashBranco');
  f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  Som.vento(true);
  setTimeout(depois, 170);
}

// ---------------------------------------------------------------- Entradas
const teclas = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
const cima = new Set(['ArrowUp', 'KeyW']), baixo = new Set(['ArrowDown', 'KeyS']);
const acoes = { KeyJ: 'soco', Space: 'soco', KeyK: 'chute', KeyL: 'magia' };
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.target instanceof HTMLInputElement) { if (e.code === 'Enter' && e.target.id === 'onCodigo') Online.buscar('entrarSala'); return; }
  if (jogo.fase === 'online') { if (e.code === 'Escape') Online.voltar(); return; }
  Som.ligar();
  const ok = e.code === 'Enter' || e.code === 'KeyJ' || e.code === 'Space';
  if (jogo.fase === 'menu') {
    if ($('ajuda').classList.contains('ativa')) { if (ok || e.code === 'Escape') mostrar('menu'); return; }
    if (cima.has(e.code)) { focarMenu(menuFoco - 1); Som.cursor(); }
    if (baixo.has(e.code)) { focarMenu(menuFoco + 1); Som.cursor(); }
    if (ok) { e.preventDefault(); itensMenu[menuFoco].click(); }
    return;
  }
  if (jogo.fase === 'galeria') { if (e.code === 'Escape') jogo.irMenu(); return; }
  if (jogo.fase === 'modos') {
    const d = cima.has(e.code) ? -1 : baixo.has(e.code) ? 1 : 0;
    if (Modos.livreAberto) {
      if (d) Modos.focarLivre(Modos.livreFoco + d);
      if (ok) { e.preventDefault(); Modos.confirmarLivre(); }
    } else {
      if (d) Modos.focar(Modos.foco + d);
      if (ok) { e.preventDefault(); Modos.confirmar(); }
    }
    if (e.code === 'Escape') Modos.voltar();
    return;
  }
  if (jogo.fase === 'selecao' && !jogo.selConfirmado) {
    const passo = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, ArrowUp: -3, KeyW: -3, ArrowDown: 3, KeyS: 3 }[e.code];
    if (passo) {
      let i = jogo.cursorAtual(); const l = jogo.lista();
      for (let n = 0; n < l.length; n++) { i = (i + passo + l.length) % l.length; if (l[i] !== null) break; }
      jogo.moverCursor(i);
    }
    if (e.code === 'KeyL' || e.code === 'KeyE') jogo.alternarSkins();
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
  if (e.code === 'KeyI') jogo.chamarHelper(0);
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
  const bh = $('btnHelper');
  bh.addEventListener('pointerdown', (e) => { Som.ligar(); jogo.chamarHelper(0); bh.classList.add('on'); e.preventDefault(); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) bh.addEventListener(ev, () => bh.classList.remove('on'));
}
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
document.addEventListener('contextmenu', (e) => e.preventDefault());

$('vs').addEventListener('pointerdown', () => { if (jogo.fase === 'vs' && jogo.faseT > 0.6) jogo.iniciarPartida(); });
// Pular a intro tocando na tela
canvas.addEventListener('pointerdown', () => { if (jogo.modo !== 'online' && jogo.fase === 'intro' && jogo.faseT > 0.4 && jogo.introEtapa < 2) jogo.pularIntro(); });

function alternarPausa(forcar) {
  if (!['anuncio', 'luta', 'ko', 'fimRound', 'intro', 'cinema'].includes(jogo.fase)) return;
  if (jogo.modo === 'online') { $('pausa').classList.toggle('ativa', forcar ?? !$('pausa').classList.contains('ativa')); return; }
  jogo.pausado = forcar ?? !jogo.pausado;
  controleJogador.limpar();
  $('pausa').classList.toggle('ativa', jogo.pausado);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) alternarPausa(true); });

// Botões das telas
$('btnGaleria').onclick = () => { Som.ligar(); Som.confirma(); jogo.irGaleria(); };
$('btnJogar').onclick = () => { Som.ligar(); Som.confirma(); jogo.irModos(true); };
$('btnComoJogar').onclick = () => { Som.ligar(); mostrar('menu', 'ajuda'); };
$('btnFecharAjuda').onclick = () => mostrar('menu');
$('ajuda').addEventListener('click', (e) => { if (e.target.id === 'ajuda') mostrar('menu'); });
$('btnTelaCheia').onclick = () => {
  const el = document.documentElement;
  if (!document.fullscreenElement) (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.then?.(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch?.(() => {});
  else document.exitFullscreen?.();
};
$('selVoltar').onclick = () => jogo.voltarSelecao();
$('btnSkin').onclick = () => { Som.ligar(); jogo.alternarSkins(); };
$('mapaVoltar').onclick = () => jogo.irSelecao();
$('mapaOk').onclick = () => { Som.ligar(); jogo.confirmarMapa(); };
$('mapaAnt').onclick = () => { Som.ligar(); jogo.passoMapa(-1); };
$('mapaProx').onclick = () => { Som.ligar(); jogo.passoMapa(1); };
$('btnPausa').onclick = () => alternarPausa();
$('pContinuar').onclick = () => alternarPausa(false);
$('pReiniciar').onclick = () => { alternarPausa(false); jogo.iniciarPartida(); };
$('pPersonagem').onclick = () => { jogo.pausado = false; jogo.irSelecao(); };
$('pMenu').onclick = () => { jogo.pausado = false; jogo.irMenu(); };
$('fRevanche').onclick = () => { if (jogo.modo === 'online') Online.pedirRevanche(); else jogo.iniciarPartida(); };
$('fPersonagem').onclick = () => { if (jogo.modo === 'online') { Online.sair(); jogo.irSelecao('online'); } else jogo.irSelecao(); };
$('fMenu').onclick = () => jogo.irMenu();
$('girarOk').onclick = () => document.body.classList.add('retrato-ok');
$('tModo').onclick = () => {
  const ordem = ['parado', 'defende', 'bot'];
  jogo.modoBoneco = ordem[(ordem.indexOf(jogo.modoBoneco) + 1) % 3];
  jogo.p2.ctrl.limpar(); jogo.atualizarBoneco();
};
$('tReset').onclick = () => { jogo.p1.preparar(-1.7, 1); jogo.p2.preparar(1.7, -1); jogo.p1.ctrl = controleJogador; };

// ---------------------------------------------------------------- Online
// Os dois navegadores rodam a MESMA luta, quadro a quadro (60 por segundo). Cada um manda só os
// próprios comandos (setas e botões) e cada quadro só roda quando os comandos dos dois chegaram.
// Os comandos valem alguns quadros depois de apertados (o "atraso"), tempo de chegarem do outro
// lado. O sorteio (Math.random) usa a mesma semente nos dois, então tudo bate.
// O servidor (pasta servidor/) faz o matchmaking e apresenta um jogador ao outro; a luta em si
// vai direto de um aparelho para o outro (WebRTC), e só passa pelo servidor se o direto falhar.
// O atraso é medido o tempo todo e acompanha a internet dos dois; cada pacote repete os comandos
// que o outro ainda não confirmou (se um se perder, o próximo cobre); e quem está adiantado
// desacelera de leve em vez de travar esperando.
const PROTOCOLO_ONLINE = 2;
const PASSO_ONLINE = 1 / 60;
const randomOriginal = Math.random;
function rngSemente(s) { // mulberry32
  let a = s >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0; let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const Online = {
  ws: null, ok: false, minhaEscolha: 0, rtt: 80, lado: 0, atraso: 6, nomes: ['', ''],
  partida: false,   // existe uma partida com outra pessoa (inclui a tela de fim, para a revanche)
  rodando: false,   // a luta sincronizada está andando
  esperando: false, // na fila ou com sala aberta
  ctrl: [new Controle(), new Controle()],
  entradas: [new Map(), new Map()], tick: 0, acc: 0, espera: 0, hist: new Map(), chkHost: new Map(), desvios: 0,
  esperaPong: null, timerPing: 0, querRevanche: false,
  pc: null, dc: null, rtcFila: [], dcRecebeu: 0,
  srtt: 0, rttvar: 0, pings: new Map(), dLocal: 4, ajusteD: 0, gerado: -1, ultimoH: 0, pendentes: new Map(),
  contiguo: -1, ackDele: -1, tickDele: 0, tickDeleEm: 0, ultimoEnvio: 0, ultimoChk: -1, rotulo: 0,
  travadas: 0, simLat: 0, simJit: 0, simPerda: 0, // só para testes: atraso artificial nas mensagens da luta

  // ----- tela
  servidorPadrao() {
    const salvo = localStorage.getItem('resenhaServidor');
    if (salvo) return salvo;
    return /^https?:$/.test(location.protocol) && !/claude/.test(location.host) ? location.host : '';
  },
  abrir() {
    jogo.fase = 'online'; jogo.podeLutar = false;
    $('controles').classList.remove('on');
    const v = this.minhaEscolha;
    $('onBusto').src = artes.busto[v] || ''; $('onLutador').textContent = ELENCO[v].nome;
    $('onNome').value = localStorage.getItem('resenhaNome') || 'Jogador' + Math.floor(100 + randomOriginal() * 900);
    $('onServidor').value = this.servidorPadrao();
    $('online').classList.remove('esperando'); this.esperando = false;
    this.info(this.ok ? 'Conectado ao servidor.' : '', true);
    mostrar('online');
    if (!$('onServidor').value) $('online').querySelector('details').open = true;
  },
  info(txt, bom = false) { const el = $('onInfo'); el.textContent = txt; el.classList.toggle('ok', bom); },
  voltar() {
    if (this.esperando) { this.cancelar(); return; }
    Som.cursor(); jogo.irModos(false);
  },
  cancelar() {
    if (this.esperando) this.enviar({ t: 'cancelar' });
    this.esperando = false; $('online').classList.remove('esperando'); $('onSala').textContent = '';
    Som.cursor();
  },

  // ----- conexão
  urlServidor() {
    let s = $('onServidor').value.trim().replace(/\/+$/, '');
    if (!s) throw new Error('Coloque o endereço do servidor (em "Servidor", embaixo).');
    if (/^wss?:\/\//i.test(s)) return /\/ws$/.test(s) ? s : s + '/ws';
    if (/^https?:\/\//i.test(s)) return s.replace(/^http/i, 'ws') + '/ws';
    const mesmo = s === location.host;
    return (mesmo && location.protocol === 'http:' ? 'ws://' : 'wss://') + s + '/ws';
  },
  conectar() {
    if (this.ws && this.ok && this.ws.readyState === 1) return Promise.resolve();
    if (this.ws) { try { this.ws.close(); } catch { /* já fechou */ } this.ws = null; }
    const url = this.urlServidor();
    this.info('Conectando...', true);
    return new Promise((ok, falha) => {
      let feito = false;
      const fim = (erro) => { if (feito) return; feito = true; clearTimeout(tempo); erro ? falha(erro) : ok(); };
      const tempo = setTimeout(() => fim(new Error('O servidor não respondeu. Confira o endereço.')), 9000);
      let ws;
      try { ws = new WebSocket(url); } catch { fim(new Error('Endereço do servidor inválido.')); return; }
      this.ws = ws; this.ok = false;
      ws.onopen = () => this.enviar({ t: 'oi', protocolo: PROTOCOLO_ONLINE, nome: $('onNome').value });
      ws.onerror = () => fim(new Error('Não deu para conectar no servidor.'));
      ws.onclose = () => { fim(new Error('A conexão com o servidor fechou.')); if (this.ws === ws) this.aoFechar(); };
      ws.onmessage = (ev) => {
        let m; try { m = JSON.parse(ev.data); } catch { return; }
        if (m.t === 'bemvindo') { this.ok = true; fim(); }
        else if (m.t === 'erro' && !this.ok) fim(new Error(m.msg));
        else this.chegou(m);
      };
    });
  },
  chegou(m) {
    if (this.simPerda && /^(in|chk|pp|po)$/.test(m.t) && randomOriginal() < this.simPerda) return;
    if (this.simLat && /^(in|chk|pp|po)$/.test(m.t)) setTimeout(() => this.receber(m), this.simLat + randomOriginal() * this.simJit);
    else this.receber(m);
  },
  enviar(m) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); },
  ping() { this.enviar({ t: 'ping', c: performance.now() }); },
  async medir() {
    const r = [];
    for (let i = 0; i < 4; i++) {
      const v = await new Promise((ok) => { this.esperaPong = ok; this.ping(); setTimeout(() => ok(null), 1500); });
      this.esperaPong = null; if (v != null) r.push(v);
    }
    if (r.length) { r.sort((a, b) => a - b); this.rtt = Math.round(r[Math.min(1, r.length - 1)]); }
  },
  aoFechar() {
    this.ws = null; this.ok = false;
    if (this.partida) this.oponenteSaiu('A CONEXÃO CAIU');
    if (this.esperando) { this.esperando = false; $('online').classList.remove('esperando'); this.info('A conexão com o servidor caiu.'); }
  },

  // ----- matchmaking
  async buscar(tipo) {
    if (this.esperando) return;
    Som.ligar(); Som.confirma();
    const nome = $('onNome').value.trim().slice(0, 16) || 'Jogador';
    localStorage.setItem('resenhaNome', nome);
    if ($('onServidor').value.trim()) localStorage.setItem('resenhaServidor', $('onServidor').value.trim());
    const codigo = $('onCodigo').value.trim().toUpperCase();
    if (tipo === 'entrarSala' && codigo.length !== 4) { this.info('O código da sala tem 4 letras.'); Som.negado(); return; }
    try { await this.conectar(); } catch (e) { this.info(e.message); Som.negado(); return; }
    this.esperando = true; $('online').classList.add('esperando'); $('onSala').textContent = '';
    $('onStatus').textContent = 'Medindo a conexão...'; this.info('');
    await this.medir();
    if (!this.esperando) return;
    $('onStatus').textContent = tipo === 'fila' ? 'Procurando oponente...' : tipo === 'criarSala' ? 'Criando a sala...' : 'Entrando na sala...';
    this.enviar({ t: tipo, escolha: this.minhaEscolha, rtt: this.rtt, mapas: MAPAS.length, nome, codigo });
  },

  receber(m) {
    switch (m.t) {
      case 'in': if (this.partida) this.receberIn(m); break;
      case 'chk': if (this.partida) this.receberChk(m.k, m.s); break;
      case 'pp': if (this.partida) this.enviarPar({ t: 'po', c: m.c }); break;
      case 'po': if (this.pings.has(m.c)) { this.pings.delete(m.c); this.medirPar(performance.now() - m.c); } break;
      case 'rtc': if (this.partida) this.sinalRtc(m.d); break;
      case 'pong': {
        const r = performance.now() - m.c;
        if (this.esperaPong) this.esperaPong(r);
        break;
      }
      case 'esperando': if (this.esperando) $('onStatus').textContent = `Procurando oponente... (${m.online} online agora)`; break;
      case 'sala': $('onStatus').textContent = 'Sala criada! Mande o código para seu amigo:'; $('onSala').textContent = m.codigo; break;
      case 'erro': this.esperando = false; $('online').classList.remove('esperando'); this.info(m.msg); Som.negado(); break;
      case 'partida': this.aoPartida(m); break;
      case 'saiu': this.oponenteSaiu('O OPONENTE SAIU'); break;
      case 'querRevanche': if (this.partida && jogo.fase === 'fim') { $('fRevanche').textContent = this.querRevanche ? 'AGUARDANDO...' : 'ACEITAR REVANCHE!'; Som.cursor(); } break;
    }
  },

  // ----- partida
  aoPartida(m) {
    const valido = (i) => (Number.isInteger(i) && ELENCO[i] && !ELENCO[i].fora ? i : 0);
    this.lado = m.lado; this.atraso = m.atraso; this.seed = m.seed; this.nomes = m.nomes.map((n) => String(n).slice(0, 16));
    this.partida = true; this.rodando = false; this.esperando = false; this.querRevanche = false;
    this.entradas = [new Map(), new Map()]; this.hist.clear(); this.chkHost.clear(); this.desvios = 0;
    this.pendentes = new Map(); this.gerado = -1; this.ultimoH = 0; this.contiguo = -1; this.ackDele = -1;
    this.tickDele = 0; this.tickDeleEm = 0; this.ultimoChk = -1; this.pings.clear();
    this.dLocal = this.atraso; this.srtt = 0; this.rttvar = 0; this.ajusteD = 0;
    this.iniciarRtc();
    $('online').classList.remove('esperando'); $('onSala').textContent = '';
    jogo.modo = 'online'; jogo.treino = false;
    jogo.escolhas = { p1: valido(m.escolhas[0]), p2: valido(m.escolhas[1]) };
    jogo.escolhaP1 = jogo.escolhas.p1; jogo.escolhaP2 = jogo.escolhas.p2;
    jogo.mapa = m.mapa > 0 && m.mapa < MAPAS.length ? m.mapa : 1;
    document.body.classList.add('modo-online');
    $('pMenu').textContent = 'SAIR DA PARTIDA';
    $('netPing').textContent = '';
    clearInterval(this.timerPing);
    this.timerPing = setInterval(() => {
      const c = Math.round(performance.now() * 10) / 10; this.pings.set(c, 1);
      if (this.pings.size > 20) this.pings.delete(this.pings.keys().next().value);
      this.enviarPar({ t: 'pp', c });
    }, 250);
    Som.anuncio(true);
    piscarBranco(() => {
      jogo.irVS();
      $('vsNomeP1').textContent += ` · ${this.nomes[0]}`; $('vsNomeP2').textContent += ` · ${this.nomes[1]}`;
    });
  },
  // chamado no começo e no fim de jogo.iniciarPartida (o sorteio da abertura já usa a semente)
  antesDeIniciar() { this.rng = rngSemente(this.seed); Math.random = this.rng; },
  depoisDeIniciar() {
    Math.random = randomOriginal;
    jogo.bot = null;
    const eu = jogo.eu();
    for (const f of jogo.todos) f.bot = f !== eu; // o "barra ainda não encheu" só toca para você
    this.ctrl[0].limpar(); this.ctrl[1].limpar();
    jogo.p1.ctrl = this.ctrl[0]; jogo.p2.ctrl = this.ctrl[1];
    this.tick = 0; this.acc = 0; this.espera = 0; this.rodando = true; this.ultimoEnvio = 0;
    controleJogador.limpar();
  },

  // lê o que você apertou desde o último quadro: [segurados, toques, baixos, ...direções tocadas]
  capturar() {
    const c = controleJogador;
    const h = (c.esq ? 1 : 0) | (c.dir ? 2 : 0) | (c.cima ? 4 : 0) | (c.baixo ? 8 : 0);
    const b = (c.soco ? 1 : 0) | (c.chute ? 2 : 0) | (c.magia ? 4 : 0) | (c.pulo ? 8 : 0);
    const e = [h, b, c.baixos, ...c.toques];
    c.soco = c.chute = c.magia = c.pulo = false; c.toques.length = 0; c.baixos = 0;
    return e;
  },
  aplicar(c, e) {
    const [h, b, baixos] = e;
    c.esq = !!(h & 1); c.dir = !!(h & 2); c.cima = !!(h & 4); c.baixo = !!(h & 8); c.firme = false;
    if (b & 1) c.soco = true; if (b & 2) c.chute = true; if (b & 4) c.magia = true; if (b & 8) c.pulo = true;
    c.baixos += baixos;
    for (let i = 3; i < e.length; i++) c.toques.push(e[i]);
  },

  // laço principal durante a luta: roda os quadros cujos comandos já chegaram
  avancar(dt) {
    const agora = performance.now(), quadroMs = PASSO_ONLINE * 1000;
    this.ajustarAtraso(agora);
    // sincronia de relógio: se estou à frente do outro, ando um pouco mais devagar (sem travar)
    let ritmo = 1;
    if (this.tickDeleEm) {
      const dele = this.tickDele + (agora - this.tickDeleEm + this.srtt / 2) / quadroMs;
      const vantagem = this.tick - dele;
      if (vantagem > 1.5) ritmo = vantagem > 6 ? 0.8 : 0.93;
    }
    this.acc = Math.min(this.acc + dt * ritmo, 0.1);
    let rodou = 0;
    const meu = this.entradas[this.lado], dele = this.entradas[1 - this.lado];
    while (this.rodando && this.acc >= PASSO_ONLINE && rodou < 4) {
      const alvo = this.tick + this.dLocal;
      if (this.gerado < alvo) {
        // o atraso subiu: os quadros novos repetem o que está segurado
        while (this.gerado < alvo - 1) { const e = [this.ultimoH, 0, 0]; this.gerado++; meu.set(this.gerado, e); this.pendentes.set(this.gerado, e); }
        const e = this.capturar(); this.ultimoH = e[0];
        this.gerado++; meu.set(this.gerado, e); this.pendentes.set(this.gerado, e);
      }
      if (!dele.has(this.tick)) break;
      this.executar();
      rodou++; this.acc -= PASSO_ONLINE;
    }
    // manda os comandos que o outro ainda não confirmou (a cada quadro, ou pelo menos a cada 50 ms)
    if (this.partida && (rodou || agora - this.ultimoEnvio > 50)) {
      const d = []; for (const [k, e] of this.pendentes) { d.push([k, ...e]); if (d.length >= 60) break; }
      this.enviarPar({ t: 'in', d, a: this.contiguo, k: this.tick });
      this.ultimoEnvio = agora;
    }
    // esperando os comandos do outro: avisa e, se demorar demais, encerra
    if (this.rodando && !rodou && this.acc >= PASSO_ONLINE) { this.espera += dt; if (this.tick > 120) this.travadas++; } else this.espera = 0;
    $('netAviso').classList.toggle('on', this.espera > 0.5);
    $('netAviso').textContent = this.espera > 4 ? 'CONEXÃO INSTÁVEL...' : 'AGUARDANDO OPONENTE...';
    if (this.espera > 15) this.oponenteSaiu('O OPONENTE CAIU');
    if (agora - this.rotulo > 1000) {
      this.rotulo = agora;
      $('netPing').textContent = (this.srtt ? `${Math.round(this.srtt)} ms · ` : '') + `atraso ${this.dLocal} · ${this.direto() ? 'direto' : 'via servidor'}` + (this.desvios ? ` · ${this.desvios} ajustes` : '');
    }
    if (!this.rodando) jogo.atualizar(dt); // fim da luta: o resto (dança, câmera) não precisa ser igual
  },
  // atraso = metade da ida e volta + folga para as oscilações da internet + 1 quadro (as mensagens
  // saem uma vez por quadro). Sobe na hora, desce devagar.
  ajustarAtraso(agora) {
    if (!this.srtt) return;
    const alvo = Math.max(2, Math.min(15, Math.ceil((this.srtt / 2 + this.rttvar * 2 + 4) / (PASSO_ONLINE * 1000)) + 1));
    if (alvo > this.dLocal) { this.dLocal = alvo; this.ajusteD = agora; }
    else if (alvo < this.dLocal && agora - this.ajusteD > 1500) { this.dLocal--; this.ajusteD = agora; }
  },
  medirPar(r) {
    if (!this.srtt) { this.srtt = r; this.rttvar = r / 2; return; }
    this.rttvar = this.rttvar * 0.75 + Math.abs(r - this.srtt) * 0.25;
    this.srtt = this.srtt * 0.875 + r * 0.125;
  },
  receberIn(m) {
    const dele = this.entradas[1 - this.lado];
    for (const e of m.d) if (e[0] > this.contiguo && !dele.has(e[0])) dele.set(e[0], e.slice(1));
    while (dele.has(this.contiguo + 1)) this.contiguo++;
    if (m.a > this.ackDele) { this.ackDele = m.a; for (const k of this.pendentes.keys()) { if (k > m.a) break; this.pendentes.delete(k); } }
    if (m.k > this.tickDele) { this.tickDele = m.k; this.tickDeleEm = performance.now(); }
  },

  // ----- canal direto (WebRTC). O servidor só repassa a "apresentação" (ofertas e endereços).
  direto() { return !!this.dc && this.dc.readyState === 'open' && performance.now() - this.dcRecebeu < 600; },
  enviarPar(m) {
    const txt = JSON.stringify(m);
    const dcOk = this.dc && this.dc.readyState === 'open';
    if (dcOk) { try { this.dc.send(txt); } catch { /* fechando */ } }
    if (!this.direto() && this.ws && this.ws.readyState === 1) this.ws.send(txt);
  },
  iniciarRtc() {
    this.fecharRtc();
    if (!window.RTCPeerConnection) return;
    let pc;
    try { pc = new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] }); } catch { return; }
    this.pc = pc; this.rtcFila = [];
    pc.onicecandidate = (e) => { if (e.candidate && this.pc === pc) this.enviar({ t: 'rtc', d: { c: e.candidate.toJSON() } }); };
    const preparar = (dc) => {
      this.dc = dc;
      dc.onopen = () => { this.dcRecebeu = performance.now(); };
      dc.onmessage = (ev) => { this.dcRecebeu = performance.now(); let m; try { m = JSON.parse(ev.data); } catch { return; } this.chegou(m); };
      dc.onclose = () => { if (this.dc === dc) this.dc = null; };
    };
    if (this.lado === 0) {
      preparar(pc.createDataChannel('luta', { ordered: false, maxRetransmits: 0 }));
      pc.createOffer().then((o) => pc.setLocalDescription(o))
        .then(() => { if (this.pc === pc) this.enviar({ t: 'rtc', d: { sdp: pc.localDescription } }); })
        .catch((e) => console.warn('[online] rtc', e));
    } else pc.ondatachannel = (e) => preparar(e.channel);
  },
  async sinalRtc(d) {
    const pc = this.pc; if (!pc || !d) return;
    try {
      if (d.sdp) {
        if (d.sdp.type === 'offer' && this.lado !== 1) return;
        await pc.setRemoteDescription(d.sdp);
        if (d.sdp.type === 'offer') { await pc.setLocalDescription(await pc.createAnswer()); this.enviar({ t: 'rtc', d: { sdp: pc.localDescription } }); }
        for (const c of this.rtcFila.splice(0)) await pc.addIceCandidate(c).catch(() => {});
      } else if (d.c) {
        if (pc.remoteDescription) await pc.addIceCandidate(d.c).catch(() => {}); else this.rtcFila.push(d.c);
      }
    } catch (e) { console.warn('[online] rtc', e); }
  },
  fecharRtc() {
    try { this.dc?.close(); } catch { /* já fechou */ }
    try { this.pc?.close(); } catch { /* já fechou */ }
    this.dc = this.pc = null;
  },
  executar() {
    const t = this.tick;
    this.aplicar(this.ctrl[0], this.entradas[0].get(t));
    this.aplicar(this.ctrl[1], this.entradas[1].get(t));
    this.entradas[0].delete(t); this.entradas[1].delete(t);
    jogo.p1.ctrl = this.ctrl[0]; jogo.p2.ctrl = this.ctrl[1];
    Math.random = this.rng;
    try { jogo.atualizar(PASSO_ONLINE); } finally { Math.random = randomOriginal; }
    this.tick++;
    if (t % 30 === 0) this.conferir(t);
    if (jogo.fase === 'fim') { this.rodando = false; $('netAviso').classList.remove('on'); }
  },

  // ----- conferência: a cada meio segundo os dois comparam um resumo da luta; se algo
  // desviou (conta com vírgula que deu diferente em outro aparelho), quem está à direita
  // ajusta para ficar igual a quem está à esquerda.
  resumo() {
    const j = jogo, a = j.p1, b = j.p2, r = (v) => Math.round(v * 1000) / 1000;
    return [a.x, a.y, a.vida, a.energia, b.x, b.y, b.vida, b.energia, j.tempo, j.round, j.vitorias[0], j.vitorias[1]].map(r);
  },
  conferir(t) {
    const s = this.resumo();
    this.hist.set(t, s);
    if (this.hist.size > 40) this.hist.delete(this.hist.keys().next().value);
    if (this.lado === 0) { this.enviarPar({ t: 'chk', k: t, s }); return; }
    if (this.chkHost.has(t)) { this.corrigir(this.chkHost.get(t), s); this.chkHost.delete(t); }
  },
  receberChk(k, s) {
    if (this.lado !== 1 || !Array.isArray(s) || k <= this.ultimoChk) return;
    this.ultimoChk = k;
    const meu = this.hist.get(k);
    if (meu) this.corrigir(s, meu); else if (k >= this.tick) this.chkHost.set(k, s);
  },
  corrigir(dele, meu) {
    const j = jogo, d = dele.map((v, i) => v - meu[i]);
    if (d.every((v) => Math.abs(v) < 0.002)) return;
    this.desvios++;
    console.warn('[online] ajuste de sincronia', d);
    const ajusta = (f, i) => {
      f.x += d[i]; f.y = Math.max(0, f.y + d[i + 1]);
      f.vida = Math.max(f.ko ? 0 : 0.5, Math.min(VIDA_MAX, f.vida + d[i + 2]));
      f.energia = Math.max(0, Math.min(ENERGIA_MAX, f.energia + d[i + 3]));
      f.sincronizar(0);
    };
    ajusta(j.p1, 0); ajusta(j.p2, 4);
    j.tempo = Math.max(0, j.tempo + d[8]);
    if (d[9] || d[10] || d[11]) { j.round = dele[9]; j.vitorias = [dele[10], dele[11]]; j.atualizarHud(true); }
  },

  // ----- fim, revanche, saída
  prepararFim() {
    $('fRevanche').textContent = 'REVANCHE'; $('fPersonagem').textContent = 'NOVO OPONENTE';
  },
  pedirRevanche() {
    if (!this.partida) { Som.negado(); return; }
    this.querRevanche = true; this.enviar({ t: 'revanche' });
    $('fRevanche').textContent = 'AGUARDANDO...'; Som.confirma();
  },
  oponenteSaiu(motivo) {
    if (!this.partida) return;
    this.partida = false; this.rodando = false; clearInterval(this.timerPing); this.fecharRtc();
    $('netAviso').classList.remove('on');
    const lutando = ['intro', 'anuncio', 'luta', 'ko', 'fimRound', 'cinema'].includes(jogo.fase);
    if (jogo.fase === 'vs') { jogo.irSelecao('online'); setTimeout(() => { this.abrir(); this.info(motivo === 'A CONEXÃO CAIU' ? 'A conexão caiu antes da luta.' : 'O oponente saiu antes da luta.'); }, 50); return; }
    if (lutando) {
      jogo.abortarCinema();
      jogo.fase = 'fim'; jogo.faseT = 0; jogo.podeLutar = false; jogo.fimMostrado = false; jogo.lento = 1; jogo.congelar = 0;
      const eu = jogo.eu();
      jogo.campeao = motivo === 'A CONEXÃO CAIU' ? null : eu;
      $('fimTitulo').textContent = jogo.campeao ? 'VOCÊ VENCEU!' : 'CONEXÃO PERDIDA';
      $('controles').classList.remove('on');
      if (jogo.campeao) { eu.dancar(); anunciar('VITÓRIA POR W.O.', motivo, true); } else anunciar('SEM CONEXÃO', motivo, true);
    }
    this.prepararFim();
    $('fRevanche').textContent = motivo === 'A CONEXÃO CAIU' ? 'SEM CONEXÃO' : 'OPONENTE SAIU';
  },
  sair() {
    if (this.partida) this.enviar({ t: 'sair' });
    if (this.esperando) this.enviar({ t: 'cancelar' });
    this.partida = this.rodando = this.esperando = false;
    clearInterval(this.timerPing); this.fecharRtc();
    document.body.classList.remove('modo-online');
    $('netAviso').classList.remove('on');
    $('pMenu').textContent = 'MENU PRINCIPAL';
  },
};

$('onRapida').onclick = () => Online.buscar('fila');
$('onCriar').onclick = () => Online.buscar('criarSala');
$('onEntrar').onclick = () => Online.buscar('entrarSala');
$('onCancelar').onclick = () => Online.cancelar();
$('onVoltar').onclick = () => Online.voltar();
$('onTrocar').onclick = () => { Som.cursor(); jogo.irSelecao('online'); };
$('onCodigo').addEventListener('input', (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); });

// ---------------------------------------------------------------- Laço principal
const relogio = new THREE.Clock();
const TELAS_OPACAS = new Set(['menu', 'modos', 'galeria', 'selecao', 'mapas', 'vs']);
function quadro() {
  requestAnimationFrame(quadro);
  const dt = Math.min(relogio.getDelta(), 1 / 20);
  if (Online.rodando) Online.avancar(dt);
  else if (jogo.fase !== 'carregando') jogo.atualizar(dt);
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
  if (jogo.fase === 'modos' && Modos.montado) Modos.quadro(dt);
  else if (jogo.fase === 'galeria' && Galeria.montado) Galeria.quadro(dt);
  else if (!TELAS_OPACAS.has(jogo.fase)) renderer.render(jogo.cinema?.naRingue ? ringue.cena : cena, camera);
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
  david: { arquivo: 'assets/david.glb', proprias: (n) => n.includes('_D_') || n === 'mage_soell_cast_6' },
  // skins: só o modelo; as animações são as do lutador de origem
  davidBowser: { arquivo: 'assets/david_bowser.glb', usa: 'david' },
  gustavoMaid: { arquivo: 'assets/gustavo_maid.glb', usa: 'gustavo' },
  gustavoPikachu: { arquivo: 'assets/gustavo_pikachu.glb', usa: 'gustavo' },
  marcosPapaLeguas: { arquivo: 'assets/marcos_papaleguas.glb', usa: 'marcos' },
  pietroZePorrinha: { arquivo: 'assets/pietro_zeporrinha.glb', usa: 'pietro' },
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
    if (m && e.usa) {
      if (MODELOS[e.usa]) { // tira das animações os ossos que a skin não tem (ex.: sem dedo mínimo)
        const ossos = new Set(); m.scene.traverse((o) => ossos.add(o.name));
        const animacoes = MODELOS[e.usa].animacoes.map((c) => {
          const t = c.tracks.filter((tr) => ossos.has(tr.name.split('.')[0]));
          return t.length === c.tracks.length ? c : new THREE.AnimationClip(c.name, c.duration, t);
        });
        MODELOS[nome] = { cena: m.scene, animacoes };
      }
    }
    else if (m) {
      const proprias = m.animations.filter((c) => e.proprias(c.name));
      prepararClipes(proprias);
      // as próprias vêm depois e substituem as do Gustavo com o mesmo nome
      MODELOS[nome] = { cena: m.scene, animacoes: [...g.animations.filter((c) => !proprias.some((p) => p.name === c.name)), ...proprias] };
    }
    if (!MODELOS[nome]) { // não carregou: tira da grade e do sorteio
      ELENCO.forEach((f, i) => { if (visualDe(f) === nome) { f.fora = true; if (GRADE.includes(i)) GRADE[GRADE.indexOf(i)] = null; } });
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
    window.__jogo = jogo; window.__online = Online; window.__modos = Modos; window.__galeria = Galeria; // ajuda a testar pelo console
  }, 30);
}).catch((e) => {
  $('textoCarga').textContent = 'Não foi possível carregar o lutador. Abra por um servidor (veja o LEIA-ME).';
  console.error(e);
});
