// camlock.js — trava de câmera em três estados, alternados pelo mesmo botão (Tab no teclado):
//   1º toque: 'lock'  → trava no inimigo mais próximo; a câmera o acompanha e o personagem o encara.
//                       Se ele morrer (ou ficar longe demais), passa sozinho para o mais próximo.
//   2º toque: 'aim'   → câmera sobre o ombro com mira no centro da tela (estilo tiro em terceira pessoa).
//   3º toque: 'normal'→ câmera livre de sempre.
// Só muda câmera, direção do personagem e mira assistida no cliente. O dano continua sendo
// decidido pelas mesmas regras (no servidor quando online).
import * as THREE from './lib/three.module.min.js';

const ACQUIRE = 26;   // distância para pegar um alvo
const KEEP = 34;      // além disso o alvo é solto
const MODES = ['normal', 'lock', 'aim'];
const LABEL = { normal: 'Normal', lock: 'Alvo', aim: 'Mira' };

export class CamLock {
  constructor(game) {
    this.game = game;
    this.mode = 'normal';
    this.target = null;
    this.aimHit = null; // inimigo sob a mira no modo 'aim'
    // marcador acima do alvo travado
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.6, 4), new THREE.MeshBasicMaterial({ color: 0xff5a5a, depthTest: false, transparent: true, opacity: 0.95 }));
    m.rotation.x = Math.PI; m.renderOrder = 999; m.visible = false;
    game.scene.add(m);
    this.marker = m;
    this.ray = new THREE.Raycaster();
    this.tmp = new THREE.Vector3();
  }

  valid(e, maxD) {
    const p = this.game.player;
    if (!e || !e.alive || e.dormant || !this.game.enemies?.list.includes(e)) return false;
    return Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) <= maxD && Math.abs(e.pos.y - p.pos.y) < 8;
  }
  nearest(maxD = ACQUIRE, except = null) {
    const p = this.game.player;
    let best = null, bd = Infinity;
    for (const e of this.game.enemies?.list || []) {
      if (e === except || !this.valid(e, maxD)) continue;
      const d = Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  cycle() {
    this.set(MODES[(MODES.indexOf(this.mode) + 1) % MODES.length]);
  }
  set(mode) {
    const g = this.game;
    this.mode = mode;
    this.target = null; this.aimHit = null;
    if (mode === 'lock') {
      this.target = this.nearest();
      g.ui.toast(this.target ? `Alvo travado: ${this.target.name}` : 'Trava de alvo ativa — nenhum inimigo por perto ainda');
      if (this.target) g.ui.setTarget(this.target);
    } else if (mode === 'aim') {
      g.ui.toast('Modo mira: a câmera segue sua visão');
      if (!g.input.touchMode) g.input.requestLock?.();
    } else {
      g.ui.toast('Câmera normal');
      if (document.pointerLockElement && !g.settings.pointerLock) document.exitPointerLock?.();
    }
    g.camera.view = mode;
    g.audio.play?.('click');
    this.updateUi();
  }
  reset() { if (this.mode !== 'normal') { this.mode = 'normal'; this.target = null; this.game.camera.view = 'normal'; this.updateUi(); } this.marker.visible = false; }

  updateUi() {
    const b = document.getElementById('t-lock');
    if (b) { b.classList.toggle('lock', this.mode === 'lock'); b.classList.toggle('aim', this.mode === 'aim'); b.querySelector('span').textContent = LABEL[this.mode]; }
    const d = document.getElementById('btn-lock');
    if (d) d.innerHTML = `Câmera: ${LABEL[this.mode].toLowerCase()} <kbd>Tab</kbd>`;
    document.getElementById('crosshair')?.classList.toggle('hidden', this.mode !== 'aim');
  }

  // chamado a cada quadro, antes do jogador e da câmera
  update() {
    const g = this.game, p = g.player;
    if (g.input.consume('camlock')) this.cycle();
    if (this.mode === 'lock') {
      if (p.dead) this.target = null;
      else if (!this.valid(this.target, KEEP)) {
        const was = this.target;
        this.target = this.nearest(ACQUIRE, was);
        if (this.target && was) g.ui.toast(`Novo alvo: ${this.target.name}`);
        if (this.target) g.ui.setTarget(this.target);
      }
    } else this.target = null;
    g.camera.lockTarget = this.target;
    // marcador
    const t = this.target;
    this.marker.visible = !!t;
    if (t) {
      this.marker.position.set(t.pos.x, t.pos.y + (t.height || 2) + 0.7 + Math.sin(g.time * 5) * 0.12, t.pos.z);
      this.marker.rotation.y += 0.05;
    }
    // modo mira: inimigo sob a mira (para a cor da mira e a mira assistida)
    if (this.mode === 'aim') {
      this.aimHit = this.underCrosshair();
      document.getElementById('crosshair')?.classList.toggle('on-target', !!this.aimHit);
    }
  }
  // direção da mira (do centro da câmera)
  aimDir(out = new THREE.Vector3()) { return this.game.cam.getWorldDirection(out); }
  // ponto mirado a uma distância (para projéteis)
  aimPoint(dist = 40) { const c = this.game.cam; return c.position.clone().add(this.aimDir().multiplyScalar(dist)); }
  underCrosshair(maxD = 30) {
    const g = this.game, p = g.player, c = g.cam;
    const dir = this.aimDir(this.tmp);
    let best = null, ba = 0.13; // ~7,5° de tolerância
    for (const e of g.enemies?.list || []) {
      if (!this.valid(e, maxD)) continue;
      const v = new THREE.Vector3(e.pos.x - c.position.x, e.pos.y + (e.height || 2) * 0.5 - c.position.y, e.pos.z - c.position.z);
      const dist = v.length();
      const ang = v.normalize().angleTo(dir);
      const tol = ba + Math.atan((e.radius || 0.6) / Math.max(1, dist));
      if (ang < tol && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) <= maxD) { ba = ang; best = e; }
    }
    return best;
  }
  // rumo horizontal para onde o personagem deve olhar (ou null para o comportamento normal)
  desiredFacing() {
    const p = this.game.player;
    if (this.mode === 'lock' && this.target) return Math.atan2(this.target.pos.x - p.pos.x, this.target.pos.z - p.pos.z);
    if (this.mode === 'aim') { const f = this.game.camera.forward(); return Math.atan2(f.x, f.z); }
    return null;
  }
  // alvo preferido para ataques e habilidades
  preferred(maxDist) {
    const p = this.game.player;
    const e = this.mode === 'lock' ? this.target : this.mode === 'aim' ? this.aimHit : null;
    if (!e || !e.alive) return null;
    return Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) <= maxDist + (e.radius || 0.6) + 1 ? e : null;
  }
}
