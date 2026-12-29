// Mede o equilíbrio: partidas só de bots, com equipes sorteadas, em todos os modos e mapas.
//   node tools/balance.mjs run saida.jsonl [segundos=55] [processos=4] [modos,separados]   joga e acrescenta ao arquivo
//   node tools/balance.mjs show saida.jsonl                                                 mostra a tabela
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads'; import { appendFileSync, readFileSync, existsSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
import { Match } from '../shared/sim/match.js'; import { FOR, loadAll } from '../shared/maps/index.js'; import { MODE_IDS } from '../shared/modes/index.js'; import { CHARACTERS, CHARACTER_IDS, displayName } from '../shared/characters/index.js';

function play(seed, mode, map, heroes) {
  const m = new Match({ mode, map, seed, config: { fillWithBots: false } }); heroes.forEach((hero, i) => m.addPlayer({ name: 'b' + i, hero, team: i % 2, bot: true }));
  let g = 0; while (m.phase !== 'ended' && g++ < 60 * 60 * 25) { m.step(); m.takeEvents(); }
  return { mode, map, t: Math.round(g / 60), w: m.phase === 'ended' ? m.winner : -2, s: m.obj.score.map(v => Math.round(v * 10) / 10), p: [...m.players.values()].map(p => [p.hero, p.team, p.stats.kills, p.stats.deaths, p.stats.assists, Math.round(p.stats.damage), Math.round(p.stats.healing), Math.round(p.stats.objective)]) };
}
/** Força de cada personagem descontando aliados e oponentes: regressão logística com um pouco de encolhimento para zero. */
export function strength(games, ids = CHARACTER_IDS, prior = 3) {
  const X = games.filter(g => g.w >= 0).map(g => [g.p.map(p => [ids.indexOf(p[0]), p[1] ? -1 : 1]), g.w === 0 ? 1 : 0]), w = ids.map(() => 0); let side = 0;
  for (let it = 0; it < 400; it++) { const G = w.map(v => -v * prior), H = w.map(() => prior); let gs = 0, hs = 1; for (const [T, y] of X) { let z = side; for (const [i, s] of T) z += w[i] * s; const p = 1 / (1 + Math.exp(-z)), e = y - p, h = p * (1 - p); gs += e; hs += h; for (const [i, s] of T) { G[i] += e * s; H[i] += h; } } side += gs / hs * 0.5; w.forEach((v, i) => { w[i] += G[i] / H[i] * 0.25; }); }
  const avg = w.reduce((a, b) => a + b, 0) / w.length; return { side, of: Object.fromEntries(ids.map((id, i) => [id, 100 / (1 + Math.exp(-(w[i] - avg)))])) };
}
export function table(games) {
  const S = {}, R = strength(games); for (const g of games) for (const [h, t, k, d, a, dmg, heal, obj] of g.p) { const s = S[h] ||= { n: 0, w: 0, k: 0, d: 0, a: 0, dmg: 0, heal: 0, obj: 0, t: 0 }; s.n++; s.w += g.w === t ? 1 : g.w < 0 ? 0.5 : 0; s.k += k; s.d += d; s.a += a; s.dmg += dmg; s.heal += heal; s.obj += obj; s.t += g.t; }
  return { side: R.side, rows: Object.entries(S).map(([id, s]) => ({ id, name: displayName(id), role: CHARACTERS[id].role, n: s.n, win: 100 * s.w / s.n, fit: R.of[id], kd: s.k / Math.max(1, s.d), k: s.k / s.n, d: s.d / s.n, dpm: s.dmg / s.t * 60, hpm: s.heal / s.t * 60 })).sort((a, b) => b.fit - a.fit) };
}
if (!isMainThread) {
  await loadAll(); const { seed, secs, modes } = workerData, end = Date.now() + secs * 1000; let r = seed >>> 0; const rnd = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; };
  while (Date.now() < end) { const mode = modes[Math.floor(rnd() * modes.length)], L = FOR[mode], pool = [...CHARACTER_IDS], H = []; while (H.length < 8) H.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]); parentPort.postMessage(play(Math.floor(rnd() * 1e9), mode, L[Math.floor(rnd() * L.length)], H)); }
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, file, secs = 55, n = 4, modes] = process.argv.slice(2);
  if (cmd === 'run') { let k = 0; await Promise.all(Array.from({ length: +n }, (_, i) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { seed: Date.now() % 1e9 + i * 7919, secs: +secs, modes: modes ? modes.split(',') : MODE_IDS.filter(m => FOR[m]) } }); w.on('message', g => { k++; appendFileSync(file, JSON.stringify(g) + '\n'); }); w.on('error', no); w.on('exit', ok); }))); console.log(`${k} partidas`); }
  else {
    const G = existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').map(l => JSON.parse(l)) : [], T = table(G); console.log(`${G.length} partidas; vantagem da equipe 1: ${(T.side * 25).toFixed(1)} pontos`);
    for (const r of T.rows) console.log(r.id.slice(-2), r.name.padEnd(12), r.role.slice(0, 3), String(r.n).padStart(4), `vit ${r.win.toFixed(0).padStart(3)}`, `força ${r.fit.toFixed(0).padStart(3)}`, `k ${r.k.toFixed(1).padStart(4)} m ${r.d.toFixed(1).padStart(4)}`, `dano/min ${r.dpm.toFixed(0).padStart(4)} cura/min ${r.hpm.toFixed(0).padStart(4)}`);
    const M = {}; for (const g of G) { const a = M[g.mode] ||= { n: 0, t: 0, tie: 0, w0: 0, maps: {} }; a.n++; a.t += g.t; a.tie += g.w < 0; a.w0 += g.w === 0; const b = a.maps[g.map] ||= [0, 0, 0]; b[0]++; b[1] += g.t; b[2] += g.p.reduce((s, p) => s + p[3], 0); }
    for (const [k, a] of Object.entries(M)) console.log(k.padEnd(12), a.n, `média ${(a.t / a.n / 60).toFixed(1)} min, empates ${(100 * a.tie / a.n).toFixed(0)}%, equipe 1 ${(100 * a.w0 / a.n).toFixed(0)}% |`, Object.entries(a.maps).sort().map(([id, b]) => `${id} ${(b[1] / b[0] / 60).toFixed(1)}min ${(b[2] / b[0]).toFixed(0)}mortes`).join('  '));
  }
}
