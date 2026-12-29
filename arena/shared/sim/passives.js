// Passivas: cada regra (kind) reage a momentos da partida. Os números e textos ficam em shared/characters/passives.js.
// p.perk guarda o estado: cd (espera), n (contagem), k (0 a 1, para a tela), on (valendo agora), rush (reforço com tempo).
// Todo gancho é opcional: deal e take devolvem o multiplicador do dano causado e do recebido; os outros só reagem.
import { r2 } from '../math.js'; import { flying } from '../physics.js';
import { near, inSphere, away, chest } from './common.js';

export const fresh = () => ({ cd: 0, n: 0, k: 0, on: false, t: 0, rush: null, aura: null, haste: 1, speed: 1, power: 1, foe: 0, top: 0, mendAt: 0 });
const show = (m, p) => m.emit('perk', p.id);
/** Entrega o que a passiva dá (ver gives no arquivo dos números). */
function give(m, p, g) {
  const S = p.perk; if (g.t) S.rush = { ...g }; if (g.heal) m.heal(p, p, g.heal); if (g.shield) p.shield = Math.max(p.shield, g.shield); if (g.ult) p.ult = Math.min(100, p.ult + g.ult);
  if (g.refund) for (let i = 1; i < 3; i++) p.cds[i] = Math.max(0, p.cds[i] - g.refund); if (g.fill) m.fill(p); show(m, p);
}
/** Reforço que vem de alguém por perto. Vale por um instante e se renova enquanto a pessoa continuar perto. */
const lend = (a, by, x) => { const o = a.perk.aura; if (o && o.by !== by.id && o.t > 0.3 && (o.speed || 1) > (x.speed || 1)) return; a.perk.aura = { t: 0.25, ...x, by: by.id }; };
const mates = (m, p, r) => near(m, p, r).filter(a => a !== p);
/** Conta acertos do ataque básico. Devolve se este fecha a conta. */
const count = (m, S, n) => { if (m.time - S.t > 4) S.n = 0; S.t = m.time; S.n++; if (S.n >= n) { S.n = 0; return true; } return false; };

export const PASSIVE_KINDS = {
  /** Um gatilho solto: on diz qual. O resto é o que ele dá. */
  spark: {
    fires(m, p, P, S, what) { if (!P.on.includes(what) || S.cd > 0) return; if (P.every) S.cd = P.every; give(m, p, P.gives); },
    step(m, p, P, S) { if (P.on.includes('low') && p.hp < p.def.health * P.below) this.fires(m, p, P, S, 'low'); S.k = S.rush ? S.rush.t / P.gives.t : P.every && !P.secret ? 1 - S.cd / P.every : 0; S.on = !!S.rush || !!P.every && !P.secret && S.cd <= 0; },
  },
  barrier: {
    take(m, p, foe, P, S, x) { if (S.cd > 0 || x.amount < 12) return 1; S.cd = P.every; show(m, p); return 1 - P.cut; },
    step(m, p, P, S) { S.k = 1 - S.cd / P.every; S.on = S.cd <= 0; },
  },
  encore: {
    dealt(m, p, foe, P, S, x) { if (!x.basic || !count(m, S, P.n)) return; show(m, p); m.after(P.delay, () => { if (m.alive(foe) && m.players.has(p.id)) { m.damage(p, foe, P.echo, { perk: true, crit: 1 }); m.emit('hit', p.id, 5, r2(foe.st.x), r2(foe.st.y + 1.1), r2(foe.st.z)); } }); },
    step(m, p, P, S) { if (m.time - S.t > 4) S.n = 0; S.k = S.n / P.n; S.on = S.n === P.n - 1; },
  },
  spite: {
    taken(m, p, foe, P, S, x) { if (S.cd > 0 || x.real < P.from) return; S.cd = P.every; m.damage(p, foe, P.damage, { perk: true, mark: P.mark }); show(m, p); },
    step(m, p, P, S) { S.k = 1 - S.cd / P.every; S.on = S.cd <= 0; },
  },
  savior: {
    step(m, p, P, S) {
      S.k = 1 - S.cd / P.every; S.on = S.cd <= 0; if (S.cd > 0) return;
      const a = mates(m, p, P.reach).find(a => a.hp < a.def.health * P.below && m.time - a.lastHurt < 2); if (a) { S.cd = P.every; a.shield = Math.max(a.shield, P.shield); show(m, a); show(m, p); }
    },
  },
  stubborn: { step(m, p, P, S) { S.on = p.stun > 0 || p.mute > 0 || p.st.root > 0 || p.st.slow > 0; } },          // o corte vale em grit()
  escort: { step(m, p, P, S) { const L = mates(m, p, P.reach); S.n = L.length; S.on = S.n > 0; if (S.on) for (const a of [p, ...L]) lend(a, p, P.aura); } },
  duo: { step(m, p, P, S) { const d = a => (a.st.x - p.st.x) ** 2 + (a.st.z - p.st.z) ** 2, a = mates(m, p, P.reach).sort((a, b) => d(a) - d(b))[0]; S.on = !!a; if (a) { lend(a, p, P.aura); lend(p, p, P.aura); } } },
  nurse: { care(m, p, a, P, S) { const low = a.hp < a.def.health * P.below; if (low) S.t = m.time + 0.6; return low ? P.mult : 1; }, step(m, p, P, S) { S.on = S.t > m.time; } },
  beat: { dealt(m, p, foe, P, S, x) { if (x.basic && count(m, S, P.n)) give(m, p, P.gives); }, step(m, p, P, S) { if (m.time - S.t > 4) S.n = 0; S.k = S.n / P.n; S.on = S.n === P.n - 1; } },
  /** Vale enquanto a vida estiver de um lado da linha. */
  steady: { step(m, p, P, S) { const k = p.hp / p.def.health; S.on = P.when === 'hurt' ? k < P.at : k > P.at; S.haste = S.on && P.gives.haste || 1; S.power = S.on && P.gives.power || 1; } },
  rooted: { step(m, p, P, S, dt) { const still = p.st.ground && !p.cmd.mx && !p.cmd.mz && !(p.st.dashT > 0); S.t = still ? S.t + dt : 0; S.k = Math.min(1, S.t / P.wait); S.on = S.k >= 1; if (S.on) { m.heal(p, p, P.regen * dt, true); if ((S.foe -= dt) <= 0) { S.foe = 0.8; if (p.hp < p.def.health) show(m, p); } } } },
  hunt: { step(m, p, P, S) { S.on = m.enemiesOf(p).some(e => e.hp < e.def.health * P.below && !m.cloaked(e) && Math.hypot(e.st.x - p.st.x, e.st.z - p.st.z) < P.reach); S.speed = S.on ? P.speed : 1; } },
  momentum: { step(m, p, P, S, dt) { const run = Math.hypot(p.cmd.mx, p.cmd.mz) > 0.5 && !(p.stun > 0) && !(p.st.root > 0) && m.time - p.lastHurt > 0.25; S.k = run ? Math.min(1, S.k + dt / P.time) : Math.max(0, S.k - dt * 5); S.on = S.k >= 1; S.speed = 1 + P.speed * S.k; } },
  chef: { pack(m, p, amount, P) { for (const a of mates(m, p, P.reach)) { m.heal(p, a, amount * P.share); show(m, a); } show(m, p); } },
  crowd: { step(m, p, P, S) { S.n = Math.min(P.max, mates(m, p, P.reach).length); S.on = S.n > 0; S.haste = 1 + P.haste * S.n; } },
  repeat: {
    deal(m, p, foe, P, S, x) { if (!x.basic) return 1; if (S.foe !== foe.id || m.time - S.t > 6) { S.foe = foe.id; S.n = 0; } S.t = m.time; S.n++; if (S.n < P.n) return 1; S.n = 0; show(m, p); x.crit = 1; return P.mult; },
    step(m, p, P, S) { if (m.time - S.t > 6) S.n = 0; S.k = S.n / P.n; S.on = S.n === P.n - 1; },
  },
  drop: {
    step(m, p, P, S) {
      const y = p.st.y; if (!p.st.ground) { S.top = S.air ? Math.max(S.top, y) : y; S.air = true; }
      else if (S.air) { S.air = false; if (S.top - y > P.from && S.cd <= 0) { S.cd = P.every; const c = { x: p.st.x, y: y + 0.6, z: p.st.z }; for (const e of inSphere(m, p, c, P.radius)) if (Math.abs(e.st.y - y) < 2.4) m.damage(p, e, P.damage, { perk: true, knock: away(c, e, 5, 4) }); m.emit('perk', p.id, P.radius); } }
      S.k = 1 - S.cd / P.every; S.on = S.cd <= 0;
    },
  },
  lone: { deal(m, p, foe, P, S) { const alone = !mates(m, foe, P.reach).length; if (alone) S.t = m.time + 0.8; return alone ? P.mult : 1; }, step(m, p, P, S) { S.on = S.t > m.time; } },
  sting: {
    taken(m, p, foe, P, S) { if (S.cd > 0 || Math.hypot(foe.st.x - p.st.x, foe.st.y - p.st.y, foe.st.z - p.st.z) > P.reach) return; S.cd = P.every; m.damage(p, foe, 1, { perk: true, poison: P.poison }); show(m, p); },
    step(m, p, P, S) { S.k = 1 - S.cd / P.every; S.on = S.cd <= 0; },
  },
  battery: { step(m, p, P, S, dt) { const calm = m.time - p.lastHurt; S.k = Math.min(1, p.shield / P.max); S.on = calm > P.wait; if (S.on && p.shield < P.max) { if (!S.air) show(m, p); S.air = true; p.shield = Math.min(P.max, p.shield + (P.rate + 9) * dt); } if (!S.on) S.air = false; } },
  family: { take(m, p, foe, P, S) { return 1 - Math.min(P.max, P.cut * S.n); }, step(m, p, P, S) { let n = 0; for (const e of m.entities) if (e.owner === p.id && e.hp > 0) n++; S.n = n; S.on = n > 0; S.k = Math.min(1, n * P.cut / P.max); } },
  sheath: {
    deal(m, p, foe, P, S, x) { if (!x.basic || !S.air) return 1; if (S.foe !== m.tick) { S.foe = m.tick; show(m, p); m.after(0, () => { S.air = false; }); } x.crit = 1; return P.mult; },
    // o golpe sai um pouco depois do botão: a carga fica guardada até acertar ou errar
    step(m, p, P, S) { const idle = -(p.attackT || 0); S.k = S.air ? 1 : Math.min(1, Math.max(0, idle) / P.wait); if (idle >= P.wait) S.air = true; else if (idle > 0.1 && p.comboT > 0) S.air = false; S.on = S.air; },
  },
  clock: { step(m, p, P, S, dt) { if (!S.rush && m.phase === 'play' && (S.t += dt) >= P.every) { S.t = 0; give(m, p, P.gives); } S.k = S.rush ? S.rush.t / P.gives.t : S.t / P.every; S.on = !!S.rush; } },
  sway: { take(m, p, foe, P, S) { return S.on ? 1 - P.cut : 1; }, step(m, p, P, S) { S.on = Math.hypot(p.st.vx, p.st.vz) > 2.5; } },
  gift: { gave(m, p, a, v, P, S) { a.perk.aura = { ...P.aura, by: p.id }; S.t = m.time + 0.6; if (S.cd <= 0) { S.cd = P.every; show(m, a); } }, step(m, p, P, S) { S.on = S.t > m.time; } },
  cashback: { fires(m, p, P, S, what, i) { if (what !== 'use' || m.rng() > P.chance) return; p.cds[i] *= P.back; S.t = m.time + 1.2; show(m, p); }, step(m, p, P, S) { S.on = S.t > m.time; } },
  grudge: {
    fallen(m, p, P) {
      const c = { x: p.st.x, y: p.st.y + 0.8, z: p.st.z }; if (p.st.y < m.cfg.killY + 6) return; m.emit('perk', p.id, P.radius);
      m.after(P.delay, () => { if (!m.players.has(p.id)) return; m.emit('fx', 2, p.id, r2(c.x), r2(c.y), r2(c.z), 1, 0); for (const e of inSphere(m, p, c, P.radius)) if (m.sees({ st: { ...c, y: c.y - 0.8 } }, e)) m.damage(p, e, P.damage, { perk: true, knock: away(c, e, 7, 5) }); });
    },
  },
  collect: { fires(m, p, P, S, what) { if (what !== 'down' || S.n >= P.max) return; S.n++; show(m, p); }, step(m, p, P, S) { S.k = S.n / P.max; S.on = S.n > 0; S.power = 1 + P.power * S.n; } },
  echo: { gave(m, p, a, v, P, S) { if (m.heal(p, p, v * P.share, true)) S.t = m.time + 0.5; }, step(m, p, P, S) { S.on = S.t > m.time; } },
};

const of = p => PASSIVE_KINDS[p.def.passive.kind];
export const perk = {
  /** Avisa a passiva de um momento: use (habilidade i), move, crit, down (derrubou ou ajudou), grief (aliado caiu), land (fim do voo). */
  fires(m, p, what, i) { of(p).fires?.(m, p, p.def.passive, p.perk, what, i); },
  /** Multiplicador do dano, dos dois lados. Veneno, sangramento e dano de outra passiva só levam os reforços, sem acionar nada. */
  mult(m, src, dst, x) {
    const quiet = x.dot || x.perk; let k = src.perk.power * (src.perk.rush?.power || 1) * (src.perk.aura?.power || 1);
    if (!quiet) k *= of(src).deal?.(m, src, dst, src.def.passive, src.perk, x) ?? 1; x.amount *= k;
    return k * (quiet ? 1 : of(dst).take?.(m, dst, src, dst.def.passive, dst.perk, x) ?? 1);
  },
  after(m, src, dst, x) { if (x.dot || x.perk || !x.real) return; of(src).dealt?.(m, src, dst, src.def.passive, src.perk, x); if (x.crit && x.basic) this.fires(m, src, 'crit'); if (m.alive(dst)) of(dst).taken?.(m, dst, src, dst.def.passive, dst.perk, x); },
  care(m, p, a) { return of(p).care?.(m, p, a, p.def.passive, p.perk) ?? 1; },
  gave(m, p, a, v) { of(p).gave?.(m, p, a, v, p.def.passive, p.perk); },
  pack(m, p, amount) { of(p).pack?.(m, p, amount, p.def.passive, p.perk); },
  /** Alguém caiu: quem ajudou, os companheiros por perto e o próprio. */
  death(m, p, helpers) {
    for (const h of helpers) if (m.alive(h)) this.fires(m, h, 'down');
    for (const a of m.alliesOf(p)) if (a !== p && a.def.passive.on?.includes('grief') && Math.hypot(a.st.x - p.st.x, a.st.z - p.st.z) < a.def.passive.reach) this.fires(m, a, 'grief');
    of(p).fallen?.(m, p, p.def.passive, p.perk);
  },
  step(m, p, dt) {
    const S = p.perk; S.cd = Math.max(0, S.cd - dt); if (S.rush && (S.rush.t -= dt) <= 0) S.rush = null; if (S.aura && (S.aura.t -= dt) <= 0) S.aura = null;
    const up = flying(p.st, p.def); if (S.up && !up) this.fires(m, p, 'land'); S.up = up;
    of(p).step?.(m, p, p.def.passive, S, dt);
  },
  speed: p => p.perk.speed * (p.perk.rush?.speed || 1) * (p.perk.aura?.speed || 1),
  haste: p => p.perk.haste * (p.perk.rush?.haste || 1),
  /** Quanto dos efeitos de controle pega nesta pessoa. */
  grit: p => p.def.passive.grit ?? 1,
};
