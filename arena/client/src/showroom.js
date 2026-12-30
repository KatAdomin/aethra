// Vitrine 3D: mostra o personagem escolhido no lobby e na escolha de personagem.
// A câmera recebe só um enquadramento (`rig`) e as margens ocupadas pela interface (`pad`), e se ajusta sozinha.
import * as THREE from '../lib/three.module.min.js';
import { PEN, makeCharacter } from './character.js';
import { Effects } from './fx.js';
import { themeOf, extra } from './effects/skins.js';
import { holdProp } from './props.js';
import { CHARACTERS } from '../../shared/characters/index.js';
import { modelOf } from '../../shared/cosmetics.js';
import { sfx } from './audio.js';
import { makeTrail, arrive, finish, gesture } from './cosmetics/index.js';
import { LobbyEnvironment } from './lobby/environment.js';
import { SHADOWS } from './graphics/levels.js';

const FOV = 30, TAN = 2 * Math.tan(FOV / 2 * Math.PI / 180);
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const RIGS = {
  home: { fill: 0.8, look: 0.98, yaw: -0.3 },
  heroes: { fill: 0.84, look: 0.98, yaw: -0.35 },
  wide: { fill: 0.66, look: 1.05, yaw: -0.2 },
  close: { fill: 0.86, look: 1.0, yaw: -0.15 },
  team: { fill: 0.6, look: 1.05, yaw: -0.2 },
  bust: { fill: 1.9, look: 1.42, yaw: -0.25 },
};

// lugares da equipe em volta do personagem principal: x, z e para onde olham
const SPOTS = [[-1.12, -0.95, 0.2], [1.12, -0.95, -0.5], [-2.05, -1.9, 0.3]];
// onde fica o alvo na demonstração de eliminação, e quantos metros de largura cada demonstração precisa
const FOE = [0.72, 0, 0.6], SIDE = -0.5, AIM = Math.atan2(FOE[0] - SIDE, FOE[2]), WIDE = { trail: 3.6, finish: 3.2, arrival: 2.6 };
// escolha da batalha: metros de altura à mostra quando sobra largura, menor largura por pessoa e onde fica o topo da tela
const TALL = 1.4, SLOT = 0.62, TOP = 2.16, DIM = '#151032';
const v = new THREE.Vector3();

export class Showroom {
  /** look(personagem) -> { espaço: item }: o que o jogador escolheu usar. */
  constructor(screen, look = () => ({})) {
    this.lookOf = look; this.trial = null;
    this.screen = screen; this.r = screen.r; this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400); this.fx = new Effects(this.scene, this.camera);
    this.id = null; this.model = null; this.ch = null; this.t = 0; this.rig = RIGS.home; this.pad = { l: 0, r: 0, t: 0, b: 0 }; this.cam = null; this.turn = 0; this.spin = 0; this.mouse = { x: 0, y: 0 }; this.look = { x: 0, y: 0 }; this.poseT = 9; this.enter = 1; this.mates = []; this.company = true;
    const s = this.scene; s.add(new THREE.HemisphereLight(0xe6dcff, 0x9a6a66, 2.1));
    const key = this.key = new THREE.DirectionalLight(0xffe2c4, 2.7); key.position.set(3, 5, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.normalBias = 0.02; Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, far: 20 }); s.add(key);
    this.back = new THREE.DirectionalLight(0xffffff, 2.2); this.back.position.set(-4, 3, -5); s.add(this.back);
    this.env = new LobbyEnvironment(s);
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(1.34, 0.025, 6, 72).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ fog: false })); this.ring.position.y = 0.005; s.add(this.ring); screen.join(this);
  }
  /** Opções gráficas: sombra, partículas, luzes e contraluz, iguais às da partida. */
  graphics(g) { const k = this.key, S = SHADOWS[g.shadows]; k.castShadow = !!S; if (S) { k.shadow.map?.dispose(); k.shadow.map = null; k.shadow.mapSize.setScalar(Math.min(2048, S.size)); } this.fx.graphics(g); this.env.graphics(g); this.back.intensity = g.lights ? 2.2 : 0; }
  /** Arrastar na cena gira o personagem; o ponteiro solto move a câmera de leve. */
  bind(canvas, active) {
    let id = null, x = 0; canvas.addEventListener('pointerdown', e => { if (!active()) return; id = e.pointerId; x = e.clientX; });
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { this.mouse.x = e.clientX / innerWidth - 0.5; this.mouse.y = e.clientY / innerHeight - 0.5; } if (e.pointerId !== id) return; const d = (e.clientX - x) * 0.011; x = e.clientX; this.turn += d; this.spin = d * 30; });
    for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (e.pointerId === id) id = null; });
  }
  async show(id) {
    this.home = id; if (this.guest) id = this.guest.hero; const fresh = this.id !== id; this.id = id; return this.dress(fresh);
  }
  /** Mostra o personagem de outra pessoa, com a aparência dela; null volta para o seu. g: { hero, l } */
  visit(g) { if (!g && !this.guest) return; this.guest = g || null; this.show(this.home).then(() => this.dress()).catch(() => {}); }
  /** O que o personagem na vitrine está usando. */
  worn(id) { return this.guest ? this.guest.l : this.lookOf(id); }
  /** Skin que deve aparecer agora: a que está sendo demonstrada ou a escolhida pelo jogador. */
  get skin() { const T = this.trial; return T?.slot === 'skin' && T.hero === this.id ? T.item : this.worn(this.id).skin; }
  /** Troca o modelo se a skin mudou. Pode ser chamado à vontade. fresh: personagem novo na vitrine, com chegada. */
  async dress(fresh) {
    if (this.line) return; const id = this.id, skin = id && this.skin, model = id && modelOf(id, skin); if (fresh) this.fresh = true; if (this.model === model) return; this.model = model;
    let c; try { c = await makeCharacter(id, { skin, outline: PEN, width: 0.0085 }); } catch (e) { if (this.model === model) this.model = null; if (fresh) throw e; return; } if (this.model !== model) return c.dispose();
    const again = this.trial, first = this.fresh, turn = this.turn; this.fresh = false; this.endTrial(); this.ch?.dispose(); this.fx.clear(); this.ch = c; this.scene.add(c.root); this.prop = holdProp(c);
    const col = CHARACTERS[id].colors; this.ring.material.color.set(col.main); this.back.color.set(col.main); this.env.tint.value.set(col.main); c.u.fadeColor.value.set(col.main); this.enter = 0; this.turn = first ? 0 : turn; this.spin = 0; if (again) return this.preview(again.slot, again.item); this.pose(); if (!first) return this.fx.ring({ x: 0, y: 0, z: 0 }, col.main, 0.3, 1.6, 0.5); const a = this.worn(id).arrival; if (a) arrive(this.fx, a, { x: 0, y: 0, z: 0 }, id); else this.fx.ring({ x: 0, y: 0, z: 0 }, col.main, 0.3, 1.6, 0.5);
  }
  /** Mostra os outros integrantes da equipe em volta. list: [{ id, name, hero, at }] */
  setMates(list) {
    this.mates = this.mates.filter(m => { const w = list.find(x => x.id === m.id && x.hero === m.hero && x.l?.skin === m.look?.skin); if (w) { m.name = w.name; m.look = w.l; return true; } m.gone = true; m.ch?.dispose(); return false; });
    for (const p of list) if (!this.mates.some(m => m.id === p.id)) { const m = { id: p.id, name: p.name, hero: p.hero, look: p.l, ch: null, k: 0, t: 3 + Math.random() * 8 }; this.mates.push(m); makeCharacter(p.hero, { skin: p.l?.skin, outline: PEN, width: 0.0085 }).then(c => { if (m.gone) return c.dispose(); m.ch = c; c.u.fadeColor.value.set(CHARACTERS[p.hero].colors.main); this.scene.add(c.root); }, () => { m.gone = true; this.mates = this.mates.filter(x => x !== m); }); }
    this.mates.sort((a, b) => list.findIndex(x => x.id === a.id) - list.findIndex(x => x.id === b.id));
  }
  // ---- escolha da batalha: a equipe em cena, um ao lado do outro
  /** list: [{ id, hero, l, done, me }] da esquerda para a direita; quem ainda não tem hero guarda o lugar vazio. size: lugares. null desfaz. */
  setLine(list, size = 4) {
    const old = this.line || []; if (!list) { old.forEach(m => this.drop(m)); this.line = this.cam = null; this.ring.visible = true; if (this.ch) { this.ch.root.visible = true; const c = this.ring.material.color; this.back.color.copy(c); this.env.tint.value.copy(c); } return; }
    if (!this.line) { this.cam = null; this.stopTrial(); this.ring.visible = false; this.turn = this.spin = 0; if (this.ch) this.ch.root.visible = false; } this.size = size;
    this.line = list.flatMap((p, i) => { if (!p.hero) return []; const m = old.find(o => o.id === p.id) || { id: p.id, x: null, ch: null, model: null, k: 0, t: 9 }, up = p.done && !m.done; Object.assign(m, { at: i, look: p.l || {}, me: !!p.me, done: !!p.done }); this.fit(m, p.hero); if (up && m.ch) this.enterLine(m); return [m]; });
    for (const m of old) if (!this.line.includes(m)) this.drop(m);
  }
  drop(m) { m.gone = true; m.ch?.dispose(); m.ch = null; }
  /** Troca o modelo de um lugar, se mudou. O antigo só sai quando o novo chega. */
  fit(m, hero) {
    const model = modelOf(hero, m.look.skin); m.hero = hero; if (m.model === model) return; m.model = model;
    makeCharacter(hero, { skin: m.look.skin, outline: PEN, width: 0.0085 }).then(c => { if (m.gone || m.model !== model) return c.dispose(); m.ch?.dispose(); m.ch = c; m.prop = holdProp(c); m.k = 0; this.scene.add(c.root); if (m.me) { this.turn = this.spin = 0; const q = CHARACTERS[hero].colors.main; this.back.color.set(q); this.env.tint.value.set(q); } if (m.done) this.enterLine(m); else this.present(c, m.look.intro, m.prop); }, () => { if (m.model === model) m.model = null; });
  }
  /** Confirmou: surge no lugar dele com o que escolheu usar. */
  enterLine(m) { const p = { x: m.x ?? this.spotOf(m), y: 0, z: 0 }; m.k = 0; m.t = 9 + Math.random() * 7; this.present(m.ch, m.look.intro, m.prop); if (m.look.arrival) arrive(this.fx, m.look.arrival, p, m.hero, m.ch); else this.fx.ring(p, CHARACTERS[m.hero].colors.main, 0.2, 1.1, 0.5); }
  spotOf(m) { return (m.at - (this.size - 1) / 2) * (this.gap || 1); }
  /** Enquadramento da fila: cada pessoa fica no meio da coluna dela na tela. fw e fh: área livre, em pixels. */
  aimLine(w, h, fh, P) { const px = Math.min(fh / TALL, this.size > 1 ? w / this.size / SLOT : Infinity); this.gap = w / this.size / px; return { d: h / (TAN * px), look: Math.max(TOP - fh / px / 2, 0.8), x: 0, y: (P.b - P.t) / 2 / h, yaw: 0 }; }
  stepLine(dt, quiet) {
    for (const m of this.line) {
      if (!m.ch) continue; const x = this.spotOf(m), c = m.ch; m.x = m.x === null ? x : m.x + (x - m.x) * (1 - Math.exp(-(quiet ? 60 : 9) * dt)); m.k = Math.min(1, m.k + dt / 0.45); const e = (1 - m.k) ** 3; c.u.fadeColor.value.set(m.done ? CHARACTERS[m.hero].colors.main : DIM); c.u.fade.value = m.done ? e * 0.9 : 0.42 + e * 0.5;
      c.root.position.x = m.x; c.root.rotation.y = -Math.atan2(m.x, this.cam.d) * 0.8 + (m.me ? this.turn : 0) + (quiet ? 0 : Math.sin(this.t * 0.35 + m.at) * 0.07); if ((m.t -= dt) <= 0) { m.t = 11 + Math.random() * 8; this.present(c, m.look.intro, m.prop); } c.update(dt, { ground: true }); m.prop?.update(dt);
    }
  }
  /** Quem responde às demonstrações: você na fila da batalha, ou o personagem da vitrine. */
  get star() { const m = this.line?.find(x => x.me); return m ? { ch: m.ch, prop: m.prop, hero: m.hero, skin: m.look.skin } : { ch: this.ch, prop: this.prop, hero: this.id, skin: this.skin }; }
  /** Nomes acima da equipe, em HTML. */
  label(box, w, h) {
    const list = this.company ? this.mates.filter(m => m.ch) : []; while (box.children.length > list.length) box.lastChild.remove(); while (box.children.length < list.length) box.append(document.createElement('span'));
    list.forEach((m, i) => { const e = box.children[i]; if (e.textContent !== m.name) { e.textContent = m.name; e.w = e.offsetWidth; } m.tag = e; }); for (const m of this.mates) if (!list.includes(m)) m.tag = null;
  }
  pose() { if (!this.ch) return; this.present(this.ch, this.worn(this.id).intro, this.prop); this.poseT = 11 + Math.random() * 6; }
  present(ch, intro, prop) { ch.anim.play(intro || 'show'); if (!intro) prop?.use('show'); }
  // ---- demonstração de um cosmético, usado ou não. Sem item, mostra o padrão do espaço.
  preview(slot, item = null) {
    this.endTrial(); if (!this.ch) return; const T = this.trial = { slot, item, t: 0, hero: this.id }; this.dress(); this.poseT = 12; this.turn = 0; this.spin = 0;
    if (slot === 'intro' || slot === 'gesture') { this.present(this.ch, item, this.prop); gesture(this.fx, item, this.ch); } else if (slot === 'skin') { this.pose(); if (themeOf(item)) T.life = 4.6; } else if (slot === 'trail') { T.life = 6.4; T.trail = makeTrail(this.fx, item, this.id); if (!T.trail) this.trial = null; } else if (slot === 'arrival') T.life = 2.4;
    else if (slot === 'finish') { T.life = 2.8; makeCharacter(this.id, { skin: this.skin }).then(c => { if (this.trial !== T) return c.dispose(); T.foe = c; c.u.fadeColor.value.set('#3a3358'); c.u.fade.value = 0.86; c.root.position.set(...FOE); c.root.rotation.y = AIM + Math.PI; this.scene.add(c.root); }, () => {}); }
  }
  /** Interrompe a demonstração e devolve o personagem ao lugar, com a roupa escolhida. */
  stopTrial() { this.endTrial(); this.dress(); }
  endTrial() { const T = this.trial; if (!T) return; this.trial = null; T.trail?.end?.(); T.foe?.dispose(); if (this.ch) { this.ch.root.position.set(0, 0, 0); this.ch.root.visible = true; } }
  /** Um quadro da demonstração. Devolve o movimento do personagem para a animação. */
  act(dt) {
    const T = this.trial, still = { ground: true }; if (!T?.life) return still; const was = T.t, at = q => was < q && T.t >= q, r = this.ch.root; T.t += dt; if (T.t >= T.life) { const { slot, item, hero } = T; this.endTrial(); this.trial = { slot, item, hero }; return still; }
    if (T.slot === 'trail') {
      // corre em círculo dentro do anel do chão, com as mesmas pegadas da partida
      const R = 1, ease = q => q * q * (3 - 2 * q), k = ease(Math.min(1, T.t / 0.6, (T.life - T.t) / 0.7)), v = 5.2 * Math.min(1, k * 1.5); T.a = (T.a ?? 0) + v / R * dt; const x = Math.sin(T.a) * R * k, z = Math.cos(T.a) * R * k; r.position.set(x, 0, z); r.rotation.y = T.a + Math.PI / 2; T.trail.update(dt, { ch: this.ch, p: r.position, on: k > 0.55, ground: true }); return { ground: true, vz: v };
    }
    if (T.slot === 'skin') { if (at(0.7)) this.demo(0); if (at(1.3)) this.demo(2); if (at(2.3)) this.demo(4); }   // skin com efeito próprio: ataque, habilidade e suprema
    if (T.slot === 'arrival') { r.visible = T.t > (this.ch.coming ? 0.36 : 0.45); if (at(0.35)) arrive(this.fx, T.item, { x: 0, y: 0, z: 0 }, this.id, this.ch); if (at(0.45) && !this.ch.coming) this.enter = 0; }
    if (T.slot === 'finish') { if (at(0.7)) { this.ch.anim.play('primary0'); this.prop?.use('primary0'); this.fx.cast(this.id, 0, this.ch, [0, 0, 0], 0); sfx(this.id, 0); } if (at(0.95)) { finish(this.fx, T.item, new THREE.Vector3(...FOE), this.id, this.id, AIM); if (T.foe) T.foe.root.visible = false; } const k = Math.min(1, T.t * 5, (T.life - T.t) * 3); r.rotation.y = AIM * k; r.position.x = SIDE * k; T.foe?.update(dt, still); }
    return still;
  }
  /** Demonstra a animação e o preparo de uma habilidade (0 = ataque básico). */
  demo(slot) {
    const { ch, prop, hero, skin } = this.star; if (!ch) return; const a = ch.anim, combo = slot ? 0 : this.combo = ((this.combo ?? -1) + 1) % (a.set.clips.primary3 ? 4 : 3), clip = slot ? `a${slot}` : a.set.clips[`primary${combo}`] ? `primary${combo}` : 'primary0'; a.play(clip); prop?.use(clip); this.poseT = 12; sfx(hero, slot); this.fx.cast(hero, slot, ch, [0, 0, 0], combo);
    const t = !slot && themeOf(skin); if (t) this.fx.later(0.22, () => { const a = ch.root.rotation.y; extra.hit(this.fx, t, new THREE.Vector3(ch.root.position.x + Math.sin(a) * 0.9, 1.15, Math.cos(a) * 0.9), combo === 2); });
  }
  update(dt, w, h) {
    this.t += dt; const quiet = calm(), k = this.cam ? 1 - Math.exp(-(quiet ? 60 : 5.5) * dt) : 1, P = this.company && this.mates.length ? { ...this.pad, t: this.pad.t + (this.mates.length > 2 ? 44 : 22) } : this.pad, fw = Math.max(120, w - P.l - P.r), fh = Math.max(120, h - P.t - P.b), R = this.rig, group = this.company ? this.mates.length : 0;
    // distância em que 1,95 m de personagem ocupa a fração pedida da área livre, sem cortar na largura
    const want = this.line ? this.aimLine(w, h, fh, P) : { d: Math.max(1.95 * h / (TAN * fh * R.fill), (R.fill > 1 ? 0.8 : this.trial?.life && WIDE[this.trial.slot] || (group ? group > 2 ? 4.7 : 2.7 : 1.35)) * h / (TAN * fw)), look: R.look, x: -(P.l - P.r) / 2 / w + (group && R === RIGS.home && w > h ? 0.05 : 0), y: (P.b - P.t) / 2 / h, yaw: R.yaw };
    const c = this.cam ||= { ...want }; for (const q in want) c[q] += (want[q] - c[q]) * k;
    this.look.x += ((quiet ? 0 : this.mouse.x * 0.5 + Math.sin(this.t * 0.23) * 0.16) - this.look.x) * Math.min(1, dt * 3); this.look.y += ((quiet ? 0 : -this.mouse.y * 0.2 + Math.sin(this.t * 0.31) * 0.05) - this.look.y) * Math.min(1, dt * 3);
    this.camera.aspect = w / h; this.camera.position.set(this.look.x, c.look + 0.28 + this.look.y, c.d); this.camera.lookAt(0, c.look, 0); this.camera.setViewOffset(w, h, w * c.x, h * c.y, w, h); this.camera.updateProjectionMatrix();
    this.turn += this.spin * dt; this.spin *= Math.exp(-4 * dt); this.enter = Math.min(1, this.enter + dt / 0.4);
    if (this.line) this.stepLine(dt, quiet);
    else if (this.ch) {
      const e = 1 - (1 - this.enter) ** 3; this.ch.u.fade.value = (1 - e) * 0.9; this.ch.root.scale.set(1, 0.9 + e * 0.1, 1); this.ch.root.rotation.y = c.yaw + this.turn + (quiet ? 0 : Math.sin(this.t * 0.35) * 0.1); if ((this.poseT -= dt) <= 0) this.pose();
      this.ch.update(dt, this.act(dt)); this.prop?.update(dt);
    }
    this.mates.forEach((m, i) => {
      if (!m.ch) return; const [x, z, yaw] = SPOTS[i]; m.ch.root.visible = this.company; if (!this.company) return;
      m.k = Math.min(1, m.k + dt / 0.4); m.ch.u.fade.value = (1 - m.k) ** 3 * 0.9; m.ch.root.position.set(x, 0, z); m.ch.root.rotation.y = c.yaw + yaw; if ((m.t -= dt) <= 0) { m.t = 14 + Math.random() * 9; this.present(m.ch, m.look?.intro); } m.ch.update(dt, { ground: true });
      if (!m.tag) return; v.set(x, 2.02, z).project(this.camera); const half = m.tag.w / 2, px = Math.min(w - half - 6, Math.max(half + 6, (v.x + 1) / 2 * w)); let py = (1 - v.y) / 2 * h;
      for (const o of this.mates.slice(0, i)) if (o.tag && Math.abs(o.px - px) < half + o.tag.w / 2 + 4 && Math.abs(o.py - py) < 26) py = o.py - 27;                 // nomes lado a lado não se cobrem
      m.px = px; m.py = py; m.tag.style.transform = `translate(-50%,-100%) translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
    });
    this.env.dpr.value = this.r.getPixelRatio(); this.env.update(this.t); this.fx.update(dt, h * this.r.getPixelRatio() * 1.6);
  }
  render() { this.screen.render(this.scene, this.camera); }
}
