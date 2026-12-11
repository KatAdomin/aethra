// hero.js — Modelo de teste (4.7): personagem feito fora do jogo (arquivo .glb com esqueleto e animações).
// Enquanto HERO_TEST estiver ligado, todo personagem (o seu e o dos outros jogadores) usa este modelo no lugar do
// boneco gerado por código. O boneco antigo continua existindo, invisível, para não quebrar equipamentos e golpes;
// a arma passa para a mão do modelo novo. Desligue em Configurações → "Modelo de teste" para voltar ao boneco antigo.
import * as THREE from './lib/three.module.min.js';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { clone as cloneSkinned } from './lib/SkeletonUtils.js';
import { bakeClip, restInfo } from './heroAnims.js';
import { HOLD_DEFS, maskBones } from './content/heroHolds.js';
import { HERO_CLIPS_DEF } from './content/heroClips.js';

export const HERO_URL = 'assets/models/heroina.glb';
export const HERO_HEIGHT = 1.8; // altura no jogo (m); o boneco antigo tem ~1,8 m
// nome do clipe no arquivo → nome mostrado no painel de teste
export const HERO_CLIPS = [
  ['Idle_6', 'Parada'],
  ['Walking', 'Andando'],
  ['walking_2_inplace', 'Andando 2'],
  ['Running', 'Correndo'],
  ['Jump_Over_Obstacle_2_inplace', 'Pulo'],
  ['Standard_Forward_Charge_inplace', 'Investida'],
];
// 4.8: animações feitas à mão para este esqueleto (js/content/heroClips.js): [nome, rótulo, grupo]
export const HERO_MADE = Object.entries(HERO_CLIPS_DEF).filter(([k]) => !k.startsWith('t_')).map(([k, d]) => [k, d.label || k, d.family || '']);
export const heroDef = (name) => HERO_CLIPS_DEF[name] || null;

let base = null, loading = null, failed = null;

// Primeiro tenta o arquivo .glb; se o lugar onde o jogo está não servir .glb (ex.: a página do Claude),
// usa a cópia embutida em js/content/heroina_glb.js (o mesmo arquivo, em texto base64).
async function fetchGlb() {
  try {
    const r = await fetch(HERO_URL);
    if (r.ok) { const b = await r.arrayBuffer(); if (b.byteLength > 1000 && new DataView(b).getUint32(0, true) === 0x46546c67) return b; }
  } catch { /* sem .glb aqui: segue para a cópia embutida */ }
  const m = await import('./content/heroina_glb.js');
  const s = atob(m.default), u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return u.buffer;
}
const listeners = new Set();
let restRef = null; const holdCache = {};

// Carrega uma vez só (o arquivo tem ~2 MB). Quem pedir antes de terminar recebe o aviso quando ficar pronto.
export function loadHero() {
  if (base) return Promise.resolve(base);
  if (loading) return loading;
  loading = new Promise((res, rej) => {
    const done = (gltf) => {
      const scene = gltf.scene;
      // As animações deste arquivo trazem a posição do quadril numa escala diferente (o corpo afundaria no chão).
      // Ficamos só com as rotações dos ossos; a altura do quadril é a da pose do próprio modelo.
      const clips = gltf.animations.map((c) => { const k = c.clone(); k.tracks = k.tracks.filter((t) => !/Hips\.position$/.test(t.name) && !/\.scale$/.test(t.name)); return k; });
      scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(scene), h = Math.max(0.1, box.max.y - box.min.y);
      scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) o.material.side = THREE.FrontSide; } });
      const scale = HERO_HEIGHT / h;
      // 4.8: as animações feitas à mão viram clipes comuns, calculados uma vez sobre a pose de descanso
      try {
        const rest = restInfo(scene);
        for (const [k] of HERO_MADE) {
          const d = HERO_CLIPS_DEF[k];
          clips.push(bakeClip(k, d, rest, 1 / scale));
          // 4.8.1: versão só da cintura para cima, para golpear/defender andando
          if (d.walk !== false && d.family !== 'montaria' && d.family !== 'esquiva') clips.push(bakeClip(k + '_up', d, rest, 1 / scale, true));
        }
        // pernas da caminhada e da corrida (sem braços e tronco), para tocar junto com o golpe
        for (const n of ['Walking', 'Running']) {
          const c = clips.find((x) => x.name === n); if (!c) continue;
          const l = c.clone(); l.name = n + '_legs'; l.tracks = l.tracks.filter((t) => /(Hips|UpLeg|Leg|Foot|ToeBase|Toe_End)\.quaternion$/.test(t.name)); clips.push(l);
        }
        // 4.10: respiração/caminhada/corrida sem os braços que seguram a arma (a pose de segurar entra no lugar)
        for (const n of ['Idle_6', 'Walking', 'Running']) {
          const c = clips.find((x) => x.name === n); if (!c) continue;
          for (const m of ['R', 'L', 'RL']) {
            const re = new RegExp('(' + maskBones(m).join('|') + ')\\.'); const k = c.clone(); k.name = n + '_m' + m;
            k.tracks = k.tracks.filter((t) => !re.test(t.name)); clips.push(k);
          }
        }
        restRef = rest;
      } catch (e) { console.error('Animações feitas à mão não foram montadas', e); }
      base = { scene, clips, scale, minY: box.min.y };
      for (const f of listeners) f(base); listeners.clear();
      res(base);
    };
    const fail = (e) => { failed = e || new Error('modelo'); console.error('Modelo de teste não carregou', e); rej(failed); };
    fetchGlb().then((buf) => new GLTFLoader().parse(buf, '', done, fail)).catch(fail);
  });
  return loading;
}
export const heroFailed = () => failed;
export function onHeroReady(f) { if (base) f(base); else { listeners.add(f); loadHero().catch(() => {}); } }

// Uma cópia independente (cada jogador tem o seu esqueleto e o seu "mixer" de animações)
export function makeHero() {
  if (!base) return null;
  const obj = cloneSkinned(base.scene);
  const holder = new THREE.Group(); holder.name = 'hero';
  obj.scale.setScalar(base.scale); obj.position.y = -base.minY * base.scale;
  holder.add(obj);
  const bones = {};
  obj.traverse((o) => { if (o.isBone) bones[o.name.replace(/^mixamorig:?/, '')] = o; });
  const mixer = new THREE.AnimationMixer(obj), actions = {};
  for (const c of base.clips) actions[c.name] = mixer.clipAction(c);
  // pulo e investida tocam uma vez e param no fim
  for (const n of ['Jump_Over_Obstacle_2_inplace', 'Standard_Forward_Charge_inplace']) if (actions[n]) { actions[n].setLoop(THREE.LoopOnce, 1); actions[n].clampWhenFinished = true; }
  // suportes da arma presos às mãos (ajustados para a lâmina apontar para a frente)
  const handR = new THREE.Group(), handL = new THREE.Group();
  if (bones.RightHand) bones.RightHand.add(handR);
  if (bones.LeftHand) bones.LeftHand.add(handL);
  // os ossos estão na escala do arquivo: o suporte desfaz essa escala para a arma ter o tamanho normal do jogo
  const inv = 1 / base.scale; handR.scale.setScalar(inv); handL.scale.setScalar(inv);
  handR.position.set(0, 0.08 * inv, 0.02 * inv); handL.position.set(0, 0.08 * inv, 0.02 * inv);
  // orientação: com o braço solto (pose de descanso) a ponta da arma aponta para a FRENTE e o fio fica na vertical,
  // como numa pegada de verdade (antes apontava para trás)
  obj.updateMatrixWorld(true);
  const want = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)));
  for (const [h, b] of [[handR, bones.RightHand], [handL, bones.LeftHand]]) {
    if (!b) continue;
    h.quaternion.copy(b.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(want));
    h.userData.base = h.quaternion.clone();
  }
  const made = {}; for (const [k] of HERO_MADE) if (actions[k]) made[k] = base.clips.find((c) => c.name === k);
  for (const k of ['Walking_legs', 'Running_legs']) if (actions[k]) actions[k].setLoop(THREE.LoopRepeat, Infinity);
  const hero = { holder, obj, bones, mixer, actions, cur: null, handR, handL, forced: null, made, ikW: 0 };
  play(hero, 'Idle_6', 0);
  return hero;
}

// Troca de animação com transição suave
export function play(hero, name, fade = 0.2, restart = false) {
  const a = hero.actions[name]; if (!a) return null;
  if (hero.cur === name && !restart) return a;
  const old = hero.cur ? hero.actions[hero.cur] : null;
  a.reset(); a.enabled = true; a.setEffectiveWeight(1); a.play();
  if (old && old !== a) { if (fade > 0) old.crossFadeTo(a, fade, false); else old.stop(); }
  hero.cur = name;
  return a;
}

// 4.10: pose de segurar a arma (só os braços da máscara). Montada na primeira vez que alguém equipa essa arma.
export function heroHold(hero, name) {
  if (!hero || !name) return null;
  if (hero.actions[name]) return hero.actions[name];
  const d = HOLD_DEFS[name]; if (!d || !restRef || !base) return null;
  let c = holdCache[name];
  if (!c) {
    try {
      c = bakeClip(name, d, restRef, 1 / base.scale, true);
      const re = new RegExp('(' + maskBones(d.mask).join('|') + ')\\.'); c.tracks = c.tracks.filter((t) => re.test(t.name));
      holdCache[name] = c;
    } catch (e) { console.error('Pose de segurar não montada', name, e); return null; }
  }
  const a = hero.mixer.clipAction(c); a.setLoop(THREE.LoopRepeat, Infinity); hero.actions[name] = a;
  return a;
}
export const holdDef = (name) => HOLD_DEFS[name] || null;

export function disposeHero(hero) {
  if (!hero) return;
  hero.mixer.stopAllAction();
  hero.holder.parent?.remove(hero.holder);
  // a geometria e as texturas são compartilhadas entre as cópias: não são descartadas aqui
}
