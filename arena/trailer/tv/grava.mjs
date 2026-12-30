// Grava os trechos de jogo do canal de esporte, em 24 quadros por segundo. Uso: node grava.mjs id1,id2
import fs from 'node:fs'; import path from 'node:path'; import { abre, ROOT } from '../../gameplay/comum.mjs'; const L = JSON.parse(fs.readFileSync(new URL('esporte.json', import.meta.url))), N = 52;
for (const id of process.argv[2].split(',')) {
  const c = L.find(c => c.id === id), dir = path.join(ROOT, 'dist/tv/esporte', id), t0 = Date.now(); fs.mkdirSync(dir, { recursive: true }); const { p, fim } = await abre({ w: 1280, h: 720, dpr: 1.5 }); await p.evaluate(c => partida({ gfx: { aa: 2 }, ...c.jogo, sound: 4 }), c); await p.evaluate(n => { corre(n); }, Math.round(c.de * 60)); const cdp = await p.context().newCDPSession(p);
  for (let k = 0; k < N; k++) { await p.evaluate(() => { quadro(1000 / 48, false); quadro(1000 / 48, true); }); const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 95, optimizeForSpeed: true, clip: { x: 0, y: 0, width: 1280, height: 720, scale: 1.5 } }); fs.writeFileSync(path.join(dir, String(k).padStart(4, '0') + '.jpg'), Buffer.from(data, 'base64')); }
  const r = await p.evaluate(() => corre(0)); console.log(id, 'pronto', ((Date.now() - t0) / 1000).toFixed(0) + 's', JSON.stringify(r.log.filter(e => e[1] === 'kill'))); await fim();
}
