// Aquecimento da partida: baixa os modelos de quem está na sala e desenha uma vez, escondido, cada tipo de efeito.
// A placa de vídeo prepara um material só quando ele aparece pela primeira vez; feito aqui, isso não trava o primeiro golpe da luta.
import { CHARACTERS } from '../../shared/characters/index.js'; import { loadCharacter } from './character.js'; import { SIGNATURES } from './effects/index.js'; import { themeOf, extra } from './effects/skins.js'; import * as THREE from '../lib/three.module.min.js';
const FAR = -60, KINDS = { character01: ['pull'], character04: ['nail'] };   // abaixo do mapa: ninguém vê
const breath = () => new Promise(r => setTimeout(r, 0)), quiet = f => { try { return f(); } catch { return null; } };   // um efeito que depende de algo que ainda não existe só fica para a hora
/** say(texto): o que está sendo preparado. Para em `limit` ms: o que faltar aparece na hora em que for usado. */
export async function warmUp(game, say, limit = 6000) {
  const { fx, renderer, scene } = game, end = performance.now() + limit, ok = () => !game.disposed && performance.now() < end, late = new Promise(r => setTimeout(r, limit));
  say?.('Trazendo os personagens'); const inside = [...game.roster.values()]; await Promise.race([late, Promise.all(inside.map(p => loadCharacter(p.hero, p.l?.skin).catch(() => {})))]); await breath();
  say?.('Preparando os golpes'); for (const hero of new Set(inside.map(p => p.hero))) { if (!ok()) break; warmHero(game, hero, [...game.views.values()].find(v => v.hero === hero)?.ch); await breath(); }
  if (game.disposed) return; fx.shake = 0; scene.traverse(o => { for (const m of [].concat(o.material || [])) if (m.map?.image) quiet(() => renderer.initTexture(m.map)); }); quiet(() => game.render());
}
/** Os golpes de um personagem. Também serve para quem entra ou troca no meio da partida. */
export function warmHero(game, hero, ch = null) {
  const { fx, renderer, scene, camera } = game, done = game.warmed ||= new Set(), theme = themeOf(ch?.skin); if (theme && !done.has(theme.id)) { done.add(theme.id); const far = { skin: theme.id, root: { position: new THREE.Vector3(0, FAR, 0), rotation: { y: 0 }, parent: scene } }; quiet(() => extra.cast(fx, theme, far, 4)); quiet(() => extra.hit(fx, theme, far.root.position, true)); if (done.has(hero)) quiet(() => renderer.compile(scene, camera)); } if (done.has(hero)) return; done.add(hero); const eye = camera.position, made = [], def = CHARACTERS[hero]; let id = -1 - done.size * 10; const shake = fx.shake, at = ch?.root.position, y = at?.y; if (at) at.y = FAR;      // quem golpeia também vai para baixo do mapa: há golpes desenhados do corpo até o alvo
  for (let s = 0; s < 5; s++) {
    if (s) { quiet(() => fx.ability(hero, s, 0, FAR, 0, 0, 0, eye, ch)); quiet(() => fx.ability(hero, s, 0, FAR, 0, 1, 1, eye, ch)); }
    const ab = s ? def.abilities[s - 1] : def.primary; if (ab.speed) { const n = id--; quiet(() => fx.shoot(n, hero, s, [0, FAR, 0], [0, 0, 1], false, ch)); made.push(() => fx.endShot(n, [0, FAR, 0], 0)); }
    quiet(() => fx.hit(hero, s, 0, FAR, 0));
  }
  for (const k of KINDS[hero] || Object.keys(SIGNATURES[hero]?.entities || {})) { const e = quiet(() => fx.makeEntity(k, hero, 0, FAR, 0, 0)); if (e) { e.kind = k; made.push(() => fx.endEntity(e)); } }
  quiet(() => renderer.compile(scene, camera)); for (const f of made) quiet(f); fx.shake = shake; if (at) at.y = y;
}
