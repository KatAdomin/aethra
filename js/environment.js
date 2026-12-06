// environment.js — ciclo de dia e noite e clima por região (Atualização 2.0).
// O relógio é derivado de Date.now(): todos os jogadores (online ou não) veem a mesma hora
// e o mesmo clima, sem precisar de mensagens extras do servidor.
import * as THREE from './lib/three.module.min.js';
import { DAY_LENGTH, dayPhase, ISLANDS } from './data.js';
import { lerp, clamp, makeRng } from './utils.js';

export const WEATHER_NAMES = { sol: 'Céu limpo', chuva: 'Chuva', tempestade: 'Tempestade', neblina: 'Neblina' };
const WEATHER_SLOT = 6 * 60 * 1000; // o clima muda a cada 6 minutos reais

export function weatherAt(island, t = Date.now()) {
  const w = ISLANDS[island]?.weather || { sol: 1 };
  const slot = Math.floor(t / WEATHER_SLOT);
  let h = 0; for (const c of island) h = (h * 31 + c.charCodeAt(0)) | 0;
  const r = makeRng((slot * 2654435761 + h) >>> 0)();
  let acc = 0;
  for (const [k, p] of Object.entries(w)) { acc += p; if (r < acc) return k; }
  return 'sol';
}

export class Environment {
  constructor(game) {
    this.game = game;
    this.phase = 0.3; this.night = 0; this.hemi = 1; this.sun = 2;
    this.weather = 'sol'; this.rainAmt = 0; this.fogAmt = 0; this.flash = 0; this.nextFlash = 5;
    this.override = null; // usado para testes: { phase, weather }
    this.fogNear = 110; this.fogFar = 400;
    this.c1 = new THREE.Color(); this.c2 = new THREE.Color(); this.c3 = new THREE.Color();
    // Chuva: segmentos de linha que acompanham a câmera
    const COUNT = game.touch ? 500 : 1100;
    const g = new THREE.BufferGeometry(), pos = new Float32Array(COUNT * 6);
    this.rainSeed = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) { this.rainSeed[i * 3] = (Math.random() - 0.5) * 60; this.rainSeed[i * 3 + 1] = Math.random() * 30; this.rainSeed[i * 3 + 2] = (Math.random() - 0.5) * 60; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xaec8e0, transparent: true, opacity: 0, depthWrite: false }));
    this.rain.frustumCulled = false; this.rain.visible = false;
    game.scene.add(this.rain);
    this.rainCount = COUNT;
  }
  get timeLabel() {
    const h = (this.phase * 24 + 6) % 24; // fase 0 = 6h
    return `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
  }
  update(dt, cam) {
    const g = this.game, w = g.world; if (!w) return;
    const T = w.theme;
    this.phase = this.override?.phase ?? dayPhase();
    const indoor = !!w.isDungeon;
    const wNow = indoor ? 'sol' : (this.override?.weather ?? weatherAt(w.islandId));
    if (wNow !== this.weather) { this.weather = wNow; if (g.running && !indoor) g.ui.toast(`Clima: ${WEATHER_NAMES[wNow]}`); }
    // sol: fase 0..0.75 = dia (nasce em 0, se põe em 0.72); resto = noite
    const ph = this.phase;
    const dayArc = clamp(ph / 0.75, 0, 1);
    const elev = ph < 0.75 ? Math.sin(dayArc * Math.PI) : -Math.sin(((ph - 0.75) / 0.25) * Math.PI) * 0.4;
    const targetNight = indoor ? 0 : clamp(1 - smooth01((elev + 0.08) / 0.3), 0, 1);
    this.night = lerp(this.night, targetNight, 1 - Math.exp(-2 * dt));
    const dusk = indoor ? 0 : clamp(1 - Math.abs(elev - 0.1) / 0.25, 0, 1) * (1 - this.night);
    // direção do sol (à noite, a "lua" ilumina de leve pelo lado oposto)
    if (!indoor && w.sunDir) {
      const a = dayArc * Math.PI;
      if (elev > -0.02) w.sunDir.set(Math.cos(a) * 0.8, Math.max(0.15, elev), 0.38).normalize();
      else w.sunDir.set(-0.5, 0.7, -0.3).normalize();
    }
    // clima
    const tRain = wNow === 'chuva' ? 0.7 : wNow === 'tempestade' ? 1 : 0;
    const tFog = wNow === 'neblina' ? 1 : wNow === 'tempestade' ? 0.45 : wNow === 'chuva' ? 0.3 : 0;
    const k = 1 - Math.exp(-0.6 * dt);
    this.rainAmt = lerp(this.rainAmt, tRain, k); this.fogAmt = lerp(this.fogAmt, tFog, k);
    const gloom = this.rainAmt * 0.35 + this.fogAmt * 0.15;
    // intensidades de luz (lidas por World.update)
    this.hemi = T.hemi * lerp(1, 0.66, this.night) * (1 - gloom * 0.5) + this.flash * 1.5;
    this.sun = T.sun * lerp(1, 0.2, this.night) * (1 - gloom) * (1 - dusk * 0.25) + this.flash * 2;
    if (w.sun) w.sun.color.setHex(T.sunColor).lerp(this.c1.setHex(0xff9a5a), dusk * 0.85).lerp(this.c1.setHex(0x9ab4ff), this.night);
    // céu/ambiente: tom quente no entardecer, azul de luar à noite (4.3)
    if (w.hemi && !indoor) w.hemi.color.setHex(T.hemiSky).lerp(this.c1.setHex(0xffc8a0), dusk * 0.4).lerp(this.c1.setHex(0x93a9ff), this.night * 0.8);
    // céu e névoa
    const sky = w.sky?.material?.uniforms;
    const nightTop = this.c1.setHex(0x0b1230), nightHor = this.c2.setHex(0x1c2748);
    const fogCol = this.c3.setHex(T.fog);
    if (!indoor) {
      fogCol.lerp(this.c1.setHex(0xff9a6a), dusk * 0.45).lerp(this.c1.setHex(0x1b2746), this.night * 0.85).lerp(this.c1.setHex(0x8a949c), gloom * 0.6 * (1 - this.night));
    }
    if (sky) {
      sky.uTop.value.setHex(T.skyTop).lerp(nightTop.setHex(0x0b1230), this.night).lerp(this.c2.setHex(0x6a7480), gloom * (1 - this.night));
      sky.uHorizon.value.setHex(T.horizon).lerp(this.c2.setHex(0xffa070), dusk * 0.6).lerp(nightHor.setHex(0x1c2748), this.night).lerp(this.c2.setHex(0x8a949c), gloom * (1 - this.night));
      sky.uBottom.value.copy(fogCol);
      sky.uStars.value = this.night * (1 - this.fogAmt * 0.8) * (1 - this.rainAmt);
      sky.uSunColor.value.setHex(0xfff0c0).multiplyScalar(1 - this.night);
    }
    g.scene.background.copy(fogCol);
    g.scene.fog.color.copy(fogCol);
    // Ilha das Almas: a névoa sobe ao anoitecer (nightFog). Distância de visão do jogador (renderDist).
    const nightFog = !indoor && ISLANDS[w.id]?.nightFog ? lerp(1, 0.6, this.night) : 1;
    const mul = (T.fogMul ?? 1) * lerp(1, 0.32, this.fogAmt) * lerp(1, 0.75, this.rainAmt) * nightFog * (g.settings?.renderDist ?? 1);
    g.scene.fog.near = this.fogNear * mul * (indoor ? 0.4 : 1);
    g.scene.fog.far = this.fogFar * mul;
    if (w.waterMat?.uniforms) {
      w.waterMat.uniforms.uFogColor.value.copy(fogCol);
      w.waterMat.uniforms.uFogNear.value = g.scene.fog.near; w.waterMat.uniforms.uFogFar.value = g.scene.fog.far;
    }
    // relâmpagos
    this.flash = Math.max(0, this.flash - dt * 3);
    if (wNow === 'tempestade' && !indoor) { this.nextFlash -= dt; if (this.nextFlash <= 0) { this.nextFlash = 6 + Math.random() * 12; this.flash = 1; setTimeout(() => this.game.audio.play('thunder'), 300); } }
    // partículas de chuva
    const show = this.rainAmt > 0.03 && !indoor && !w.inCave;
    this.rain.visible = show;
    if (show) {
      this.rain.material.opacity = 0.45 * this.rainAmt;
      const arr = this.rain.geometry.attributes.position.array, s = this.rainSeed, cp = cam.position, t = performance.now() / 1000;
      const n = Math.floor(this.rainCount * clamp(this.rainAmt, 0.3, 1));
      for (let i = 0; i < this.rainCount; i++) {
        const o = i * 6;
        if (i >= n) { arr[o] = arr[o + 3] = 0; arr[o + 1] = arr[o + 4] = -999; arr[o + 2] = arr[o + 5] = 0; continue; }
        const y = 30 - ((s[i * 3 + 1] + t * 24) % 30);
        const x = cp.x + s[i * 3] - 6 * this.rainAmt * 0.2, z = cp.z + s[i * 3 + 2];
        arr[o] = x; arr[o + 1] = cp.y - 8 + y; arr[o + 2] = z;
        arr[o + 3] = x + 0.15; arr[o + 4] = cp.y - 8 + y - 0.9; arr[o + 5] = z;
      }
      this.rain.geometry.attributes.position.needsUpdate = true;
    }
  }
}
function smooth01(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
export { DAY_LENGTH };
