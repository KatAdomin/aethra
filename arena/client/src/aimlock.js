// Trava de mira do toque: quando a mira passa perto de um oponente visível, gruda nele e a câmera passa a acompanhá-lo.
// Arrastar continua girando a câmera, com resistência; quem arrasta além do limite se solta. Teclado e mouse não usam.
// Não toca em tela nem em rede: recebe posições e mexe só em `input` (yaw, pitch e grip), para poder ser testada sozinha.
import { CONFIG, PLAYER } from '../../shared/config.js';
import { lineOfSight, raycast } from '../../shared/physics.js';
import { wrapAngle, clamp } from '../../shared/math.js';

const C = CONFIG.camera, DEG = Math.PI / 180, CHEST = 1.1;
export const TUNE = {
  catch: 4.5 * DEG,       // a que distância do corpo a mira gruda
  loose: 8 * DEG,         // e a que distância ela solta
  drag: 0.42,             // quanto do arrasto vale enquanto está presa (menor = mais difícil de sair)
  pull: 10, hold: 0.8,    // força que traz a mira de volta ao corpo: dedo parado e dedo arrastando
  fast: 8,                // girando mais rápido que isto (rad/s) a mira passa direto
  hidden: 0.4,            // segundos atrás de uma parede até soltar
  again: 0.45,            // segundos até poder grudar de novo em quem acabou de ser solto
  jump: 0.4,              // o alvo pulou este ângulo de uma vez (teleporte): solta
};

/** Ângulos que põem a retícula sobre um ponto. A câmera fica ao lado do ombro, então não é a direção do corpo. */
export function aimTo(me, x, y, z) {
  const dx = x - me.x, dz = z - me.z, H = Math.hypot(dx, dz) || 0.01, off = Math.asin(Math.min(0.6, C.side / H));
  return { yaw: wrapAngle(Math.atan2(dx, dz) + off), pitch: clamp(Math.atan2(y - me.y - C.height, Math.max(0.3, H * Math.cos(off))), -1.3, 1.3) };
}

export class AimLock {
  constructor(map) { this.map = map; this.id = null; this.off = 0; this.foe = null; this.at = null; this.unseen = 0; this.left = null; this.leftT = 0; }
  /** Quanto a mira está fora do corpo, em radianos (0 = em cima dele). */
  miss(me, input, p, a) {
    const d = Math.hypot(p.x - me.x, p.z - me.z) || 0.01, h = Math.abs(wrapAngle(input.yaw - a.yaw)) * Math.cos(input.pitch), v = Math.abs(input.pitch - a.pitch);
    return Math.hypot(Math.max(0, h - Math.atan(PLAYER.radius / d)), Math.max(0, v - Math.atan(0.75 / d)));
  }
  sees(me, p) { return lineOfSight(this.map, { x: me.x, y: me.y + PLAYER.eye, z: me.z }, { x: p.x, y: p.y + CHEST, z: p.z }); }
  drop(input, wait) { if (this.id !== null && wait) { this.left = this.id; this.leftT = wait; } this.id = null; this.foe = null; this.at = null; this.unseen = 0; input.grip = 1; }
  /** Um quadro. foes: oponentes que podem ser alvo, { id, x, y, z, vx, vz }; range: até onde gruda; force: ajuste do jogador (1 = normal). */
  update(dt, me, foes, input, { range, force = 1 }) {
    const speed = dt > 0 ? input.drag / dt : 0, dragging = input.drag > 0 || input.dragging; input.drag = 0; if ((this.leftT -= dt) <= 0) this.left = null;
    if (this.id !== null) {
      const p = foes.find(f => f.id === this.id), d = p && Math.hypot(p.x - me.x, p.y - me.y, p.z - me.z); if (!p || d > range * 1.15) return this.drop(input);
      this.unseen = this.sees(me, p) ? 0 : this.unseen + dt; if (this.unseen > TUNE.hidden) return this.drop(input);
      const a = aimTo(me, p.x, p.y + CHEST, p.z), dy = wrapAngle(a.yaw - this.at.yaw), dp = a.pitch - this.at.pitch; if (Math.abs(dy) > TUNE.jump && d > 3) return this.drop(input, TUNE.again);
      // a mira anda junto com o alvo; o que o dedo desviou volta aos poucos
      const k = Math.exp(-(dragging ? TUNE.hold : TUNE.pull) * dt); let oy = wrapAngle(input.yaw + dy - a.yaw) * k, op = (input.pitch + dp - a.pitch) * k;
      input.yaw = wrapAngle(a.yaw + oy); input.pitch = clamp(a.pitch + op, -1.3, 1.3); this.at = a; this.foe = p; this.off = this.miss(me, input, p, a); input.grip = TUNE.drag / force;
      if (this.off > TUNE.loose) this.drop(input, TUNE.again); return;
    }
    if (speed > TUNE.fast) return; let best = null, low = TUNE.catch;
    for (const p of foes) {
      if (p.id === this.left || Math.hypot(p.x - me.x, p.y - me.y, p.z - me.z) > range) continue;
      const a = aimTo(me, p.x, p.y + CHEST, p.z), m = this.miss(me, input, p, a); if (m < low && this.sees(me, p)) { low = m; best = { p, a }; }
    }
    if (best) { this.id = best.p.id; this.foe = best.p; this.at = best.a; this.off = low; this.unseen = 0; input.grip = TUNE.drag / force; }
  }
  /** Ângulos do golpe comum: o tiro mira onde o alvo vai estar quando ele chegar; o corpo a corpo segue girando até o golpe sair. Não mexe na câmera. late: atraso da imagem e da rede (s). */
  shot(me, input, pr, late) {
    const p = this.foe; if (!p) return null; const oy = wrapAngle(input.yaw - this.at.yaw), op = input.pitch - this.at.pitch, d = Math.hypot(p.x - me.x, p.z - me.z);
    if (pr.behavior === 'melee') { const T = late; return { yaw: wrapAngle(Math.atan2(p.x + p.vx * T - me.x, p.z + p.vz * T - me.z) + oy), pitch: input.pitch }; }
    let T = late, x = p.x, z = p.z; for (let i = 0; i < 2; i++) { x = p.x + p.vx * T; z = p.z + p.vz * T; T = late + Math.hypot(x - me.x, z - me.z) / pr.speed; }
    // o disparo sai da mão e vai até onde a câmera aponta: procura o ponto atrás do alvo que faz as duas linhas se cruzarem nele
    const y = p.y + CHEST, side = pr.hand ? 0.38 : 0, w = input.yaw, m = { x: me.x - Math.cos(w) * side + Math.sin(w) * 0.45, y: me.y + 1.35, z: me.z + Math.sin(w) * side + Math.cos(w) * 0.45 }, ux = x - m.x, uy = y - m.y, uz = z - m.z, L = Math.hypot(ux, uy, uz) || 1;
    const u = { x: ux / L, y: uy / L, z: uz / L }, far = d < 2 ? L : L + raycast(this.map, { x, y, z }, u, 40), a = aimTo(me, m.x + u.x * far, m.y + u.y * far, m.z + u.z * far);
    return { yaw: wrapAngle(a.yaw + oy), pitch: clamp(a.pitch + op, -1.3, 1.3) };
  }
}
