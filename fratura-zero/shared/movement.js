// Movimento determinístico: mesmo estado + mesma entrada = mesmo resultado, no cliente e no servidor.
// O cliente vai usá-lo para prever e o servidor para validar (Fase 3). Nada de Three.js, DOM ou relógio aqui.
import { PHYSICS as P, BTN } from './config.js';
import { clamp } from './math.js';

export function createMoveState(spawn) {
  return {
    x: spawn.x, y: spawn.y, z: spawn.z, vx: 0, vy: 0, vz: 0, yaw: spawn.yaw || 0,
    grounded: true, sprinting: false, gliding: false,
    coyote: 0, buffer: 0, prevButtons: 0, airJumps: 0,
    charge: 0,                                  // embalo, de 0 a 1
    dashLeft: 0, dashX: 0, dashZ: 0, dashCharges: 0, dashRecharge: 0, dashReady: false,
  };
}

/**
 * Avança um passo.
 * input: { mx, mz, yaw, buttons } — mx = direita(+)/esquerda(-); mz = frente(+)/trás(-); yaw = direção da câmera.
 * events (opcional): recebe 'jump' | 'airJump' | 'land' | 'dash' | 'respawn' para som e animação.
 */
export function stepMovement(s, input, hero, world, dt, spawn, events) {
  const m = hero.mobility;
  if (m.type === 'dash' && !s.dashReady) { s.dashCharges = m.charges; s.dashReady = true; }

  // A entrada pode vir da rede: nunca confiar no tamanho dela.
  let mx = clamp(+input.mx || 0, -1, 1), mz = clamp(+input.mz || 0, -1, 1);
  const len = Math.hypot(mx, mz);
  if (len > 1) { mx /= len; mz /= len; }
  const amount = Math.min(1, len);
  s.yaw = Number.isFinite(input.yaw) ? input.yaw : s.yaw;
  const buttons = input.buttons | 0;
  const pressed = buttons & ~s.prevButtons;
  s.prevButtons = buttons;

  // yaw 0 olha para -Z
  const sin = Math.sin(s.yaw), cos = Math.cos(s.yaw);
  const wx = mx * cos - mz * sin, wz = -mx * sin - mz * cos;

  // Velocidade desejada
  const wantsRun = !!(buttons & BTN.MOBILITY) && m.sprint && amount > 0.1 && mz > -0.1;
  s.sprinting = !!wantsRun;
  let speed = hero.stats.speed;
  if (m.type === 'charge') {
    s.charge = clamp(s.charge + (wantsRun ? dt / m.chargeTime : -dt * 2.5), 0, 1);
    if (wantsRun) speed *= m.sprint + (m.chargeMax - m.sprint) * s.charge;
  } else if (wantsRun) speed *= m.sprint;
  if (mz < -0.1) speed *= P.backpedal;

  // Recarga e início do deslize
  if (m.type === 'dash') {
    if (s.dashCharges < m.charges) {
      s.dashRecharge += dt;
      if (s.dashRecharge >= m.recharge) { s.dashRecharge = 0; s.dashCharges++; }
    }
    if ((pressed & BTN.MOBILITY) && s.dashCharges > 0 && s.dashLeft <= 0) {
      s.dashCharges--; s.dashLeft = m.dashTime;
      const l = Math.hypot(wx, wz);
      s.dashX = l > 0.1 ? wx / l : -sin; s.dashZ = l > 0.1 ? wz / l : -cos;
      events?.push('dash');
    }
  }

  // Planar
  s.gliding = m.type === 'glide' && !s.grounded && s.vy < 0 && !!(buttons & BTN.JUMP);
  if (s.gliding) speed *= m.glideSpeed;

  // Aceleração horizontal
  if (s.dashLeft > 0) {
    s.dashLeft -= dt;
    const out = s.dashLeft <= 0 ? 0.55 : 1;       // sai do deslize com parte do impulso
    s.vx = s.dashX * m.dashSpeed * out; s.vz = s.dashZ * m.dashSpeed * out; s.vy = Math.max(s.vy, 0);
  } else {
    const tx = wx * speed, tz = wz * speed;
    const dx = tx - s.vx, dz = tz - s.vz, d = Math.hypot(dx, dz);
    let acc = s.grounded ? P.groundAccel : P.airAccel;
    if (amount < 0.05) acc = s.grounded ? P.groundFriction * Math.max(2, Math.hypot(s.vx, s.vz)) : 3;
    const k = d > 1e-6 ? Math.min(1, acc * dt / d) : 0;
    s.vx += dx * k; s.vz += dz * k;
  }

  // Pulo
  s.coyote = s.grounded ? P.coyoteTime : Math.max(0, s.coyote - dt);
  s.buffer = (pressed & BTN.JUMP) ? P.jumpBuffer : Math.max(0, s.buffer - dt);
  if (s.grounded) s.airJumps = m.airJumps || 0;
  if (s.buffer > 0) {
    if (s.coyote > 0) {
      s.vy = hero.stats.jump * (m.type === 'charge' ? 1 + 0.12 * s.charge : 1);
      s.grounded = false; s.coyote = 0; s.buffer = 0; events?.push('jump');
    } else if (s.airJumps > 0 && (pressed & BTN.JUMP)) {
      s.airJumps--; s.vy = m.airJumpPower; s.buffer = 0;
      if (amount > 0.1) { s.vx = wx * speed; s.vz = wz * speed; }
      events?.push('airJump');
    }
  }

  // Gravidade
  if (!s.grounded && s.dashLeft <= 0) {
    s.vy -= P.gravity * dt;
    const maxFall = s.gliding ? m.glideFall : P.terminalSpeed;
    if (s.vy < -maxFall) s.vy = s.gliding ? Math.min(-maxFall, s.vy + 60 * dt) : -maxFall;
  }

  // Deslocamento horizontal em subpassos
  const dist = Math.hypot(s.vx, s.vz) * dt;
  const n = Math.max(1, Math.ceil(dist / P.maxStep));
  const hit = { x: 0, z: 0 };
  for (let i = 0; i < n; i++) {
    s.x += s.vx * dt / n; s.z += s.vz * dt / n;
    hit.x = hit.z = 0;
    world.pushOut(s, P.radius, P.height, s.grounded ? P.stepHeight : 0.12, hit);
    const h = Math.hypot(hit.x, hit.z);
    if (h > 1e-6) { // tira só a parte da velocidade que vai contra a parede
      const nx = hit.x / h, nz = hit.z / h, into = s.vx * nx + s.vz * nz;
      if (into < 0) { s.vx -= nx * into; s.vz -= nz * into; }
    }
    if (s.grounded) { // acompanha rampas e degraus
      const g = world.groundAt(s.x, s.z, P.radius * 0.6, s.y + P.stepHeight);
      if (g > -Infinity && s.y - g < P.stepHeight) s.y = g; else { s.grounded = false; s.vy = Math.min(s.vy, 0); }
    }
  }

  // Deslocamento vertical
  if (!s.grounded) {
    const steps = Math.max(1, Math.ceil(Math.abs(s.vy) * dt / P.maxStep));
    for (let i = 0; i < steps && !s.grounded; i++) {
      const from = s.y;
      s.y += s.vy * dt / steps;
      if (s.vy > 0) {
        const c = world.ceilingAt(s.x, s.z, P.radius * 0.8, from + P.height - 0.05);
        if (s.y + P.height > c) { s.y = c - P.height; s.vy = 0; }
      } else {
        const g = world.groundAt(s.x, s.z, P.radius * 0.6, from + 0.15);
        if (s.y <= g) {
          s.y = g; s.grounded = true;
          events?.push(s.vy < -9 ? 'landHard' : 'land');
          s.vy = 0; s.gliding = false;
        }
      }
    }
  }

  if (s.y < P.killY && spawn) {
    const keep = s.prevButtons;
    Object.assign(s, createMoveState(spawn), { prevButtons: keep });
    events?.push('respawn');
  }
  return s;
}
