// lab.js — Laboratório de movimentação: personagens .glb (Meshy/Mixamo), controles de celular e capa com física.
import * as THREE from '../lib/three.module.min.js';
import { GLTFLoader } from '../lib/GLTFLoader.js';
import { World } from './world.js';
import { Cape } from './cape.js';

const CHARS = {
  atleta: { url: 'assets/models/lab/atleta.glb', label: 'Atleta' },
  semrosto: { url: 'assets/models/lab/sem-rosto.glb', label: 'Sem rosto' },
};
const CAPE_URL = 'assets/models/lab/capa.glb';

// movimento (m, m/s)
const WALK = 1.7, RUN = 4.6, SPRINT = 7.2;
const GRAV = 22, JUMP = 8.2, STEP = 0.42, RADIUS = 0.3, HEIGHT = 1.8;
const COYOTE = 0.12, JUMP_BUF = 0.14;

const $ = (s) => document.querySelector(s);
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbcd6e8);
scene.fog = new THREE.Fog(0xbcd6e8, 35, 90);
// ambiente simples (degradê) para materiais metálicos/rugosos não ficarem pretos
{
  const pm = new THREE.PMREMGenerator(renderer), env = new THREE.Scene();
  const g = new THREE.SphereGeometry(10, 32, 16), c = [];
  const top = new THREE.Color(0xdfefff), mid = new THREE.Color(0xa8c0d0), bot = new THREE.Color(0x4a5560);
  for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 10; const col = y > 0 ? mid.clone().lerp(top, y) : mid.clone().lerp(bot, -y); c.push(col.r, col.g, col.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  env.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  scene.environment = pm.fromScene(env, 0.04).texture; scene.environmentIntensity = 0.6;
}
scene.add(new THREE.HemisphereLight(0xeaf4ff, 0x6b6250, 1.1));
const sun = new THREE.DirectionalLight(0xfff1dc, 2.4);
sun.position.set(8, 14, 6); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);

const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 200);
const world = new World(scene);

// ------------------------------------------------------------------ estado do jogador
const P = {
  pos: new THREE.Vector3(0, 0, 4), vel: new THREE.Vector3(), yaw: Math.PI, grounded: true, groundS: null,
  lastGround: 0, jumpReq: -1, airT: 0, speed: 0, landT: 0, punchT: -1,
};
const SPAWN = new THREE.Vector3(0, 0, 4);
const opts = { cape: true, debug: false, slow: false, stiff: 1, wind: 0.35 };
let chars = {}, cur = null, capeSrc = null;

// ------------------------------------------------------------------ carregamento
const loader = new GLTFLoader();
// Primeiro o arquivo .glb; onde ele não é servido (ex.: a página publicada no Claude), usa a cópia em texto
// base64 ao lado (assets/models/lab/<nome>.glb.js, gerada por tools/glb-para-js.cjs).
async function load(url, onp) {
  try {
    const r = await fetch(url);
    if (r.ok) {
      const total = +r.headers.get('content-length') || 0, parts = []; let got = 0;
      const rd = r.body.getReader();
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (total) onp(got / total); }
      const buf = await new Blob(parts).arrayBuffer();
      if (buf.byteLength > 1000 && new DataView(buf).getUint32(0, true) === 0x46546c67) return await loader.parseAsync(buf, '');
    }
  } catch { /* sem .glb aqui: segue para a cópia em texto */ }
  const m = await import(new URL('../../' + url + '.js', import.meta.url).href);
  onp(1);
  const bin = atob(m.default), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return loader.parseAsync(u.buffer, '');
}
async function boot() {
  const prog = { a: 0, b: 0, c: 0 }, upd = () => { $('#load-bar i').style.width = Math.round((prog.a + prog.b + prog.c) / 3 * 100) + '%'; };
  const [ga, gb, gc] = await Promise.all([
    load(CHARS.atleta.url, (p) => { prog.a = p; upd(); }),
    load(CHARS.semrosto.url, (p) => { prog.b = p; upd(); }),
    load(CAPE_URL, (p) => { prog.c = p; upd(); }),
  ]);
  capeSrc = gc.scene;
  // as animações dos dois usam o mesmo esqueleto: cada personagem recebe todas (o soco vale para os dois)
  const all = new Map(); for (const g of [ga, gb]) for (const c of g.animations) if (!all.has(c.name)) all.set(c.name, c);
  chars.atleta = makeChar(ga, [...all.values()]);
  chars.semrosto = makeChar(gb, [...all.values()]);
  let saved = null; try { saved = localStorage.getItem('lab-char'); } catch { /* sem armazenamento */ }
  setChar(saved === 'semrosto' ? 'semrosto' : 'atleta');
  $('#loading').classList.add('hide');
  last = performance.now(); requestAnimationFrame(frame);
}

function makeChar(gltf, clips) {
  const root = new THREE.Group(), model = gltf.scene;
  root.add(model);
  let skinned = null;
  model.traverse((o) => {
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; }
    if (o.isSkinnedMesh && !skinned) skinned = o;
  });
  // a malha não tem textura de cor: um tom de pele claro e um pouco de brilho
  if (skinned.material) { skinned.material.color?.setHex(0xe8dccf); skinned.material.roughness = 0.6; }
  const bone = (n) => skinned.skeleton.bones.find((b) => b.name.replace(/^mixamorig:?/, '') === n);
  const mixer = new THREE.AnimationMixer(model);
  const clip = (n) => clips.find((c) => c.name === n);
  const act = {};
  for (const n of ['Walking', 'Running', 'RunFast']) { act[n] = mixer.clipAction(clip(n)); }
  const airClip = clip('Running').clone(); airClip.name = 'air';
  act.air = mixer.clipAction(airClip);
  const pc = clip('Punch_Combo_5');
  if (pc) { act.punch = mixer.clipAction(pc); act.punch.setLoop(THREE.LoopOnce, 1); act.punch.clampWhenFinished = true; }
  for (const k in act) { const a = act[k]; a.enabled = true; a.setEffectiveWeight(0); a.play(); if (k !== 'punch') a.setEffectiveTimeScale(0); }
  const C = { root, model, skinned, mixer, act, bone, cape: null, nat: {} };
  // distância por ciclo de cada animação (pés sem escorregar): mede o pé de apoio andando para trás
  for (const n of ['Walking', 'Running', 'RunFast']) C.nat[n] = calibrate(C, n);
  for (const k in act) act[k].setEffectiveWeight(0);
  mixer.setTime(0);
  // ossos que recebem ajuste procedural (respirar parado, braços mais baixos)
  C.tweak = ['LeftArm', 'RightArm', 'Spine2', 'Spine1', 'Hips'].map(bone).filter(Boolean);
  C.clean = C.tweak.map((b) => b.quaternion.clone());
  C.hipsBase = bone('Hips').position.clone();
  return C;
}

function calibrate(C, n) {
  const a = C.act[n], T = a.getClip().duration;
  for (const k in C.act) C.act[k].setEffectiveWeight(0);
  a.setEffectiveWeight(1);
  const L = C.bone('LeftFoot'), R = C.bone('RightFoot'), S = 48, fe = [L, R].map(() => []);
  const v = new THREE.Vector3();
  for (let i = 0; i <= S; i++) {
    a.time = (i / S) * T; C.mixer.update(0); C.root.updateMatrixWorld(true);
    [L, R].forEach((b, j) => { v.setFromMatrixPosition(b.matrixWorld); fe[j].push(v.clone()); });
  }
  // em cada pé: média da velocidade para trás nos quadros em que ele está perto do chão
  let sum = 0, cnt = 0;
  for (const f of fe) {
    const minY = Math.min(...f.map((p) => p.y));
    for (let i = 0; i < S; i++) {
      if (f[i].y < minY + 0.035 && f[i + 1].y < minY + 0.035) { sum += -(f[i + 1].z - f[i].z) / (T / S); cnt++; }
    }
  }
  const speed = cnt ? sum / cnt : { Walking: 1.4, Running: 3.8, RunFast: 6 }[n];
  return { T, speed: THREE.MathUtils.clamp(speed, 0.6, 12), dist: THREE.MathUtils.clamp(speed, 0.6, 12) * T };
}

function setChar(k) {
  if (cur) { scene.remove(cur.root); if (cur.cape) { scene.remove(cur.cape.mesh); cur.cape.debugMeshes(false, scene); } }
  cur = chars[k]; cur.key = k; try { localStorage.setItem('lab-char', k); } catch { /* sem armazenamento */ }
  scene.add(cur.root);
  syncRoot();
  if (!cur.cape) cur.cape = new Cape(capeSrc, cur, { stiffness: opts.stiff, wind: opts.wind });
  cur.cape.opts.stiffness = opts.stiff; cur.cape.opts.wind = opts.wind;
  cur.root.updateMatrixWorld(true); cur.cape.reset();
  applyCapeVis();
  document.querySelectorAll('[data-char]').forEach((b) => b.classList.toggle('on', b.dataset.char === k));
}
function applyCapeVis() {
  if (!cur?.cape) return;
  if (opts.cape) { if (!cur.cape.mesh.parent) scene.add(cur.cape.mesh); cur.root.updateMatrixWorld(true); cur.cape.reset(); }
  else scene.remove(cur.cape.mesh);
  cur.cape.debugMeshes(opts.debug && opts.cape, scene);
}
function syncRoot() { cur.root.position.copy(P.pos); cur.root.rotation.y = P.yaw; }

// ------------------------------------------------------------------ entrada (toque + teclado)
const input = { x: 0, y: 0, sprint: false, keys: new Set() };
// yaw 0 = câmera em +Z olhando para -Z (atrás do personagem, que começa olhando para -Z)
const cam = { yaw: 0, pitch: 0.28, dist: 5, target: new THREE.Vector3(), cur: new THREE.Vector3() };
const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0, R: 58 };
const look = new Map(); let pinch0 = 0, dist0 = 5;
const zone = $('#touch');
zone.addEventListener('pointerdown', (e) => {
  zone.setPointerCapture(e.pointerId);
  if (e.clientX < innerWidth * 0.45 && joy.id === null && e.pointerType !== 'mouse') {
    joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.x = joy.y = 0;
    const b = $('#joy'); b.style.left = e.clientX + 'px'; b.style.top = e.clientY + 'px'; b.classList.add('on'); moveKnob();
    $('#joy-hint').classList.add('hidden');
  } else {
    look.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (look.size === 2) { const [a, b] = [...look.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); dist0 = cam.dist; }
  }
});
zone.addEventListener('pointermove', (e) => {
  if (e.pointerId === joy.id) {
    let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const L = Math.hypot(dx, dy);
    if (L > joy.R) { // a base acompanha o dedo quando ele passa da borda
      joy.ox += dx * (1 - joy.R / L); joy.oy += dy * (1 - joy.R / L); dx *= joy.R / L; dy *= joy.R / L;
      const b = $('#joy'); b.style.left = joy.ox + 'px'; b.style.top = joy.oy + 'px';
    }
    joy.x = dx / joy.R; joy.y = dy / joy.R; moveKnob(); return;
  }
  const p = look.get(e.pointerId); if (!p) return;
  if (look.size === 2) {
    p.x = e.clientX; p.y = e.clientY; const [a, b] = [...look.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0 > 0) cam.dist = THREE.MathUtils.clamp(dist0 * pinch0 / d, 2, 12); return;
  }
  const s = e.pointerType === 'mouse' ? 0.006 : 0.0085;
  cam.yaw -= (e.clientX - p.x) * s; cam.pitch = THREE.MathUtils.clamp(cam.pitch + (e.clientY - p.y) * s, -0.35, 1.25);
  p.x = e.clientX; p.y = e.clientY;
});
const up = (e) => {
  if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; $('#joy').classList.remove('on'); moveKnob(); }
  look.delete(e.pointerId); if (look.size < 2) pinch0 = 0;
};
zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up);
zone.addEventListener('wheel', (e) => { cam.dist = THREE.MathUtils.clamp(cam.dist * (1 + Math.sign(e.deltaY) * 0.1), 2, 12); }, { passive: true });
function moveKnob() { $('#joy i').style.transform = `translate(${joy.x * joy.R}px, ${joy.y * joy.R}px)`; }

function holdBtn(sel, on, off) {
  const b = $(sel);
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); b.setPointerCapture(e.pointerId); b.classList.add('down'); on(); });
  const rel = (e) => { b.classList.remove('down'); off?.(); };
  b.addEventListener('pointerup', rel); b.addEventListener('pointercancel', rel);
}
holdBtn('#b-jump', () => { P.jumpReq = now(); });
holdBtn('#b-sprint', () => { input.sprint = true; }, () => { input.sprint = false; });
holdBtn('#b-punch', () => punch());

addEventListener('keydown', (e) => {
  if (e.repeat) return; input.keys.add(e.code);
  if (e.code === 'Space') { P.jumpReq = now(); e.preventDefault(); }
  if (e.code === 'KeyF' || e.code === 'KeyJ') punch();
  if (e.code === 'KeyR') respawn();
});
addEventListener('keyup', (e) => input.keys.delete(e.code));
addEventListener('blur', () => { input.keys.clear(); input.sprint = false; });

// botões de cima
document.querySelectorAll('[data-char]').forEach((b) => b.addEventListener('click', () => setChar(b.dataset.char)));
const tog = (sel, key, after) => { const b = $(sel); b.classList.toggle('on', opts[key]); b.addEventListener('click', () => { opts[key] = !opts[key]; b.classList.toggle('on', opts[key]); after?.(); }); };
tog('#t-cape', 'cape', applyCapeVis);
tog('#t-debug', 'debug', applyCapeVis);
tog('#t-slow', 'slow');
$('#t-reset').addEventListener('click', respawn);
$('#t-cfg').addEventListener('click', () => $('#cfg').classList.toggle('hidden'));
const slider = (sel, key, fmt) => {
  const s = $(sel), out = s.parentElement.querySelector('b');
  const set = () => { opts[key] = +s.value; out.textContent = fmt(+s.value); if (cur?.cape) cur.cape.opts[key === 'stiff' ? 'stiffness' : 'wind'] = opts[key]; };
  s.addEventListener('input', set); set();
};
slider('#s-stiff', 'stiff', (v) => v.toFixed(1) + '×');
slider('#s-wind', 'wind', (v) => v.toFixed(2));

const now = () => performance.now() / 1000;
function respawn() { P.pos.copy(SPAWN); P.vel.set(0, 0, 0); P.yaw = Math.PI; cam.yaw = 0; syncRoot(); cur.root.updateMatrixWorld(true); cur.cape?.reset(); }
function punch() {
  const a = cur?.act.punch; if (!a || !P.grounded) return;
  if (P.punchT >= 0 && a.time < a.getClip().duration * 0.85) return;
  a.reset(); a.setEffectiveTimeScale(1.15); a.play(); P.punchT = 0;
}

// ------------------------------------------------------------------ física do personagem
const tmp = new THREE.Vector3();
function groundUnder(x, z, maxY) {
  // centro + 4 pontos perto da borda do pé (não cai por frestas, fica na quina)
  let best = world.ground(x, z, maxY); const r = RADIUS * 0.55;
  for (const [dx, dz] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const g = world.ground(x + dx, z + dz, maxY); if (g.y > best.y) best = g; }
  return best;
}
function pushOut(p, feet) {
  for (const s of world.solids) {
    if (s.min.y >= feet + HEIGHT) continue; // por cima da cabeça
    // ponto do retângulo mais perto do centro
    const cx = THREE.MathUtils.clamp(p.x, s.min.x, s.max.x), cz = THREE.MathUtils.clamp(p.z, s.min.z, s.max.z);
    const top = world.topAt(s, cx, cz); if (top === null || top <= feet + STEP) continue;
    let dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
    if (d >= RADIUS) continue;
    if (d < 1e-6) { // centro dentro da peça: sai pelo lado mais próximo
      const opts = [[p.x - s.min.x, -1, 0], [s.max.x - p.x, 1, 0], [p.z - s.min.z, 0, -1], [s.max.z - p.z, 0, 1]].sort((a, b) => a[0] - b[0])[0];
      p.x += opts[1] * (opts[0] + RADIUS); p.z += opts[2] * (opts[0] + RADIUS); continue;
    }
    p.x += dx / d * (RADIUS - d); p.z += dz / d * (RADIUS - d);
  }
}

function physics(dt, t) {
  // direção pedida, relativa à câmera
  let ix = joy.x, iy = joy.y;
  const K = input.keys;
  if (K.has('KeyW') || K.has('ArrowUp')) iy -= 1;
  if (K.has('KeyS') || K.has('ArrowDown')) iy += 1;
  if (K.has('KeyA') || K.has('ArrowLeft')) ix -= 1;
  if (K.has('KeyD') || K.has('ArrowRight')) ix += 1;
  let m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; m = 1; }
  const keyb = K.size > 0 && joy.id === null;
  const sprint = input.sprint || K.has('ShiftLeft') || K.has('ShiftRight');
  const walkKey = K.has('ControlLeft') || K.has('AltLeft');
  let want = 0;
  if (m > 0.08) {
    if (keyb) want = walkKey ? WALK : RUN;
    else want = m < 0.55 ? WALK * THREE.MathUtils.clamp((m - 0.08) / 0.4 + 0.15, 0.3, 1) : THREE.MathUtils.lerp(WALK, RUN, Math.min(1, (m - 0.55) / 0.35));
    if (sprint) want = SPRINT;
  }
  if (P.punchT >= 0) want *= 0.15;
  const fwx = -Math.sin(cam.yaw), fwz = -Math.cos(cam.yaw); // para onde a câmera olha (no chão)
  const rx = -fwz, rz = fwx;
  let dx = fwx * -iy + rx * ix, dz = fwz * -iy + rz * ix;
  const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
  const acc = P.grounded ? 28 : 9;
  const tvx = dx * want, tvz = dz * want;
  P.vel.x += THREE.MathUtils.clamp(tvx - P.vel.x, -acc * dt, acc * dt);
  P.vel.z += THREE.MathUtils.clamp(tvz - P.vel.z, -acc * dt, acc * dt);
  // vira para onde anda
  const hs = Math.hypot(P.vel.x, P.vel.z);
  if (want > 0 && hs > 0.2) {
    const ty = Math.atan2(dx, dz); let d = ty - P.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    P.yaw += d * Math.min(1, dt * (P.grounded ? 12 : 5));
  }
  // carregado pela plataforma móvel
  if (P.grounded && P.groundS?.delta) { P.pos.x += P.groundS.delta.x; P.pos.z += P.groundS.delta.z; }
  // pulo (com tolerância na borda e pedido guardado por um instante)
  const tn = now();
  if (P.jumpReq > 0 && tn - P.jumpReq < JUMP_BUF && (P.grounded || tn - P.lastGround < COYOTE) && P.punchT < 0) {
    P.vel.y = JUMP; P.grounded = false; P.jumpReq = -1; P.lastGround = -1;
  }
  // horizontal
  const prevFeet = P.pos.y;
  P.pos.x += P.vel.x * dt; P.pos.z += P.vel.z * dt;
  pushOut(P.pos, P.pos.y);
  // vertical
  P.vel.y -= GRAV * dt; if (P.vel.y < -30) P.vel.y = -30;
  P.pos.y += P.vel.y * dt;
  // teto
  if (P.vel.y > 0) for (const s of world.solids) {
    if (P.pos.x > s.min.x - 0.15 && P.pos.x < s.max.x + 0.15 && P.pos.z > s.min.z - 0.15 && P.pos.z < s.max.z + 0.15 && !s.ramp)
      if (prevFeet + HEIGHT <= s.min.y + 0.01 && P.pos.y + HEIGHT > s.min.y) { P.pos.y = s.min.y - HEIGHT; P.vel.y = 0; }
  }
  const maxY = Math.max(prevFeet, P.pos.y) + (P.grounded ? STEP : 0.06);
  const g = groundUnder(P.pos.x, P.pos.z, maxY);
  const wasG = P.grounded;
  const snap = wasG && P.vel.y <= 0 ? 0.3 : 0;
  if (P.vel.y <= 0 && P.pos.y <= g.y + snap && g.y > -900) {
    if (!wasG && P.airT > 0.25) P.landT = Math.min(1, -P.vel.y / 16);
    P.pos.y = g.y; P.vel.y = 0; P.grounded = true; P.groundS = g.s; P.lastGround = tn;
    if (g.s?.pad) { P.vel.y = g.s.pad; P.grounded = false; P.lastGround = -1; }
  } else { P.grounded = false; P.groundS = null; }
  P.airT = P.grounded ? 0 : P.airT + dt;
  P.speed = Math.hypot(P.vel.x, P.vel.z);
  if (P.pos.y < -25) respawn();
}

// ------------------------------------------------------------------ animação
const anim = { phase: 0, w: { Walking: 0, Running: 0, RunFast: 0 }, air: 0, punch: 0 };
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _ax = new THREE.Vector3();
function animate(dt) {
  const C = cur, s = P.grounded ? P.speed : anim.lastS ?? P.speed;
  if (P.grounded) anim.lastS = P.speed;
  // pesos alvo pela velocidade
  const tw = { Walking: 0, Running: 0, RunFast: 0 };
  if (s < 0.15) { /* parado */ }
  else if (s <= WALK) tw.Walking = Math.min(1, s / (WALK * 0.55));
  else if (s <= RUN) { const k = (s - WALK) / (RUN - WALK); tw.Walking = 1 - k; tw.Running = k; }
  else { const k = Math.min(1, (s - RUN) / (SPRINT - RUN)); tw.Running = 1 - k; tw.RunFast = k; }
  const lerpW = 1 - Math.exp(-dt * 10);
  for (const k in tw) anim.w[k] += (tw[k] - anim.w[k]) * lerpW;
  // ritmo dos passos: o pé de apoio anda para trás na mesma velocidade do chão
  let rate = 0, sw = 0;
  for (const k in anim.w) { const w = anim.w[k]; if (w <= 1e-3) continue; rate += w * Math.max(s, C.nat[k].speed * 0.55) / C.nat[k].dist; sw += w; }
  if (sw > 0) anim.phase = (anim.phase + dt * rate / sw) % 1;
  // no ar
  const airT = !P.grounded && P.airT > 0.06 ? 1 : 0;
  anim.air += (airT - anim.air) * (1 - Math.exp(-dt * (airT ? 14 : 18)));
  // soco
  const pa = C.act.punch;
  if (pa && P.punchT >= 0) {
    P.punchT += dt;
    const D = pa.getClip().duration / 1.15;
    anim.punch = Math.min(1, P.punchT / 0.15) * Math.min(1, Math.max(0, (D - P.punchT) / 0.25));
    if (P.punchT >= D) { P.punchT = -1; anim.punch = 0; }
  } else anim.punch = 0;
  const loco = (1 - anim.air) * (1 - anim.punch);
  for (const k in anim.w) { const a = C.act[k]; a.setEffectiveWeight(anim.w[k] * loco); a.time = anim.phase * a.getClip().duration; }
  // pose no ar: quadro da corrida com uma perna à frente; subindo / caindo muda um pouco
  const air = C.act.air; air.setEffectiveWeight(anim.air * (1 - anim.punch));
  air.time = air.getClip().duration * (P.vel.y > 0 ? 0.30 : 0.36);
  if (pa) pa.setEffectiveWeight(anim.punch);
  // restaura os ossos ajustados (o mixer só regrava quando a pose muda)
  C.tweak.forEach((b, i) => b.quaternion.copy(C.clean[i]));
  C.mixer.update(dt);
  C.tweak.forEach((b, i) => C.clean[i].copy(b.quaternion));
  // parado: braços mais junto ao corpo e respiração (a pose de descanso do arquivo é em "A")
  const idle = Math.max(0, 1 - (anim.w.Walking + anim.w.Running + anim.w.RunFast) * loco - anim.air - anim.punch);
  if (idle > 0.01) {
    const t = performance.now() / 1000;
    C.root.updateMatrixWorld(true);
    for (const [n, sgn] of [['LeftArm', -1], ['RightArm', 1]]) {
      const b = C.bone(n); const fw = tmp.set(0, 0, 1).applyQuaternion(C.root.quaternion);
      _ax.copy(fw).multiplyScalar(sgn);
      rotWorld(b, _ax, idle * (0.17 + 0.025 * Math.sin(t * 1.6)));
    }
    const sp = C.bone('Spine2'); if (sp) { const r = tmp.set(1, 0, 0).applyQuaternion(C.root.quaternion); rotWorld(sp, r, idle * 0.025 * Math.sin(t * 1.6)); }
  }
  // aterrissagem: dobra um pouco os joelhos (abaixa o quadril)
  P.landT = Math.max(0, P.landT - dt * 3.5);
  C.root.position.y = P.pos.y - Math.sin(Math.min(1, P.landT) * Math.PI * 0.5) * 0.12;
}
// gira um osso em torno de um eixo do mundo
function rotWorld(b, axis, ang) {
  b.parent.getWorldQuaternion(_q2);
  b.getWorldQuaternion(_q);
  const r = new THREE.Quaternion().setFromAxisAngle(axis, ang);
  _q.premultiply(r);
  b.quaternion.copy(_q2.invert().multiply(_q));
}

// ------------------------------------------------------------------ câmera
function updateCamera(dt) {
  cam.target.set(P.pos.x, P.pos.y + 1.35, P.pos.z);
  if (cam.cur.lengthSq() === 0) cam.cur.copy(cam.target);
  const k = 1 - Math.exp(-dt * 10);
  cam.cur.x += (cam.target.x - cam.cur.x) * k; cam.cur.z += (cam.target.z - cam.cur.z) * k;
  cam.cur.y += (cam.target.y - cam.cur.y) * (1 - Math.exp(-dt * 5));
  const cp = Math.cos(cam.pitch);
  camera.position.set(cam.cur.x + Math.sin(cam.yaw) * cp * cam.dist, cam.cur.y + Math.sin(cam.pitch) * cam.dist, cam.cur.z + Math.cos(cam.yaw) * cp * cam.dist);
  const gy = world.groundAt(camera.position.x, camera.position.z, camera.position.y + 0.5) + 0.25;
  if (camera.position.y < gy) camera.position.y = gy;
  camera.lookAt(cam.cur);
  sun.position.set(P.pos.x + 8, P.pos.y + 14, P.pos.z + 6); sun.target.position.set(P.pos.x, P.pos.y, P.pos.z);
}

// ------------------------------------------------------------------ laço
let last = 0, simT = 0, fpsN = 0, fpsT = 0;
const STEP_DT = 1 / 120;
let acc = 0;
function frame(tms) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (tms - last) / 1000); last = tms;
  fpsN++; fpsT += dt; if (fpsT > 0.5) { $('#fps').textContent = Math.round(fpsN / fpsT) + ' fps · ' + P.speed.toFixed(1) + ' m/s'; fpsN = 0; fpsT = 0; }
  if (opts.slow) dt *= 0.25;
  acc += dt;
  while (acc >= STEP_DT) { acc -= STEP_DT; simT += STEP_DT; world.update(STEP_DT, simT); physics(STEP_DT, simT); }
  cur.root.rotation.y = P.yaw; cur.root.position.x = P.pos.x; cur.root.position.z = P.pos.z;
  animate(dt);
  cur.root.updateMatrixWorld(true);
  if (opts.cape && cur.cape) { cur.cape.update(dt, world.groundAt); cur.cape.syncDebug(); }
  updateCamera(dt);
  window.LAB?.camOverride?.(camera);
  renderer.render(scene, camera);
}

function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.fov = w < h ? 68 : 55; camera.updateProjectionMatrix();
  if (!resize.done) { cam.dist = w < h ? 4.2 : 5; resize.done = true; }
}
addEventListener('resize', resize); resize();

// para testes automáticos
window.LAB = { rebuildCape(o) { scene.remove(cur.cape.mesh); cur.cape.debugMeshes(false, scene); cur.cape = new Cape(capeSrc, cur, Object.assign({ stiffness: opts.stiff, wind: opts.wind }, o)); applyCapeVis(); }, THREE, P, anim, cam, camera, world, input, joy, opts, get cur() { return cur; }, setChar, respawn, punch, jump: () => { P.jumpReq = now(); } };
boot().catch((e) => { console.error(e); $('#loading p').textContent = 'Falha ao carregar: ' + e.message; });
