// voyage.js — 4.14: navegar de uma ilha a outra SEM tela de carregamento.
// Enquanto o barco navega, o jogo olha para onde ele vai: quando a borda das águas de outra região (o mar aberto
// ou a ilha vizinha) fica perto, essa região começa a ser montada escondida, um pouco a cada quadro. Quando o barco
// cruza a linha, as duas trocam de lugar num quadro só: a posição do barco, da câmera e de tudo o mais é convertida
// para o sistema de coordenadas da nova região (as ilhas continuam com as suas coordenadas de sempre).
// Se a região ainda não estiver pronta quando o barco chegar na linha, o barco espera um instante na linha (o mar
// "segura" o barco). Em aparelhos muito lentos, depois de alguns segundos, usa a transição normal (com tela).
import { createRegionWorld } from './islands.js';
import { ISLANDS } from './data.js';
import { OPEN_SEA, ARCHI, ARCHI_BOUND, regionAt, originOf, toGlobal, toLocal, isArchiRegion } from './content/archipelago.js';

const LOOK = 340; // começa a montar a próxima região quando a linha dela está a menos disso (m), pela proa
const DIRS8 = Array.from({ length: 8 }, (_, i) => [Math.sin(i * Math.PI / 4), Math.cos(i * Math.PI / 4)]);

export class Voyage {
  constructor(game) {
    this.game = game; this.pre = null; this.holdT = 0; this._msgT = -9;
    this.stats = { swaps: 0, holds: 0, fallbacks: 0, prefetches: 0, lastBuildMs: 0, lastSwapMs: 0, maxHold: 0 };
  }
  // A região pode receber este jogador? (as ilhas de nível alto têm "mar revolto")
  canEnter(region) {
    if (region === OPEN_SEA) return { ok: true };
    const g = this.game, I = ISLANDS[region];
    if (!I || !ARCHI[region]) return { ok: false, why: 'Não dá para navegar até lá.' };
    if ((g.progression?.level || 1) < I.minLevel) return { ok: false, why: `Mar revolto! As águas da ${I.name} só se atravessam a partir do nível ${I.minLevel}.` };
    if (I.requiresVisit && !(g.state.visited || []).includes(I.requiresVisit)) return { ok: false, why: `Mar revolto! Antes, conheça a ${ISLANDS[I.requiresVisit].name}.` };
    return { ok: true };
  }
  sailing() { const g = this.game; return !!(g.running && (g.aboard || g.riding) && g.world && isArchiRegion(g.world.id) && !g.player.cinematic); }
  // termina já o que ficou para os quadros seguintes (ex.: chegou uma mensagem do servidor sobre as criaturas)
  flushAfter() { const a = this.after; this.after = null; for (const f of a || []) { try { f(); } catch (e) { console.error(e); } } }
  // ---------------- a cada quadro ----------------
  update(dt) {
    const g = this.game;
    if (this.after?.length) { try { this.after.shift()(); } catch (e) { console.error(e); } }
    if (!this.sailing() || g.busy) { if (this.pre && !g.aboard && !g.riding) this.cancel(); return; }
    const p = g.player, w = g.world, gp = toGlobal(w.id, p.pos.x, p.pos.z);
    const next = this.nextRegion(gp.x, gp.z, w.id, p.vel.x, p.vel.z);
    if (next && next.id !== w.id && (!this.pre || (this.pre.region !== next.id && (next.d < 140 || !this.pre.world)))) this.start(next.id);
    if (this.pre && next?.id === this.pre.region) this.pre.wanted = g.time;
    // mudou de rumo e a região preparada ficou para trás: libera a memória (o iPhone agradece)
    if (this.pre && this.holdT === 0 && g.time - (this.pre.wanted ?? g.time) > 20) this.cancel();
    if (this.pre) {
      const near = next && next.id === this.pre.region ? next.d : 999;
      this.pump(this.holdT > 0 ? 26 : near < 120 ? 12 : g.touch ? 5 : 7);
    }
    if (this.holdT > 0) {
      this.holdT += dt; this.stats.maxHold = Math.max(this.stats.maxHold, this.holdT);
      if (this.holdT > 1.2 && g.time - this._msgT > 6) { this._msgT = g.time; g.ui.toast('O mar segura o barco por um instante… (preparando o caminho)'); }
      if (this.holdT > 8) this.fallback(); // aparelho muito lento: usa a transição normal
    }
  }
  // Para onde o barco está indo: anda pela proa, de 10 em 10 m (até LOOK), até achar a linha de outra região.
  // Parado (ou quase), olha em volta, bem perto (60 m). Região fechada (mar revolto) não é preparada.
  nextRegion(gx, gz, cur, vx, vz) {
    const sp = Math.hypot(vx, vz), moving = sp > 0.5;
    const dirs = moving ? [[vx / sp, vz / sp]] : DIRS8, reach = moving ? LOOK : 60;
    let best = null;
    for (const [ux, uz] of dirs) {
      for (let s = 10; s <= reach && (!best || s < best.d); s += 10) {
        const r = regionAt(gx + ux * s, gz + uz * s, cur);
        if (r === cur) continue;
        if (this.canEnter(r).ok) best = { id: r, d: s };
        break;
      }
    }
    return best;
  }
  // ---------------- montar a próxima região escondida ----------------
  start(region) {
    const g = this.game;
    this.cancel();
    let world;
    try { world = createRegionWorld(g, region); } catch (e) { console.error('Falha ao preparar', region, e); return; }
    world.root.visible = false;
    this.pre = { region, world, it: world.buildSteps(), done: false, ready: false, ms: 0, t0: performance.now(), wanted: g.time };
    this.stats.prefetches++;
  }
  cancel() {
    const P = this.pre; if (!P) return;
    this.pre = null;
    try { P.world.dispose(); } catch (e) { /* já descartada */ }
  }
  pump(ms) {
    const P = this.pre; if (!P || P.done) return;
    const t0 = performance.now();
    try {
      while (performance.now() - t0 < ms) { if (P.it.next().done) { P.done = true; break; } }
    } catch (e) {
      console.error('Falha ao montar a região', P.region, e);
      this.cancel(); return;
    }
    P.ms += performance.now() - t0;
    if (P.done) this.finish(P);
  }
  finish(P) {
    const g = this.game, w = P.world;
    w.poolLights = g.lightPool ? g.lightPool.adopt(w.root) : [];
    g.applyWorldSettings?.(w);
    this.stats.lastBuildMs = Math.round(P.ms);
    // os materiais da região nova são preparados agora, com as mesmas luzes que a cena terá depois da troca
    // (as criaturas de lá também: um modelo de cada tipo, escondido, só durante a preparação)
    const warm = g.enemies?.warmModels?.(P.region, w.root) || [];
    const done = () => { g.enemies?.unwarm?.(warm); if (this.pre === P) P.ready = true; };
    try { g.renderer.compileAsync(w.root, g.cam, g.scene).then(done, done); } catch (e) { done(); }
  }
  // ---------------- a física do barco pergunta antes de cruzar uma linha ----------------
  // Devolve false se o barco não pode estar em (x, z) agora (fica onde estava).
  allowMove(x, z) {
    const g = this.game, w = g.world;
    if (!this.sailing() || g.busy) return true;
    const gp = toGlobal(w.id, x, z);
    if (Math.hypot(gp.x, gp.z) > ARCHI_BOUND) {
      if (g.time - this._msgT > 4) { this._msgT = g.time; g.ui.toast('Além daqui o mar é só névoa e tempestade.'); }
      return false;
    }
    const want = regionAt(gp.x, gp.z, w.id);
    if (want === w.id) { this.holdT = 0; return true; }
    const c = this.canEnter(want);
    if (!c.ok) {
      if (g.time - this._msgT > 4) { this._msgT = g.time; g.ui.toast(c.why, 'red'); }
      return false;
    }
    if (this.pre && this.pre.region === want && this.pre.ready) { this.swap(x, z); return 'swapped'; }
    if (!this.pre || this.pre.region !== want) this.start(want);
    if (this.holdT === 0) { this.holdT = 1e-3; this.stats.holds++; }
    return false;
  }
  // ---------------- a troca (um quadro só) ----------------
  swap(x, z, opts = {}) {
    const g = this.game, P = this.pre, old = g.world, nw = P.world, region = P.region, t0 = performance.now();
    this.lastSwap = { from: old.id, to: region };
    this.pre = null; this.holdT = 0;
    const o0 = originOf(old.id), o1 = originOf(region), dx = o0.x - o1.x, dz = o0.z - o1.z;
    const p = g.player;
    // tudo o que vive nas coordenadas da região muda de sistema
    p.pos.x = x + dx; p.pos.z = z + dz; p.root.position.x = p.pos.x; p.root.position.z = p.pos.z;
    g.camera.shiftOrigin?.(dx, dz);
    g.combat.clearRegion?.(); g.effects.clearAll?.(); g.prof.cancelFishing?.();
    g.ui.setTarget(null); g.ui.bossBar(null);
    g.enemies.clear(); g.npcs.clear(); g.worldEvents.clear();
    const oldTheme = old.theme, oldWater = old.waterMat?.uniforms;
    old.dispose();
    nw.root.visible = true;
    g.world = nw; g.region = region; g.camera.world = nw;
    nw.showMyBoat?.(); // a bordo: o cais da região nova mostra o anel dourado (e o barco amarrado fica escondido)
    g.lightPool?.setSources(nw.poolLights);
    g.far?.setRegion(region);
    g.env?.blendFrom?.(oldTheme, oldWater);
    g.npcs.loadRegion(region);
    // as criaturas (as ilhas ficam a centenas de metros) e o salvamento vêm nos quadros seguintes: a troca fica leve
    g.enemies.region = region;
    this.after = [() => { if (g.world === nw) g.enemies.loadRegion(region); }, () => { if (g.world === nw) g.save.save(); }];
    g.audio.setRegion?.(region, g.env?.night || 0);
    if (ARCHI[region] && !(g.state.visited ||= []).includes(region)) g.state.visited.push(region);
    g.syncWorldState();
    g.net.onRegionChange?.(region, { seamless: true, from: old.id, dx, dz, server: !!opts.server });
    this.stats.swaps++; this.stats.lastSwapMs = Math.round(performance.now() - t0);
    if (ARCHI[region]) g.ui.banner('Águas da', ISLANDS[region].name);
    else g.ui.toast('Mar Aberto: siga as ilhas no horizonte. No meio de tudo gira o Redemoinho.', 'gold');
    g.ui.updateTracker?.();
    g.events.emit('regionChanged', region);
  }
  // Passageiro: o capitão cruzou a linha e o servidor já nos levou junto para a região nova
  serverSwap(m) {
    const g = this.game, region = String(m.region || '');
    if (!g.riding || !isArchiRegion(region) || !g.world || g.world.id === region || !isArchiRegion(g.world.id)) return;
    const p = g.player, P = this.pre;
    if (P && P.region === region && P.ready && !g.busy) { this.swap(p.pos.x, p.pos.z, { server: true }); return; }
    // não deu tempo de preparar: transição normal (com tela), já no lugar certo
    this.cancel(); this.stats.fallbacks++;
    const gp = toGlobal(g.world.id, p.pos.x, p.pos.z), o = toLocal(region, gp.x, gp.z);
    g.loadRegion(region, { x: o.x, z: o.z, f: p.facing }, false, 'sail', { server: true });
  }
  // O servidor não aceitou a passagem (muito raro: as regras são as mesmas dos dois lados): volta para trás da linha
  denied(m) {
    const g = this.game, L = this.lastSwap, p = g.player;
    this.stats.denied = (this.stats.denied || 0) + 1;
    g.ui.toast(m.why || 'O mar não deixou passar.', 'red');
    if (!L || !g.world || g.world.id !== m.region || g.busy) return;
    const gp = toGlobal(g.world.id, p.pos.x, p.pos.z), o = toLocal(L.from, gp.x - Math.sin(p.facing) * 30, gp.z - Math.cos(p.facing) * 30);
    this.lastSwap = null;
    g.loadRegion(L.from, { x: o.x, z: o.z, f: p.facing + Math.PI }, false, 'sail', { server: true });
  }
  // aparelho lento demais para montar a região a tempo: transição normal (com tela), na mesma posição
  async fallback() {
    const g = this.game, p = g.player, w = g.world; this.holdT = 0; this.stats.fallbacks++;
    const gp = toGlobal(w.id, p.pos.x, p.pos.z), want = regionAt(gp.x, gp.z, w.id);
    const pre = this.pre; this.pre = null; if (pre) try { pre.world.dispose(); } catch (e) { /* ok */ }
    // avança um pouco para dentro da região nova, para não voltar na linha
    const o = toLocal(want, gp.x + Math.sin(p.facing) * 6, gp.z + Math.cos(p.facing) * 6);
    await g.loadRegion(want, { x: o.x, z: o.z, f: p.facing }, false, 'sail', { via: 'sail' });
  }
}
