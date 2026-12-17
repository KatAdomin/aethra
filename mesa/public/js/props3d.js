// Coisas fixas da mesa 3D: a ficha de cada jogador como uma folha de papel na frente do lugar dele
// e o escudo do mestre (biombo) na cabeceira. Tocar numa folha abre a ficha.
import * as THREE from './vendor/three.module.min.js';
import { seatYaw } from './seats.js';

const PAPER_W = 1.9, PAPER_D = 2.5;
const TEX_W = 512, TEX_H = Math.round(TEX_W * PAPER_D / PAPER_W);

function roundRect(g, x, y, w, hh, r) {
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, w, hh, r); else g.rect(x, y, w, hh);
}

// linhas da folha: recursos com barra (vida, mana…), números e textos curtos
function sheetLines(s) {
  const out = [];
  for (const sec of s.sections || []) {
    for (const f of sec.fields || []) {
      if (out.length >= 14) return out;
      if (f.type === 'resource') out.push({ kind: 'bar', label: f.label, value: Number(f.value) || 0, max: Number(f.max) || 0 });
      else if (f.type === 'number') out.push({ kind: 'num', label: f.label, value: String(f.value ?? '') });
      else if (f.type === 'text' && f.value) out.push({ kind: 'txt', label: f.label, value: String(f.value) });
      else if (f.type === 'check' && f.value) out.push({ kind: 'txt', label: f.label, value: '✔' });
    }
  }
  return out;
}

function fit(g, text, max) {
  let t = text;
  while (g.measureText(t).width > max && t.length > 2) t = t.slice(0, -2) + '…';
  return t;
}

function paperCanvas(s, color, img) {
  const c = document.createElement('canvas'); c.width = TEX_W; c.height = TEX_H;
  const g = c.getContext('2d');
  // papel
  const grd = g.createLinearGradient(0, 0, TEX_W, TEX_H);
  grd.addColorStop(0, '#f6eedb'); grd.addColorStop(1, '#e9dcbd');
  g.fillStyle = grd; g.fillRect(0, 0, TEX_W, TEX_H);
  g.strokeStyle = '#b89c6a'; g.lineWidth = 4; g.strokeRect(14, 14, TEX_W - 28, TEX_H - 28);
  g.fillStyle = color; g.fillRect(14, 14, TEX_W - 28, 12);
  // retrato
  const px = 40, py = 48, pr = 58;
  g.save(); g.beginPath(); g.arc(px + pr, py + pr, pr, 0, Math.PI * 2); g.closePath();
  g.fillStyle = '#d8c8a4'; g.fill();
  if (img) {
    g.clip();
    const k = Math.max(pr * 2 / img.width, pr * 2 / img.height);
    g.drawImage(img, px + pr - img.width * k / 2, py + pr - img.height * k / 2, img.width * k, img.height * k);
  } else {
    g.fillStyle = '#6b5434'; g.font = 'bold 50px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText((s.name || '?').trim().slice(0, 1).toUpperCase(), px + pr, py + pr + 2);
  }
  g.restore();
  g.strokeStyle = color; g.lineWidth = 5; g.beginPath(); g.arc(px + pr, py + pr, pr, 0, Math.PI * 2); g.stroke();
  // nome
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#2b1d10'; g.font = 'bold 40px Georgia, serif';
  g.fillText(fit(g, s.name || 'Sem nome', TEX_W - 200), 176, 100);
  g.fillStyle = '#7a6444'; g.font = 'italic 24px Georgia, serif';
  g.fillText(fit(g, s.system || 'Ficha personalizada', TEX_W - 200), 178, 136);
  g.strokeStyle = '#b89c6a'; g.lineWidth = 2; g.beginPath(); g.moveTo(36, 186); g.lineTo(TEX_W - 36, 186); g.stroke();
  // campos
  let y = 226;
  const lines = sheetLines(s);
  for (const l of lines) {
    if (y > TEX_H - 40) break;
    g.font = '24px Georgia, serif'; g.fillStyle = '#4a3820';
    g.fillText(fit(g, l.label, 230), 40, y);
    if (l.kind === 'bar') {
      const bx = 280, bw = TEX_W - 320, k = l.max > 0 ? Math.max(0, Math.min(1, l.value / l.max)) : 0;
      roundRect(g, bx, y - 22, bw, 26, 8); g.fillStyle = '#d9c9a5'; g.fill();
      if (k > 0) { roundRect(g, bx, y - 22, bw * k, 26, 8); g.fillStyle = k > 0.5 ? '#3f8f4f' : k > 0.25 ? '#c79a2a' : '#b23b2e'; g.fill(); }
      g.fillStyle = '#fff'; g.font = 'bold 20px system-ui, sans-serif'; g.textAlign = 'center';
      g.fillText(`${l.value}/${l.max}`, bx + bw / 2, y - 2); g.textAlign = 'left';
    } else {
      g.font = 'bold 26px Georgia, serif'; g.fillStyle = '#2b1d10'; g.textAlign = 'right';
      g.fillText(fit(g, l.value, 200), TEX_W - 40, y); g.textAlign = 'left';
    }
    g.strokeStyle = '#d6c6a0'; g.lineWidth = 1; g.beginPath(); g.moveTo(40, y + 12); g.lineTo(TEX_W - 40, y + 12); g.stroke();
    y += 44;
  }
  if (!lines.length) { g.fillStyle = '#9a8460'; g.font = 'italic 24px Georgia, serif'; g.fillText('Toque para abrir a ficha', 40, y); }
  return c;
}

// arte do escudo: por fora (o que os jogadores veem) e por dentro (o lado do mestre)
function screenCanvas(inside, label) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  if (inside) {
    g.fillStyle = '#efe3c6'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#a88a55'; g.lineWidth = 3; g.strokeRect(8, 8, 240, 240);
    g.fillStyle = '#5a4428'; g.font = 'bold 20px Georgia, serif'; g.textAlign = 'center';
    g.fillText(label, 128, 40);
    g.font = '15px Georgia, serif'; g.textAlign = 'left';
    ['Fácil ........ 10', 'Médio ........ 15', 'Difícil ...... 20', 'Muito difícil 25', '', 'Iniciativa: 1d20', 'Descanso: ½ vida'].forEach((t, i) => g.fillText(t, 26, 78 + i * 24));
    return c;
  }
  const grd = g.createRadialGradient(128, 110, 20, 128, 128, 180);
  grd.addColorStop(0, '#5a1f1a'); grd.addColorStop(1, '#2a0d0b');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#d6ad52'; g.lineWidth = 6; g.strokeRect(10, 10, 236, 236);
  g.lineWidth = 2; g.strokeRect(20, 20, 216, 216);
  // d20 estilizado
  g.save(); g.translate(128, 118); g.strokeStyle = '#e8c46a'; g.lineWidth = 4;
  g.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 56, Math.sin(a) * 56); } g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(0, -56); g.lineTo(-48, 28); g.lineTo(48, 28); g.closePath(); g.stroke();
  g.fillStyle = '#e8c46a'; g.font = 'bold 30px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('20', 0, 6);
  g.restore();
  g.fillStyle = '#e8c46a'; g.font = 'bold 22px Georgia, serif'; g.textAlign = 'center';
  g.fillText(label, 128, 218);
  return c;
}

function tex(canvas, aniso) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

export class Props3D {
  constructor(table) {
    this.t = table;
    this.papers = new Map();     // ficha -> folha
    this.imgs = new Map();       // url -> imagem carregada (ou null enquanto carrega)
    this.screen = null;
    this.edgeMat = new THREE.MeshStandardMaterial({ color: 0xe6dbc2, roughness: 0.95 });
    this.paperGeo = new THREE.BoxGeometry(PAPER_W, 0.02, PAPER_D);
  }

  sync() {
    const t = this.t, st = t.app.state;
    if (!st) return;
    const seatOf = new Map(st.players.filter(p => Number.isInteger(p.seat)).map(p => [p.id, p]));
    const seen = new Set();
    const per = new Map();
    for (const s of st.sheets) {
      const p = s.ownerId && seatOf.get(s.ownerId);
      if (!p || p.id === st.masterId) continue;
      const i = per.get(p.id) || 0; per.set(p.id, i + 1);
      if (i >= 3) continue;
      seen.add(s.id);
      this.paper(s, p, i);
    }
    for (const id of [...this.papers.keys()]) if (!seen.has(id)) this.removePaper(id);
    this.syncScreen(st, seatOf.get(st.masterId));
  }

  paper(s, p, i) {
    const t = this.t;
    const img = s.portrait ? this.image(s.portrait) : null;
    const key = JSON.stringify([s.name, s.system, s.portrait, !!img, p.color, p.seat, i, t.table.w, t.table.d, sheetLines(s)]);
    let pp = this.papers.get(s.id);
    if (pp && pp.key === key) return;
    if (!pp) {
      const top = new THREE.MeshStandardMaterial({ roughness: 0.92 });
      const mesh = new THREE.Mesh(this.paperGeo, [this.edgeMat, this.edgeMat, top, this.edgeMat, this.edgeMat, this.edgeMat]);
      mesh.castShadow = true; mesh.receiveShadow = true;
      mesh.userData.sheetId = s.id;
      const group = new THREE.Group(); group.add(mesh);
      t.s3.add(group);
      pp = { group, mesh, top };
      this.papers.set(s.id, pp);
    }
    pp.key = key;
    pp.top.map?.dispose();
    pp.top.map = tex(paperCanvas(s, p.color, img), t.aniso);
    pp.top.needsUpdate = true;
    // na frente do tapete do jogador (entre ele e o mapa), do lado direito de quem senta; mais fichas em leque
    const yaw = seatYaw(p.seat);
    const mp = t.seatPoint(yaw, 4.5);
    const edge = t.seatPoint(yaw, 0.1);
    pp.group.position.set(mp.x, 0, mp.z);
    pp.group.rotation.y = edge.edgeYaw;
    pp.mesh.position.set(2.1 - i * 0.55, 0.012 + i * 0.022, -0.1 + i * 0.12);
    pp.mesh.rotation.y = -0.06 + i * 0.1;
    t.dirty = true;
  }

  image(url) {
    if (this.imgs.has(url)) return this.imgs.get(url);
    this.imgs.set(url, null);
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => { this.imgs.set(url, im); this.sync(); };
    im.src = url;
    return null;
  }

  removePaper(id) {
    const pp = this.papers.get(id);
    if (!pp) return;
    this.t.s3.remove(pp.group);
    pp.top.map?.dispose(); pp.top.dispose();
    this.papers.delete(id);
    this.t.dirty = true;
  }

  syncScreen(st, master) {
    const t = this.t;
    const show = st.screen !== false && master && Number.isInteger(master.seat);
    if (!show) { if (this.screen) { this.screen.group.visible = false; t.dirty = true; } return; }
    const mine = st.you === st.masterId;
    if (!this.screen) {
      const outside = new THREE.MeshStandardMaterial({ map: tex(screenCanvas(false, 'Mestre'), t.aniso), roughness: 0.6 });
      const inside = new THREE.MeshStandardMaterial({ map: tex(screenCanvas(true, 'Escudo do mestre'), t.aniso), roughness: 0.9 });
      const edge = new THREE.MeshStandardMaterial({ color: 0x2a0d0b, roughness: 0.6 });
      const geo = new THREE.BoxGeometry(2.3, 1.7, 0.06);
      const group = new THREE.Group();
      // três painéis: o do meio reto, os dos lados dobrados para o mestre
      const panels = [-1, 0, 1].map((k) => {
        const m = new THREE.Mesh(geo, [edge, edge, edge, edge, inside, outside]);
        m.castShadow = true;
        const hinge = new THREE.Group();
        if (k === 0) m.position.set(0, 0.85, 0);
        else {
          hinge.position.set(k * 1.15, 0, 0);
          hinge.rotation.y = -k * 0.55;
          m.position.set(k * 1.15, 0.85, 0);
        }
        hinge.add(m); group.add(hinge);
        m.userData.screen = true;
        return m;
      });
      t.s3.add(group);
      this.screen = { group, panels, mats: [outside, inside, edge] };
    }
    const sc = this.screen;
    sc.group.visible = true;
    // o mestre enxerga através do próprio escudo, para não tapar a mesa
    for (const m of sc.mats) { m.transparent = mine; m.opacity = mine ? 0.12 : 1; m.depthWrite = !mine; m.needsUpdate = true; }
    for (const p of sc.panels) p.castShadow = !mine;
    const yaw = seatYaw(master.seat);
    const at = t.seatPoint(yaw, 3.9);
    const edge = t.seatPoint(yaw, 0.1);
    sc.group.position.set(at.x, 0, at.z);
    sc.group.rotation.y = edge.edgeYaw;
    t.dirty = true;
  }

  // folha de ficha embaixo do dedo (id da ficha) ou null
  pickSheet(ray) {
    const meshes = [...this.papers.values()].map(p => p.mesh);
    const hit = ray.intersectObjects(meshes, false)[0];
    return hit ? hit.object.userData.sheetId : null;
  }
}
