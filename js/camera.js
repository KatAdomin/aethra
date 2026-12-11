// camera.js — câmera em terceira pessoa com órbita, zoom, colisão com o terreno,
// suavização, tremor de impacto e modo cinematográfico para os menus.
import * as THREE from './lib/three.module.min.js';
import { clamp, damp, dampAngle, angleDiff } from './utils.js';

export class CameraController {
  constructor(camera, world) {
    this.cam = camera; this.world = world;
    this.yaw = Math.PI; this.pitch = 0.32; this.dist = 7.5; this.targetDist = 7.5;
    this.target = new THREE.Vector3();
    this.pos = new THREE.Vector3();
    this.shakeAmp = 0; this.shakeT = 0;
    this.mode = 'menu'; this.menuT = 0;
    this.menuFocus = null;
    this.view = 'normal'; // 'normal' | 'lock' (trava no alvo) | 'aim' (sobre o ombro, mira no centro)
  }
  shake(a) { if (this.noShake) a *= 0.15; this.shakeAmp = Math.max(this.shakeAmp, a); }
  snap(player) {
    this.target.copy(player.pos).add(new THREE.Vector3(0, 1.5, 0));
    this.yaw = player.facing + Math.PI;
    this._compute(this.pos, this.dist);
    this.cam.position.copy(this.pos); this.cam.lookAt(this.target);
  }
  _compute(out, dist) {
    const cp = Math.cos(this.pitch);
    out.set(this.target.x + Math.sin(this.yaw) * cp * dist, this.target.y + Math.sin(this.pitch) * dist, this.target.z + Math.cos(this.yaw) * cp * dist);
    return out;
  }
  forward() { return { x: -Math.sin(this.yaw), z: -Math.cos(this.yaw) }; }
  // 4.14: troca de região sem tela (navegando): tudo passa para as coordenadas da região nova, sem salto na imagem
  shiftOrigin(dx, dz) {
    this.target.x += dx; this.target.z += dz; this.pos.x += dx; this.pos.z += dz;
    this.cam.position.x += dx; this.cam.position.z += dz; this.cam.updateMatrixWorld();
    if (this.view === 'lock') { this.view = 'normal'; this.lockTarget = null; }
  }

  update(dt, player, input, settings) {
    if (this.mode === 'menu') return this.updateMenu(dt);
    if (this.viewShift) this.menuShift(false); // saiu da criação: imagem centralizada de novo
    const sens = (settings.sensitivity ?? 1) * 0.0045;
    const lockT = this.view === 'lock' ? this.lockTarget : null, aim = this.view === 'aim';
    if (!lockT) this.yaw -= input.camDX * sens;
    this.pitch += input.camDY * sens * (settings.invertY ? -1 : 1);
    this.pitch = aim ? clamp(this.pitch, -0.85, 1.1) : clamp(this.pitch, -0.25, 1.25);
    this.targetDist = clamp(this.targetDist + input.zoom, 3.2, 15);
    if (lockT) {
      // trava: a câmera fica atrás do personagem, olhando para o alvo
      const want = Math.atan2(lockT.pos.x - player.pos.x, lockT.pos.z - player.pos.z) + Math.PI;
      this.yaw = dampAngle(this.yaw, want, 7, dt);
      if (performance.now() - input.lastCamInput > 1200) this.pitch = damp(this.pitch, 0.38, 3, dt);
    } else if (!aim && input.touchMode && settings.autoCam !== false && performance.now() - input.lastCamInput > 1600 && player.speed2d > 2 && !player.action) {
      // Auto-seguir no toque: alinha a câmera atrás do personagem enquanto ele anda
      const want = player.facing + Math.PI;
      if (Math.abs(angleDiff(this.yaw, want)) < 2.4) this.yaw = dampAngle(this.yaw, want, 0.9, dt);
    }
    const inCave = this.world.inCave;
    let maxD = inCave ? Math.min(this.targetDist, 6) : this.targetDist;
    if (player.boatMesh) maxD = this.targetDist * 1.7 + (player.boatMesh.userData.len || 5) * 0.5; // 4.6: no barco a câmera se afasta
    const tgt = new THREE.Vector3(player.pos.x, player.pos.y + 1.5, player.pos.z);
    let follow = 14;
    if (aim) {
      // sobre o ombro direito, perto do personagem (estilo tiro em terceira pessoa)
      maxD = 3.4; follow = 30;
      tgt.y = player.pos.y + 1.85;
      tgt.x += Math.cos(this.yaw) * 1.05; tgt.z -= Math.sin(this.yaw) * 1.05;
    } else if (lockT) {
      // enquadra um pouco na direção do alvo, para ver os dois
      const dx = lockT.pos.x - player.pos.x, dz = lockT.pos.z - player.pos.z, d = Math.hypot(dx, dz) || 1, k = Math.min(3, d * 0.3) / d;
      tgt.x += dx * k; tgt.z += dz * k;
    }
    this.target.x = damp(this.target.x, tgt.x, follow, dt);
    this.target.z = damp(this.target.z, tgt.z, follow, dt);
    this.target.y = damp(this.target.y, tgt.y, aim ? follow : 9, dt);
    // Colisão com o terreno: encurta a distância se a linha até a câmera entra no chão
    let d = maxD;
    const tmp = new THREE.Vector3();
    for (let i = 1; i <= 6; i++) {
      const dd = (maxD * i) / 6;
      this._compute(tmp, dd);
      if (this.world.getHeight(tmp.x, tmp.z) + 0.35 > tmp.y) { d = Math.max(aim ? 0.9 : 1.6, dd - maxD / 6); break; }
      // masmorras: a câmera não atravessa as paredes
      if (this.world.walkable && tmp.y < 6.5 && !this.world.walkable(tmp.x, tmp.z)) { d = Math.max(1.6, dd - maxD / 6 - 0.6); break; }
    }
    this.dist = d < this.dist ? damp(this.dist, d, 20, dt) : damp(this.dist, d, aim ? 10 : 4, dt);
    this._compute(this.pos, this.dist);
    const gh = this.world.getHeight(this.pos.x, this.pos.z) + 0.4;
    if (this.pos.y < gh) this.pos.y = gh;
    if (this.pos.y < 0.5) this.pos.y = Math.max(this.pos.y, 0.5);
    this.cam.position.copy(this.pos);
    if (this.shakeAmp > 0.001) {
      this.shakeT += dt * 40;
      this.cam.position.x += Math.sin(this.shakeT * 1.3) * this.shakeAmp;
      this.cam.position.y += Math.cos(this.shakeT * 1.7) * this.shakeAmp;
      this.shakeAmp = damp(this.shakeAmp, 0, 9, dt);
    }
    this.cam.lookAt(this.target);
  }
  // 4.13: na criação a vitrine fica no meio da parte livre da tela, à direita do painel (no celular deitado o
  // painel cobre quase metade da tela). Só desloca a imagem (sem girar a câmera); fora da criação volta ao normal.
  menuShift(on) {
    let px = 0;
    if (on && typeof document !== 'undefined') {
      const el = document.querySelector('#create:not(.hidden) .cpanel'), W = innerWidth, r = el?.getBoundingClientRect();
      if (r && r.width > 0 && r.right > 0 && r.right < W * 0.8) px = r.right / 2;
    }
    if (px > 1) { this.cam.setViewOffset(innerWidth, innerHeight, -px, 0, innerWidth, innerHeight); this.viewShift = px; }
    else if (this.viewShift) { this.cam.clearViewOffset(); this.viewShift = 0; }
  }
  updateMenu(dt) {
    this.menuT += dt;
    this.menuShift(!!this.menuFocus);
    if (this.menuFocus) { // vitrine do personagem na criação
      const f = this.menuFocus;
      const p = new THREE.Vector3(f.x + Math.sin(f.ry) * 4.2, f.y + 1.6, f.z + Math.cos(f.ry) * 4.2);
      this.cam.position.lerp(p, 1 - Math.exp(-4 * dt));
      this.cam.lookAt(f.x, f.y + 1.0, f.z);
      return;
    }
    const a = this.menuT * 0.05;
    const p = new THREE.Vector3(Math.sin(a) * 55, 30 + Math.sin(this.menuT * 0.1) * 4, 25 + Math.cos(a) * 55);
    this.cam.position.lerp(p, 1 - Math.exp(-2 * dt));
    this.cam.lookAt(0, 6, 25);
  }
}
