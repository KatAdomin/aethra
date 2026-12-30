// Gera as imagens do catálogo (client/assets/cosmetics/*.webp): cada uma é um quadro da demonstração dentro do próprio jogo.
// Uso, com o servidor ligado e o Playwright instalado:  node tools/capturas.mjs [endereço] [parte do nome do item]
import fs from 'node:fs'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), [url = 'http://localhost:8090/client/', only = ''] = process.argv.slice(2), SIZE = 224, OUT = new URL('../client/assets/cosmetics/', import.meta.url);
/** Surgimentos e eliminações da Formação: o instante de cada um, em segundos do efeito. */
const A = [45, 30, 25, 45, 45, 45, 25, 70, 80, 70, 45, 42, 70, 45, 64, 70, 45, 70, 42, 70, 45, 45, 63, 25, 45, 70, 66, 45, 75, 45, 25, 75, 70, 50, 60, 45, 45, 45, 70, 75, 70], F = [70, 10, 25, 65, 30, 25, 42, 40, 30, 40, 45, 30, 60, 38, 40, 50, 75, 50, 24, 60, 55, 40, 35, 25, 60, 50, 42, 40, 45, 50, 15, 30, 50, 42, 42, 66, 50, 50, 55, 35, 50];
const two = n => String(n + 1).padStart(2, '0'), FORM = Object.fromEntries([...A.map((t, n) => [`arrival.m${two(n)}`, [`character${two(n)}`, 0.35 + t / 100, 1.12, 0.52]]), ...F.map((t, n) => [`finish.m${two(n)}`, [`character${two(n)}`, 0.95 + t / 100, 1.35, 0.5, 0.64]])]);
/** item: [personagem, segundo da demonstração, aproximação, altura do centro, centro na largura] */
const SHOTS = {
  ...FORM,
  'trail.sole': ['character04', 0.1, 1.15], 'trail.light': ['character01', 0.1, 1.15], 'trail.paw': ['character03', 0.1, 1.15], 'trail.flower': ['character10', 0.1, 1.15], 'trail.eye': ['character40', 0.1, 1.15],
  'arrival.pillar': ['character02', 0.62], 'arrival.seal': ['character03', 1.05, 1.25, 0.68], 'arrival.whirl': ['character07', 1.0], 'arrival.shadow': ['character40', 0.95, 1.05, 0.52],
  'finish.shards': ['character06', 1.07, 1.3], 'finish.cross': ['character05', 1.16, 1.3], 'finish.implode': ['character01', 1.4, 1.2], 'finish.devour': ['character40', 1.22, 1.15],
  'intro.stretch': ['character04', 1.0, 1.25, 0.5], 'intro.combo': ['character02', 1.02, 1.25, 0.5], 'intro.leap': ['character07', 0.56, 1.1, 0.45], 'gesture.wave': ['character10', 0.74, 1.3, 0.52], 'gesture.bow': ['character05', 1.0, 1.3, 0.56], 'gesture.dance': ['character08', 0.72, 1.2, 0.52], 'gesture.call': ['character06', 0.62, 1.3, 0.54], 'gesture.swallow': ['character40', 0.95, 1.45, 0.42],
};
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await (await b.newContext({ viewport: { width: 640, height: 640 } })).newPage();
p.on('pageerror', e => { console.error(e.message); process.exitCode = 1; }); await p.goto(url); await p.waitForFunction(() => window.arena?.lobby.shown, null, { timeout: 60000 });
await p.evaluate(async () => { arena.loop = () => {}; await new Promise(r => setTimeout(r, 300)); const { RIGS } = await import(new URL('src/showroom.js', location.href)), s = arena.showroom; s.company = false; s.rig = RIGS.wide; s.pad = { l: 0, r: 0, t: 0, b: 0 }; s.lookOf = () => ({}); });
for (const [id, [hero, t, zoom = 1, cy = 0.5, cx = 0.5]] of Object.entries(SHOTS)) if (id.includes(only)) {
  const data = await p.evaluate(async ({ id, hero, t, zoom, cy, cx, SIZE }) => {
    const s = arena.showroom, step = n => { for (let i = 0; i < n; i++) s.update(1 / 60, 640, 640); }, slot = id.split('.')[0]; s.stopTrial(); await s.show(hero); step(150); s.preview(slot, id); if (slot === 'finish') await new Promise(r => setTimeout(r, 500)); step(Math.round(t * 60));
    if (slot === 'trail') {                                          // três passos parados, vistos de cima, sem o personagem na frente
      const { makeTrail } = await import(new URL('src/cosmetics/index.js', location.href)); s.stopTrial(); s.fx.clear(); const T = makeTrail(s.fx, id, hero), spots = [[0, 0], [-0.13, -0.3], [0.13, 0], [-0.13, 0.3]];
      spots.forEach(([x, z], i) => T.update(0, { ch: { anim: { phase: i * Math.PI + 0.1 }, root: { rotation: { y: Math.PI } }, boneWorld: (_, o) => o.set(x, 0, z) }, p: { x, y: 0, z }, on: true, ground: true }));
      s.ch.root.visible = false; s.camera.clearViewOffset(); s.camera.position.set(0, 1.75, 0.72); s.camera.lookAt(0, 0, -0.03);
    }
    s.render();
    const c = document.createElement('canvas'), q = s.r.domElement, w = q.width / zoom; c.width = c.height = SIZE; const y = Math.min(q.height - w, Math.max(0, q.height * cy - w / 2)); c.getContext('2d').drawImage(q, Math.min(q.width - w, Math.max(0, q.width * cx - w / 2)), y, w, w, 0, 0, SIZE, SIZE); return c.toDataURL('image/webp', 0.86);
  }, { id, hero, t, zoom, cy, cx, SIZE }); fs.writeFileSync(new URL(`${id}.webp`, OUT), Buffer.from(data.split(',')[1], 'base64')); console.log(id);
}
await b.close();
