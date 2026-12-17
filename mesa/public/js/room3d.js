// A sala em volta da mesa 3D: piso de tábuas com tapete, paredes com lambri e papel de parede, teto com vigas,
// lareira, estantes de livros, janelas com a noite lá fora, quadros, plantas, baú, porta, lustre em cima da mesa,
// pernas da mesa e uma cadeira para cada pessoa sentada. Tudo desenhado no navegador (sem imagens para baixar).
// Unidades da cena: o mapa tem 20 de lado; 1 unidade ≈ 6,5 cm. O tampo da mesa fica em y = 0 e o chão em y = -12.
import * as THREE from './vendor/three.module.min.js';
import { seatYaw } from './seats.js';
import { buildPirate, buildTavern, buildForest } from './themes3d.js';
import { THEMES } from './themes.js';

export const FLOOR = -12, CEIL = 34, HX = 58, HZ = 50;
export { THEMES };

// ---------- texturas ----------
export function canvasTex(w, hh, draw, { repeat = null, aniso = 4 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = hh;
  draw(c.getContext('2d'), w, hh);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

// gerador fixo: a sala é igual em todos os aparelhos
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function floorTex(aniso) {
  return canvasTex(1024, 1024, (g, w, hh) => {
    const r = rng(7), n = 8, pw = w / n;
    for (let i = 0; i < n; i++) {
      let y = -r() * 400;
      while (y < hh) {
        const len = 260 + r() * 380, l = 22 + r() * 12;
        g.fillStyle = `hsl(${24 + r() * 8}, ${38 + r() * 12}%, ${l}%)`;
        g.fillRect(i * pw, y, pw, len);
        g.globalAlpha = 0.18;
        for (let k = 0; k < 9; k++) {
          g.strokeStyle = r() < 0.5 ? '#1b0f07' : '#7a5232'; g.lineWidth = 1 + r() * 2;
          g.beginPath(); const x0 = i * pw + 6 + r() * (pw - 12);
          g.moveTo(x0, y); g.bezierCurveTo(x0 + r() * 10 - 5, y + len / 3, x0 + r() * 10 - 5, y + len * 2 / 3, x0 + r() * 8 - 4, y + len); g.stroke();
        }
        g.globalAlpha = 1;
        g.fillStyle = '#140a04'; g.fillRect(i * pw, y + len - 3, pw, 3);
        y += len;
      }
      g.fillStyle = '#120904'; g.fillRect(i * pw, 0, 3, hh);
    }
  }, { repeat: [7, 6], aniso });
}

function rugTex(aniso) {
  return canvasTex(1024, 768, (g, w, hh) => {
    g.fillStyle = '#6e1d1d'; g.fillRect(0, 0, w, hh);
    const band = (m, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.strokeRect(m, m, w - 2 * m, hh - 2 * m); };
    band(18, '#d8b56a', 10); band(42, '#1f2c4a', 30); band(70, '#d8b56a', 6);
    // padrão da borda
    g.fillStyle = '#d8b56a';
    for (let x = 60; x < w - 50; x += 34) { g.beginPath(); g.arc(x, 42, 6, 0, 7); g.arc(x, hh - 42, 6, 0, 7); g.fill(); }
    for (let y = 60; y < hh - 50; y += 34) { g.beginPath(); g.arc(42, y, 6, 0, 7); g.arc(w - 42, y, 6, 0, 7); g.fill(); }
    // campo com losangos
    g.globalAlpha = 0.35; g.strokeStyle = '#b8434a'; g.lineWidth = 3;
    for (let x = 100; x < w - 80; x += 60) for (let y = 100; y < hh - 80; y += 60) {
      g.beginPath(); g.moveTo(x, y - 18); g.lineTo(x + 18, y); g.lineTo(x, y + 18); g.lineTo(x - 18, y); g.closePath(); g.stroke();
    }
    g.globalAlpha = 1;
    // medalhão
    g.save(); g.translate(w / 2, hh / 2);
    g.fillStyle = '#1f2c4a'; g.beginPath(); g.ellipse(0, 0, 210, 150, 0, 0, 7); g.fill();
    g.strokeStyle = '#d8b56a'; g.lineWidth = 8; g.stroke();
    g.fillStyle = '#a8343a'; g.beginPath(); g.ellipse(0, 0, 130, 90, 0, 0, 7); g.fill();
    g.strokeStyle = '#d8b56a'; g.lineWidth = 5;
    for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, 30); g.lineTo(0, 80); g.stroke(); }
    g.restore();
    // desgaste
    const r = rng(11); g.globalAlpha = 0.06;
    for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? '#000' : '#fff'; g.fillRect(r() * w, r() * hh, 2, 2); }
    g.globalAlpha = 1;
  }, { aniso });
}

function wallpaperTex(aniso) {
  return canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#3d4a35'; g.fillRect(0, 0, w, w);
    g.strokeStyle = '#56664a'; g.lineWidth = 3; g.fillStyle = '#4b5a40';
    const motif = (x, y) => {
      g.beginPath(); g.moveTo(x, y - 40); g.bezierCurveTo(x + 30, y - 20, x + 30, y + 20, x, y + 40); g.bezierCurveTo(x - 30, y + 20, x - 30, y - 20, x, y - 40); g.fill(); g.stroke();
      g.beginPath(); g.arc(x, y, 8, 0, 7); g.stroke();
    };
    motif(64, 64); motif(192, 192); motif(192, -64); motif(64, 320); motif(-64, 192); motif(320, 64);
    g.strokeStyle = '#33402c'; g.lineWidth = 2;
    for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, w); g.stroke(); }
  }, { repeat: [1, 1], aniso });
}

function panelTex(aniso) {
  return canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#4a2c18'; g.fillRect(0, 0, w, w);
    g.fillStyle = '#3a2112'; g.fillRect(24, 24, w - 48, w - 48);
    g.strokeStyle = '#6a4226'; g.lineWidth = 6; g.strokeRect(24, 24, w - 48, w - 48);
    g.strokeStyle = '#26150a'; g.lineWidth = 3; g.strokeRect(34, 34, w - 68, w - 68);
    const r = rng(3); g.globalAlpha = 0.12;
    for (let i = 0; i < 40; i++) { g.strokeStyle = r() < 0.5 ? '#000' : '#8a5a36'; g.beginPath(); const y = r() * w; g.moveTo(0, y); g.lineTo(w, y + r() * 6 - 3); g.stroke(); }
    g.globalAlpha = 1;
  }, { repeat: [1, 1], aniso });
}

export function stoneTex(aniso) {
  return canvasTex(512, 512, (g, w) => {
    g.fillStyle = '#3a3633'; g.fillRect(0, 0, w, w);
    const r = rng(5);
    let y = 0, row = 0;
    while (y < w) {
      const hh = 50 + r() * 30; let x = row % 2 ? -40 : 0;
      while (x < w) {
        const ww = 70 + r() * 70, l = 38 + r() * 18;
        g.fillStyle = `hsl(${25 + r() * 15}, ${6 + r() * 8}%, ${l}%)`;
        g.beginPath(); g.roundRect ? g.roundRect(x + 4, y + 4, ww - 8, hh - 8, 10) : g.rect(x + 4, y + 4, ww - 8, hh - 8); g.fill();
        x += ww;
      }
      y += hh; row++;
    }
  }, { aniso });
}

export function skyTex() {
  return canvasTex(256, 320, (g, w, hh) => {
    const grd = g.createLinearGradient(0, 0, 0, hh);
    grd.addColorStop(0, '#070b1f'); grd.addColorStop(0.7, '#1b2550'); grd.addColorStop(1, '#3a3f66');
    g.fillStyle = grd; g.fillRect(0, 0, w, hh);
    const r = rng(9);
    for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(255,255,240,${0.3 + r() * 0.7})`; const s = r() < 0.1 ? 2 : 1; g.fillRect(r() * w, r() * hh * 0.75, s, s); }
    const mg = g.createRadialGradient(185, 70, 10, 185, 70, 60);
    mg.addColorStop(0, 'rgba(255,250,220,0.5)'); mg.addColorStop(1, 'rgba(255,250,220,0)');
    g.fillStyle = mg; g.fillRect(100, 0, 156, 150);
    g.fillStyle = '#fbf3d0'; g.beginPath(); g.arc(185, 70, 20, 0, 7); g.fill();
    // morros e árvores lá fora
    g.fillStyle = '#0b1020';
    g.beginPath(); g.moveTo(0, hh); g.lineTo(0, hh - 60); g.quadraticCurveTo(80, hh - 110, 150, hh - 70); g.quadraticCurveTo(210, hh - 40, w, hh - 90); g.lineTo(w, hh); g.fill();
    for (let i = 0; i < 9; i++) { const x = r() * w, y = hh - 40 - r() * 20; g.beginPath(); g.moveTo(x, y - 40 - r() * 20); g.lineTo(x - 12, y); g.lineTo(x + 12, y); g.fill(); }
  });
}

function landscapeTex() {
  return canvasTex(512, 340, (g, w, hh) => {
    const grd = g.createLinearGradient(0, 0, 0, hh);
    grd.addColorStop(0, '#f2b36b'); grd.addColorStop(0.5, '#e9826a'); grd.addColorStop(1, '#5d3b55');
    g.fillStyle = grd; g.fillRect(0, 0, w, hh);
    g.fillStyle = '#fff1c0'; g.beginPath(); g.arc(360, 150, 34, 0, 7); g.fill();
    const layer = (col, base, amp, seed) => { const r = rng(seed); g.fillStyle = col; g.beginPath(); g.moveTo(0, hh); let y = base; for (let x = 0; x <= w; x += 32) { y = base - r() * amp; g.lineTo(x, y); } g.lineTo(w, hh); g.fill(); };
    layer('#7a4a66', 210, 90, 1); layer('#4d2f4a', 250, 60, 2);
    // castelo
    g.fillStyle = '#2a1a2c';
    g.fillRect(140, 190, 90, 80); g.fillRect(130, 160, 22, 110); g.fillRect(218, 150, 24, 120); g.fillRect(170, 140, 26, 60);
    for (const [x, y, ww] of [[130, 160, 22], [218, 150, 24], [170, 140, 26]]) { g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x + ww / 2, y - 26); g.lineTo(x + ww + 3, y); g.fill(); }
    layer('#2b1a26', 300, 30, 3);
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2;
    const r = rng(4); for (let i = 0; i < 300; i++) { g.beginPath(); const x = r() * w, y = r() * hh; g.moveTo(x, y); g.lineTo(x + 6, y + r() * 4); g.stroke(); }
  });
}

function worldMapTex() {
  return canvasTex(512, 360, (g, w, hh) => {
    g.fillStyle = '#e6d3a3'; g.fillRect(0, 0, w, hh);
    const r = rng(21);
    g.globalAlpha = 0.08; for (let i = 0; i < 1500; i++) { g.fillStyle = '#5a3a18'; g.fillRect(r() * w, r() * hh, 3, 3); } g.globalAlpha = 1;
    const land = (cx, cy, rad, seed) => {
      const rr = rng(seed); g.beginPath();
      for (let a = 0; a <= 24; a++) { const t = a / 24 * Math.PI * 2, k = rad * (0.7 + rr() * 0.5); g[a ? 'lineTo' : 'moveTo'](cx + Math.cos(t) * k * 1.3, cy + Math.sin(t) * k); }
      g.closePath(); g.fillStyle = '#c9b07a'; g.fill(); g.strokeStyle = '#6b4a22'; g.lineWidth = 3; g.stroke();
    };
    land(150, 150, 80, 1); land(330, 200, 95, 2); land(420, 90, 40, 3); land(110, 280, 35, 4);
    // montanhas e florestas
    g.strokeStyle = '#6b4a22'; g.lineWidth = 2;
    for (let i = 0; i < 14; i++) { const x = 290 + r() * 90, y = 170 + r() * 60; g.beginPath(); g.moveTo(x - 8, y + 6); g.lineTo(x, y - 8); g.lineTo(x + 8, y + 6); g.stroke(); }
    g.fillStyle = '#5f6e3a';
    for (let i = 0; i < 20; i++) { g.beginPath(); g.arc(110 + r() * 80, 120 + r() * 60, 4, 0, 7); g.fill(); }
    // rota tracejada
    g.setLineDash([6, 6]); g.strokeStyle = '#8a2a1a'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(140, 160); g.quadraticCurveTo(240, 120, 330, 200); g.lineTo(420, 95); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#8a2a1a'; g.font = 'bold 26px Georgia, serif'; g.fillText('✕', 410, 104);
    // rosa dos ventos
    g.save(); g.translate(450, 300); g.strokeStyle = '#6b4a22'; g.fillStyle = '#6b4a22';
    for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -34); g.lineTo(6, 0); g.lineTo(-6, 0); g.closePath(); g.fill(); }
    g.font = 'bold 16px Georgia, serif'; g.textAlign = 'center'; g.fillText('N', 0, -38); g.restore();
    g.strokeStyle = '#6b4a22'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, hh - 16);
  });
}

function shieldTex() {
  return canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#7d1f1f'; g.fillRect(0, 0, w, w);
    g.fillStyle = '#1f3566'; g.fillRect(0, 0, w / 2, w / 2); g.fillRect(w / 2, w / 2, w / 2, w / 2);
    g.strokeStyle = '#d9b45a'; g.lineWidth = 16; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 10, 0, 7); g.stroke();
    g.fillStyle = '#d9b45a'; g.beginPath(); g.arc(w / 2, w / 2, 26, 0, 7); g.fill();
    g.strokeStyle = '#d9b45a'; g.lineWidth = 8; g.beginPath(); g.moveTo(w / 2, 12); g.lineTo(w / 2, w - 12); g.moveTo(12, w / 2); g.lineTo(w - 12, w / 2); g.stroke();
  });
}

function doorTex(aniso) {
  return canvasTex(256, 512, (g, w, hh) => {
    g.fillStyle = '#5a341c'; g.fillRect(0, 0, w, hh);
    g.strokeStyle = '#2e190b'; g.lineWidth = 6;
    for (const [x, y, ww, h2] of [[30, 30, 85, 190], [141, 30, 85, 190], [30, 260, 85, 220], [141, 260, 85, 220]]) {
      g.fillStyle = '#4c2b16'; g.fillRect(x, y, ww, h2); g.strokeRect(x, y, ww, h2);
    }
  }, { aniso });
}

function curtainTex() {
  return canvasTex(128, 64, (g, w, hh) => {
    for (let x = 0; x < w; x++) { const k = 0.65 + 0.35 * Math.sin(x / w * Math.PI * 6); g.fillStyle = `rgb(${Math.round(120 * k)},${Math.round(28 * k)},${Math.round(36 * k)})`; g.fillRect(x, 0, 1, hh); }
  });
}

export function flameTex() {
  return canvasTex(64, 128, (g, w, hh) => {
    const grd = g.createRadialGradient(w / 2, hh * 0.7, 2, w / 2, hh * 0.6, hh * 0.55);
    grd.addColorStop(0, 'rgba(255,250,200,1)'); grd.addColorStop(0.3, 'rgba(255,190,60,0.95)'); grd.addColorStop(0.7, 'rgba(230,80,20,0.5)'); grd.addColorStop(1, 'rgba(200,40,10,0)');
    g.fillStyle = grd;
    g.beginPath(); g.moveTo(w / 2, 0); g.bezierCurveTo(w, hh * 0.5, w * 0.9, hh, w / 2, hh); g.bezierCurveTo(w * 0.1, hh, 0, hh * 0.5, w / 2, 0); g.fill();
  });
}

// ---------- peças ----------
export const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra });

export function box(w, hh, d, mat, x = 0, y = 0, z = 0, parent = null) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), mat);
  m.position.set(x, y, z);
  if (parent) parent.add(m);
  return m;
}

export class Room3D {
  constructor(table) {
    this.t = table;
    const aniso = this.aniso = table.aniso || 4;
    this.chairs = new Map();
    this.lastTick = 0;
    this.dims = null;
    this.theme = null;

    this.mats = {
      wood: std(0x4a2c18, { roughness: 0.7 }),
      darkWood: std(0x2e1a0d, { roughness: 0.65 }),
      trim: std(0x5c3920, { roughness: 0.6 }),
      brass: std(0xc9a14a, { roughness: 0.35, metalness: 0.8 }),
      iron: std(0x2a2a2e, { roughness: 0.5, metalness: 0.6 }),
      steel: std(0xc8ccd4, { roughness: 0.25, metalness: 0.9 }),
      plaster: std(0xd9cdb4, { roughness: 0.95 }),
      dark: new THREE.MeshBasicMaterial({ color: 0x0b0704 }),
    };
    this.textures = { wallpaper: wallpaperTex(aniso), panel: panelTex(aniso), stone: stoneTex(aniso), sky: skyTex(), door: doorTex(aniso), curtain: curtainTex(), flame: flameTex() };

    // o que vale para todos os cenários: pernas e saia da mesa e as cadeiras
    this.base = new THREE.Group();
    this.tableParts = new THREE.Group();
    const prof = [[1.3, 0], [1.3, 0.6], [0.8, 1.2], [0.75, 3], [1.15, 4.2], [0.7, 5.4], [0.55, 9], [0.95, 9.8], [0.95, 10.6]].map(([r, y]) => new THREE.Vector2(r, y));
    const legGeo = new THREE.LatheGeometry(prof, 18);
    this.legs = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(legGeo, this.mats.wood); m.position.y = FLOOR; this.tableParts.add(m); return m; });
    this.aprons = [0, 1, 2, 3].map(() => box(1, 1.8, 0.6, this.mats.darkWood, 0, -2.3, 0, this.tableParts));
    this.base.add(this.tableParts);
    table.s3.add(this.base);
    this.setTheme(table.app?.state?.theme || 'casa');
  }

  // troca o cenário em volta da mesa: casa, taverna, pirata ou floresta
  setTheme(name) {
    if (!THEMES.some(t => t[0] === name)) name = 'casa';
    if (name === this.theme) return;
    const old = this.group;
    if (old) {
      this.t.s3.remove(old);
      const seen = new Set(Object.values(this.mats).concat(Object.values(this.textures)));
      old.traverse(o => {
        if (o.geometry && !seen.has(o.geometry)) o.geometry.dispose();
        for (const m of [].concat(o.material || [])) {
          if (seen.has(m)) continue;
          if (m.map && !seen.has(m.map)) m.map.dispose();
          m.dispose();
        }
      });
    }
    this.theme = name;
    this.group = new THREE.Group();
    this.walls = []; this.flames = []; this.flicker = []; this.hideables = [];
    this.ceiling = null; this.lamp = null; this.lampLight = null; this.rug = null; this.water = null; this.rig = null; this.animate = null;
    const look = { bg: 0x1a120c, fog: [0x1a120c, 160, 420], hemi: [0xffeedd, 0x3b2615, 1.25], sun: [0xffe0b5, 2.4, [-9, 34, 14]], fill: 0.35, exposure: 1.1 };
    const builders = { casa: () => this.buildHouse(), taverna: () => buildTavern(this, look), pirata: () => buildPirate(this, look), floresta: () => buildForest(this, look) };
    builders[name]();
    this.t.s3.add(this.group);
    // luz e céu do cenário
    const t = this.t, s3 = t.s3;
    s3.background = new THREE.Color(look.bg);
    s3.fog = new THREE.Fog(look.fog[0], look.fog[1], look.fog[2]);
    if (t.hemi) { t.hemi.color.set(look.hemi[0]); t.hemi.groundColor.set(look.hemi[1]); t.hemi.intensity = look.hemi[2]; }
    if (t.lamp) { t.lamp.color.set(look.sun[0]); t.lamp.intensity = look.sun[1]; t.lamp.position.set(...look.sun[2]); }
    if (t.fillLight) t.fillLight.intensity = look.fill;
    if (t.renderer) t.renderer.toneMappingExposure = look.exposure;
    if (this.dims) this.layout(this.dims[0], this.dims[1]);
    t.dirty = true;
  }

  buildHouse() {
    const aniso = this.aniso;
    const g = this.group;

    this.mats = {
      wood: std(0x4a2c18, { roughness: 0.7 }),
      darkWood: std(0x2e1a0d, { roughness: 0.65 }),
      trim: std(0x5c3920, { roughness: 0.6 }),
      brass: std(0xc9a14a, { roughness: 0.35, metalness: 0.8 }),
      iron: std(0x2a2a2e, { roughness: 0.5, metalness: 0.6 }),
      steel: std(0xc8ccd4, { roughness: 0.25, metalness: 0.9 }),
      plaster: std(0xd9cdb4, { roughness: 0.95 }),
      dark: new THREE.MeshBasicMaterial({ color: 0x0b0704 }),
    };

    // chão e tapete
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2), new THREE.MeshStandardMaterial({ map: floorTex(aniso), roughness: 0.75 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR;
    g.add(floor);
    this.rug = new THREE.Mesh(new THREE.BoxGeometry(1, 0.15, 1), [this.mats.darkWood, this.mats.darkWood, new THREE.MeshStandardMaterial({ map: rugTex(aniso), roughness: 1 }), this.mats.darkWood, this.mats.darkWood, this.mats.darkWood]);
    this.rug.position.y = FLOOR + 0.08;
    g.add(this.rug);

    // teto com vigas e o lustre em cima da mesa
    this.ceiling = new THREE.Group();
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2), this.mats.plaster);
    ceil.rotation.x = Math.PI / 2; ceil.position.y = CEIL;
    this.ceiling.add(ceil);
    for (let z = -HZ + 12; z < HZ; z += 20) box(HX * 2, 2.2, 2.6, this.mats.darkWood, 0, CEIL - 1.1, z, this.ceiling);
    g.add(this.ceiling);
    this.buildLamp();

    // paredes: cada uma com o que fica encostado nela (some quando a câmera está atrás dela)
    const back = this.wall(0, -HZ, 0, HX * 2);            // em frente ao mestre
    const front = this.wall(0, HZ, Math.PI, HX * 2);       // atrás do mestre
    const right = this.wall(HX, 0, -Math.PI / 2, HZ * 2);
    const left = this.wall(-HX, 0, Math.PI / 2, HZ * 2);

    // atrás do mestre: lareira com quadro e velas, mapa do mundo e porta
    this.fireplace(front, 0);
    this.frame(front, landscapeTex(), 0, 18, 22, 14);
    this.frame(left, worldMapTex(), 2, 10, 26, 18);
    this.door(front, 38);
    this.plant(front, -44, 1.1);
    // em frente ao mestre: estantes dos dois lados da janela e um escudo com espadas
    this.windowAt(back, 0, 16, 20);
    this.bookshelf(back, -22, 1);
    this.bookshelf(back, 22, 2);
    this.shieldAt(back, 0, 27);
    this.plant(back, -48, 0.9);
    this.plant(back, 48, 1.2);
    // lados: janelas, cômoda com lampião, baú e porta
    this.windowAt(right, -22, 14, 18);
    this.windowAt(right, 22, 14, 18);
    this.cabinet(right, 0);
    this.frame(right, landscapeTex(), 0, 16, 12, 9);
    this.chest(left, -22);
    this.door(left, 32);
    this.plant(left, -42, 1);

    // luz quente do lustre e do fogo
    this.lampLight = new THREE.PointLight(0xffd59a, 60, 0, 1);
    this.lampLight.position.set(0, 24, 0);
    g.add(this.lampLight);

  }

  // ---------- montagem ----------
  // parede com a parte de cima (papel de parede) e a de baixo (lambri); opts troca as texturas
  wall(x, z, rot, len, opts = {}) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z); grp.rotation.y = rot;
    const hh = CEIL - FLOOR, wainH = opts.wainH || 15;
    const wp = (opts.upper || this.textures.wallpaper).clone(); wp.needsUpdate = true; wp.repeat.set(len / (opts.upperSize || 16), (hh - wainH) / (opts.upperSize || 16));
    const upper = new THREE.Mesh(new THREE.PlaneGeometry(len, hh - wainH), new THREE.MeshStandardMaterial({ map: wp, roughness: 0.9 }));
    upper.position.set(0, FLOOR + wainH + (hh - wainH) / 2, 0);
    grp.add(upper);
    const pn = (opts.lower || this.textures.panel).clone(); pn.needsUpdate = true; pn.repeat.set(len / (opts.lowerSize || 12), opts.lowerSize ? wainH / opts.lowerSize : 1);
    const wain = new THREE.Mesh(new THREE.PlaneGeometry(len, wainH), new THREE.MeshStandardMaterial({ map: pn, roughness: 0.7 }));
    wain.position.set(0, FLOOR + wainH / 2, 0.25);
    grp.add(wain);
    box(len, 0.8, 0.8, this.mats.trim, 0, FLOOR + wainH, 0.4, grp);        // moldura do lambri
    box(len, 1.6, 0.6, this.mats.darkWood, 0, FLOOR + 0.8, 0.45, grp);      // rodapé
    box(len, 1.4, 1.2, this.mats.trim, 0, CEIL - 0.7, 0.6, grp);            // sanca
    this.group.add(grp);
    const w = { grp, n: new THREE.Vector3(Math.sin(rot), 0, Math.cos(rot)), p: new THREE.Vector3(x, 0, z) };
    this.walls.push(w);
    return grp;
  }

  frame(wall, tex, x, y, w, hh) {
    box(w + 1.6, hh + 1.6, 0.6, this.mats.brass, x, y, 0.35, wall);
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
    pic.position.set(x, y, 0.7);
    wall.add(pic);
  }

  windowAt(wall, x, w, hh) {
    const y = 4 + hh / 2;
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshBasicMaterial({ map: this.textures.sky }));
    sky.position.set(x, y, 0.3); wall.add(sky);
    const f = this.mats.darkWood;
    box(w + 2, 1.2, 1.2, f, x, y + hh / 2 + 0.6, 0.6, wall); box(w + 2, 1.2, 1.2, f, x, y - hh / 2 - 0.6, 0.6, wall);
    box(1.2, hh, 1.2, f, x - w / 2 - 0.6, y, 0.6, wall); box(1.2, hh, 1.2, f, x + w / 2 + 0.6, y, 0.6, wall);
    box(0.5, hh, 0.6, f, x, y, 0.5, wall); box(w, 0.5, 0.6, f, x, y + hh * 0.12, 0.5, wall);
    box(w + 4, 0.8, 2.6, this.mats.trim, x, y - hh / 2 - 1.4, 1.3, wall);                 // peitoril
    // cortinas e varão
    const cm = new THREE.MeshStandardMaterial({ map: this.textures.curtain, roughness: 1 });
    box(3.8, hh + 6, 0.6, cm, x - w / 2 - 2.4, y + 0.5, 1.6, wall);
    box(3.8, hh + 6, 0.6, cm, x + w / 2 + 2.4, y + 0.5, 1.6, wall);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, w + 12, 8), this.mats.brass);
    rod.rotation.z = Math.PI / 2; rod.position.set(x, y + hh / 2 + 3.8, 1.8); wall.add(rod);
  }

  bookshelf(wall, x, seed) {
    const W = 18, H = 30, D = 5, sh = this.mats.darkWood, r = rng(seed * 13);
    box(W, H, 0.5, sh, x, FLOOR + H / 2, 0.3, wall);
    box(0.8, H, D, sh, x - W / 2 + 0.4, FLOOR + H / 2, D / 2, wall); box(0.8, H, D, sh, x + W / 2 - 0.4, FLOOR + H / 2, D / 2, wall);
    box(W + 1, 1, D + 0.6, sh, x, FLOOR + H + 0.5, D / 2, wall);
    const levels = 5, gap = (H - 1.5) / levels;
    const colors = [0x7a1f1f, 0x1f3a5c, 0x2f5a2f, 0x6b4a1a, 0x4a2a5a, 0x8a6a2a, 0x2a2a2a, 0x5c2a14, 0xa08060].map(c => new THREE.Color(c));
    const books = [];
    for (let i = 0; i < levels; i++) {
      const base = FLOOR + 1 + i * gap;
      box(W - 1.6, 0.6, D - 0.4, sh, x, base, D / 2, wall);
      let bx = x - W / 2 + 1.2;
      while (bx < x + W / 2 - 2.2) {
        const bw = 0.6 + r() * 0.8, bh = gap * (0.6 + r() * 0.3), bd = D * (0.6 + r() * 0.25);
        if (r() < 0.08) { bx += 1.2; continue; }
        const lean = r() < 0.06 ? 0.25 : 0;
        books.push({ x: bx + bw / 2, y: base + 0.3 + bh / 2, z: 0.6 + bd / 2, bw, bh, bd, lean, c: colors[Math.floor(r() * colors.length)] });
        bx += bw + 0.05;
      }
    }
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), std(0xffffff, { roughness: 0.75 }), books.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    books.forEach((b, i) => {
      q.setFromEuler(e.set(0, 0, b.lean));
      m.compose(new THREE.Vector3(b.x, b.y, b.z), q, new THREE.Vector3(b.bw, b.bh, b.bd));
      inst.setMatrixAt(i, m); inst.setColorAt(i, b.c);
    });
    wall.add(inst);
  }

  fireplace(wall, x) {
    const st = new THREE.MeshStandardMaterial({ map: this.textures.stone, roughness: 0.95 });
    const W = 26, H = 20, D = 3.5;
    box(8, H, D, st, x - W / 2 + 4, FLOOR + H / 2, D / 2, wall);
    box(8, H, D, st, x + W / 2 - 4, FLOOR + H / 2, D / 2, wall);
    box(W - 16, H - 12, D, st, x, FLOOR + 12 + (H - 12) / 2, D / 2, wall);
    box(W - 16, 12, 0.4, this.mats.dark, x, FLOOR + 6, 0.5, wall);             // fundo da fornalha
    box(W - 16, 0.4, D, this.mats.dark, x, FLOOR + 12, D / 2, wall);
    box(W + 6, 1, 7, st, x, FLOOR + 0.5, 3.5, wall);                            // soleira
    box(W + 4, 1.2, 5, this.mats.wood, x, FLOOR + H + 0.6, 2.5, wall);           // consola
    // chaminé até o teto
    box(W - 4, CEIL - FLOOR - H - 1.2, 2.5, st, x, FLOOR + H + 1.2 + (CEIL - FLOOR - H - 1.2) / 2, 1.25, wall);
    // lenha e fogo
    const logGeo = new THREE.CylinderGeometry(0.7, 0.7, 7, 8);
    for (const [dx, dy, rz] of [[-1, 1.7, 1.45], [1, 1.7, 1.7], [0, 2.9, 1.57]]) {
      const lg = new THREE.Mesh(logGeo, std(0x3a2414)); lg.rotation.z = rz; lg.position.set(x + dx, FLOOR + dy, 2); wall.add(lg);
    }
    const fm = new THREE.SpriteMaterial({ map: this.textures.flame, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
    for (const [dx, s] of [[-1.8, 3.4], [0, 4.6], [1.8, 3.2]]) {
      const sp = new THREE.Sprite(fm.clone()); sp.scale.set(s * 0.6, s, 1); sp.position.set(x + dx, FLOOR + 3.2 + s / 2, 2.4);
      wall.add(sp); this.flames.push({ sp, s, ph: dx * 3 });
    }
    const glow = new THREE.PointLight(0xff8a3a, 25, 60, 1);
    glow.position.set(x, FLOOR + 6, 7);
    wall.add(glow); this.flicker.push(glow);
    // velas e um castiçal na consola
    for (const dx of [-11, -9, 10]) this.candle(wall, x + dx, FLOOR + H + 1.2, 2.6, 1.6 + (dx === -9 ? 0.8 : 0));
  }

  candle(parent, x, y, z, hh = 1.8) {
    box(1.4, 0.3, 1.4, this.mats.brass, x, y + 0.15, z, parent);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, hh, 10), std(0xf1e7cf, { roughness: 0.6 }));
    c.position.set(x, y + 0.3 + hh / 2, z); parent.add(c);
    const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.textures.flame, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    f.scale.set(0.5, 0.9, 1); f.position.set(x, y + 0.3 + hh + 0.4, z); parent.add(f);
    this.flames.push({ sp: f, s: 0.9, ph: x });
  }

  door(wall, x) {
    const W = 13, H = 30;
    const d = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.6), [this.mats.darkWood, this.mats.darkWood, this.mats.darkWood, this.mats.darkWood, new THREE.MeshStandardMaterial({ map: this.textures.door, roughness: 0.7 }), this.mats.darkWood]);
    d.position.set(x, FLOOR + H / 2, 0.4); wall.add(d);
    box(W + 3, 1.4, 1, this.mats.trim, x, FLOOR + H + 0.7, 0.5, wall);
    box(1.4, H, 1, this.mats.trim, x - W / 2 - 0.7, FLOOR + H / 2, 0.5, wall); box(1.4, H, 1, this.mats.trim, x + W / 2 + 0.7, FLOOR + H / 2, 0.5, wall);
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), this.mats.brass); k.position.set(x + W / 2 - 1.8, FLOOR + 14, 1); wall.add(k);
  }

  plant(wall, x, s = 1) {
    const grp = new THREE.Group(); grp.position.set(x, FLOOR, 5); grp.scale.setScalar(s); wall.add(grp);
    const pot = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [2.2, 0], [2.6, 4.5], [3, 5], [2.9, 5.4], [0, 5.4]].map(([a, b]) => new THREE.Vector2(a, b)), 16), std(0xa8562e, { roughness: 0.9 }));
    grp.add(pot);
    const leaf = new THREE.SphereGeometry(1, 10, 8), lm = std(0x2f6b34, { roughness: 0.7 }), lm2 = std(0x3f8a3f, { roughness: 0.7 });
    const r = rng(Math.round(x * 7 + 100));
    for (let i = 0; i < 11; i++) {
      const a = i / 11 * Math.PI * 2 + r() * 0.4, tilt = 0.35 + r() * 0.55, len = 4 + r() * 3.5;
      const l = new THREE.Mesh(leaf, i % 2 ? lm : lm2);
      l.scale.set(0.9, len, 0.25);
      const pivot = new THREE.Group(); pivot.position.y = 5.2; pivot.rotation.set(0, a, 0); grp.add(pivot);
      const arm = new THREE.Group(); arm.rotation.x = tilt; pivot.add(arm);
      l.position.y = len * 0.9; arm.add(l);
    }
  }

  shieldAt(wall, x, y) {
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.6, 32), [this.mats.iron, new THREE.MeshStandardMaterial({ map: shieldTex(), roughness: 0.5, metalness: 0.2 }), this.mats.iron]);
    sh.rotation.x = Math.PI / 2; sh.position.set(x, y, 1.4); wall.add(sh);
    for (const a of [0.75, -0.75]) {
      const sw = new THREE.Group(); sw.position.set(x, y, 0.9); sw.rotation.z = a; wall.add(sw);
      box(0.6, 14, 0.15, this.mats.steel, 0, 3, 0, sw);
      box(3, 0.5, 0.5, this.mats.brass, 0, -4.2, 0, sw);
      box(0.5, 2.6, 0.5, this.mats.darkWood, 0, -5.8, 0, sw);
    }
  }

  cabinet(wall, x) {
    box(14, 13, 5.5, this.mats.wood, x, FLOOR + 6.5, 2.75, wall);
    box(15, 0.8, 6.2, this.mats.darkWood, x, FLOOR + 13.4, 3.1, wall);
    for (const dx of [-3.4, 3.4]) { box(6.2, 10, 0.3, this.mats.trim, x + dx, FLOOR + 6.8, 5.6, wall); box(0.4, 0.4, 0.6, this.mats.brass, x + dx + (dx < 0 ? 2.4 : -2.4), FLOOR + 7, 5.9, wall); }
    // lampião
    const lx = x - 3, ly = FLOOR + 13.8;
    box(2.4, 0.4, 2.4, this.mats.iron, lx, ly + 0.2, 3, wall);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 2.6, 12), new THREE.MeshStandardMaterial({ color: 0xffd28a, emissive: 0xffa040, emissiveIntensity: 1.2, transparent: true, opacity: 0.8 }));
    glass.position.set(lx, ly + 1.7, 3); wall.add(glass);
    box(2.4, 0.4, 2.4, this.mats.iron, lx, ly + 3.2, 3, wall);
    const hd = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.12, 6, 12, Math.PI), this.mats.iron); hd.position.set(lx, ly + 3.4, 3); wall.add(hd);
    const pl = new THREE.PointLight(0xffb060, 10, 30, 1); pl.position.set(lx, ly + 2, 4); wall.add(pl); this.flicker.push(pl);
    // livros empilhados e um crânio de enfeite
    box(3.4, 0.7, 2.4, std(0x5c2a14), x + 3.4, ly + 0.35, 3, wall); box(3, 0.6, 2.2, std(0x1f3a5c), x + 3.5, ly + 1, 3, wall);
    const sk = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 10), std(0xe8dfc8, { roughness: 0.6 })); sk.scale.set(1, 0.9, 1.15); sk.position.set(x + 3.4, ly + 2.1, 3); wall.add(sk);
  }

  chest(wall, x) {
    const grp = new THREE.Group(); grp.position.set(x, FLOOR, 4.5); wall.add(grp);
    box(11, 5, 6.5, this.mats.wood, 0, 2.5, 0, grp);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 3.25, 11, 16, 1, false, 0, Math.PI), this.mats.wood);
    lid.rotation.z = Math.PI / 2; lid.position.y = 5;      // eixo deitado ao longo do baú, metade de cima
    grp.add(lid);
    for (const dx of [-4, 0, 4]) {
      box(0.7, 5.1, 6.7, this.mats.brass, dx, 2.5, 0, grp);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.35, 0.7, 16, 1, true, 0, Math.PI), this.mats.brass);
      band.position.set(dx, 5, 0); band.rotation.z = Math.PI / 2; grp.add(band);
    }
    box(1.4, 1.6, 0.4, this.mats.brass, 0, 4.4, 3.35, grp);
  }

  buildLamp() {
    const g = new THREE.Group();
    const y0 = 25.5;
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, CEIL - y0 - 2, 6), this.mats.iron);
    cord.position.y = y0 + 2 + (CEIL - y0 - 2) / 2; g.add(cord);
    const shadeOut = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 4.2, 3, 32, 1, true), std(0x23402e, { roughness: 0.4, metalness: 0.3, side: THREE.FrontSide }));
    shadeOut.position.y = y0 + 1.2; g.add(shadeOut);
    const shadeIn = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 4.15, 2.95, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe9b8, side: THREE.BackSide }));
    shadeIn.position.y = y0 + 1.2; g.add(shadeIn);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.15, 6, 32), this.mats.brass); rim.rotation.x = Math.PI / 2; rim.position.y = y0 - 0.3; g.add(rim);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff3d0 }));
    bulb.position.y = y0 + 0.4; g.add(bulb);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.1, 0.8, 16), this.mats.brass); cap.position.y = y0 + 3.1; g.add(cap);
    this.lamp = g; this.lampY = y0;
    this.ceiling.add(g);
  }

  // cadeira de madeira com almofada na cor do jogador (frente virada para -z)
  makeChair(color) {
    const grp = new THREE.Group(), w = this.mats.wood;
    box(7, 0.8, 6.5, w, 0, -5, 0, grp);
    const cushion = box(6.4, 0.8, 5.8, std(color, { roughness: 0.95 }), 0, -4.25, -0.1, grp);
    for (const [x, z] of [[-3, -2.8], [3, -2.8], [-3, 2.8], [3, 2.8]]) box(0.7, 6.6, 0.7, w, x, -8.7, z, grp);
    for (const x of [-3, 3]) box(0.75, 10.5, 0.75, w, x, 0.2, 2.9, grp);
    box(6.4, 1.2, 0.45, w, 0, 4.6, 2.95, grp);
    box(6.2, 0.8, 0.4, w, 0, 1.8, 2.95, grp);
    box(1.6, 3, 0.35, w, 0, 3.1, 2.95, grp);
    return { grp, cushion };
  }

  // ---------- atualização ----------
  layout(tw, td) {
    this.dims = [tw, td];
    if (this.rug) this.rug.scale.set(tw + 26, 1, td + 26);
    const lx = tw / 2 - 2.6, lz = td / 2 - 2.6;
    [[-lx, -lz], [lx, -lz], [lx, lz], [-lx, lz]].forEach(([x, z], i) => this.legs[i].position.set(x, FLOOR, z));
    const [a, b, c, d] = this.aprons;
    a.scale.set(tw - 5.2, 1, 1); a.position.set(0, -2.3, -lz);
    b.scale.set(tw - 5.2, 1, 1); b.position.set(0, -2.3, lz);
    c.scale.set(1, 1, 1); c.rotation.y = Math.PI / 2; c.scale.set(td - 5.2, 1, 1); c.position.set(-lx, -2.3, 0);
    d.rotation.y = Math.PI / 2; d.scale.set(td - 5.2, 1, 1); d.position.set(lx, -2.3, 0);
    this.t.dirty = true;
  }

  // uma cadeira para cada pessoa com lugar (a cor da almofada é a do jogador)
  syncChairs(players) {
    const seen = new Set();
    for (const p of players) {
      if (!Number.isInteger(p.seat)) continue;
      seen.add(p.id);
      let ch = this.chairs.get(p.id);
      if (!ch) { ch = this.makeChair(p.color); this.base.add(ch.grp); this.chairs.set(p.id, ch); }
      ch.cushion.material.color.set(p.color);
      const edge = this.t.seatPoint(seatYaw(p.seat), 0);
      const n = { x: Math.sin(edge.edgeYaw), z: Math.cos(edge.edgeYaw) };
      ch.grp.position.set(edge.x + n.x * 5.2, 0, edge.z + n.z * 5.2);
      ch.grp.rotation.y = edge.edgeYaw;
    }
    for (const [id, ch] of this.chairs) {
      if (seen.has(id)) continue;
      this.base.remove(ch.grp); ch.cushion.material.dispose();
      this.chairs.delete(id);
    }
  }

  // o que fica entre a câmera e a mesa some (parede de trás, teto visto de cima, lustre olhando de cima)
  beforeDraw(camera, cam) {
    const cp = camera.position;
    for (const w of this.walls) {
      const inFront = (cp.x - w.p.x) * w.n.x + (cp.z - w.p.z) * w.n.z > 0.5;
      w.grp.visible = inFront;
    }
    if (this.ceiling) this.ceiling.visible = cp.y < CEIL - 0.5;
    if (this.lamp) this.lamp.visible = cam.pitch < 1.12 && cp.y < this.lampY + 1.5;
    if (this.rig) this.rig.visible = cam.pitch < 1.15;
    // árvores e coisas altas entre a câmera e a mesa somem
    if (this.hideables.length) {
      const tx = cam.tx, tz = cam.tz, dx = cp.x - tx, dz = cp.z - tz, len2 = dx * dx + dz * dz || 1;
      for (const o of this.hideables) {
        const px = o.x - tx, pz = o.z - tz;
        const k = (px * dx + pz * dz) / len2;
        let vis = true;
        if (k > 0 && k < 1.05) {
          const qx = px - dx * k, qz = pz - dz * k;
          vis = qx * qx + qz * qz > (o.r + 1.5) * (o.r + 1.5);
        }
        o.obj.visible = vis;
      }
    }
  }

  // fogo e velas tremulando (só na qualidade alta, poucas vezes por segundo)
  tick(now, quality) {
    const lively = quality && quality.level === 'alta';
    for (const l of this.flicker) l.visible = quality.level !== 'baixa';
    if (this.lampLight) this.lampLight.visible = quality.level !== 'baixa';
    if (!lively || now - this.lastTick < 110) return false;
    this.lastTick = now;
    const t = now / 1000;
    if (this.water) { this.water.offset.x = (t * 0.004) % 1; this.water.offset.y = (t * 0.007) % 1; }
    if (this.animate) this.animate(t);
    for (const f of this.flames) {
      const k = 1 + Math.sin(t * 9 + f.ph) * 0.08 + Math.sin(t * 23 + f.ph * 2) * 0.05;
      f.sp.scale.y = f.s * k;
    }
    for (const l of this.flicker) l.intensity = (l.userData.base ??= l.intensity) * (0.85 + Math.sin(t * 11 + l.position.x) * 0.1 + Math.random() * 0.08);
    return true;
  }
}
