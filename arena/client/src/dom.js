// Peças pequenas de interface usadas pelo lobby e pelas telas da partida.
import { CHARACTERS, CHARACTER_IDS, ROLES, displayName, shortName } from '../../shared/characters/index.js';
import { modelOf } from '../../shared/cosmetics.js'; import { icon } from './icons.js';

export const KEYS = ['Shift', 'E', 'F', 'Q'];
export const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const portrait = (id, skin) => { const m = modelOf(id, skin); return globalThis.ARENA_PICS?.[m] || new URL(`../assets/${m}.webp`, import.meta.url).href; };
export function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
const comma = n => String(n).replace('.', ',');

/** Ficha de escolher um personagem. look(personagem) diz o que ele está usando; can(personagem), se já foi liberado. block: os bloqueados não respondem. */
export const card = (id, sel, look, can = () => true, block) => `<button class="card${can(id) ? '' : ' shut'}" role="radio" aria-checked="${id === sel}" ${block && !can(id) ? 'disabled' : ''} aria-label="${esc(displayName(id))}, ${ROLES[CHARACTERS[id].role]}${can(id) ? '' : ', bloqueado'}" data-h="${id}" style="--c:${CHARACTERS[id].colors.main}"><img src="${portrait(id, look?.(id).skin)}" alt="">${can(id) ? '' : icon('lock')}<span>${esc(shortName(id))}</span></button>`;
/** Todos os personagens, para as listas do lobby. */
export const cards = (sel, look, can) => `<div class="cards" role="radiogroup" aria-label="Personagens">${CHARACTER_IDS.map(id => card(id, sel, look, can)).join('')}</div>`;
export const markCard = (node, id) => node.querySelectorAll('.card').forEach(c => c.setAttribute('aria-checked', c.dataset.h === id));

/** Números da plaqueta: [rótulo, ícone, valor]. Dano por segundo e alcance são do ataque básico. */
export function stats(id) {
  const d = CHARACTERS[id], p = d.primary, hit = p.combo ? p.combo.reduce((a, b) => a + b) / p.combo.length : p.damage * (p.count || 1) * (p.burst?.count || 1);
  return [['Vida', 'heart', d.health], ['Dano', 'sword', Math.round(hit / p.interval)], ['Alcance', 'aim', `${Math.round(p.range || p.speed * p.life)} m`], ['Vel.', 'boot', comma(d.speed.toFixed(1))]];
}
/** Nome, papel e atributos. */
export function facts(id) {
  const d = CHARACTERS[id];
  return `<div><h3>${esc(displayName(id))}</h3><p class="role">${ROLES[d.role]} · ${esc(d.tag)}</p></div>
    <dl class="facts"><div><dt>Vida</dt><dd>${d.health}</dd></div><div><dt>Velocidade</dt><dd>${comma(d.speed.toFixed(1))}</dd></div><div><dt>Dificuldade</dt><dd>${'●'.repeat(d.difficulty)}${'○'.repeat(3 - d.difficulty)}</dd></div></dl>`;
}
/** Ficha do personagem: atributos (se head), passiva, ataque e habilidades. */
export function kit(id, touch, head = true) {
  const d = CHARACTERS[id], how = (b, i) => i ? touch ? (b.ultimate ? 'Suprema' : 'Habilidade') : KEYS[i - 1] + (b.ultimate ? ' · Suprema' : '') : touch ? 'Ataque' : 'Clique';
  const pr = d.primary, pace = pr.clip ? ` · ${pr.clip} tiros · recarga ${comma(pr.reload)} s` : ` · golpe a cada ${comma(pr.interval.toFixed(1))} s`;
  return `${head ? facts(id) : ''}
    <ul><li class="perk">${icon(d.passive.icon)}<span><b>${esc(d.passive.name)}</b><em>Passiva</em><i>${esc(d.passive.desc)}</i></span></li>${[d.primary, ...d.abilities].map((b, i) => `<li><button data-d="${i}">${icon(b.icon)}<span><b>${esc(b.name)}</b><em>${how(b, i)}${i && !b.ultimate ? ` · ${comma(b.cooldown)} s` : ''}${i ? '' : pace}</em><i>${esc(b.desc)}</i></span></button></li>`).join('')}</ul>`;
}

export async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* sem permissão: tenta o jeito antigo */ }
  const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* fica false */ } t.remove(); return ok;
}

/** Margens da tela ocupadas pela interface, para a câmera enquadrar o personagem no espaço que sobra.
 *  data-pad: t topo, b base, s lateral esquerda sempre, l esquerda e e direita (viram topo quando a tela está em pé), r direita (vira base), p base e q topo só com a tela em pé, d base, ou direita quando ocupa a altura toda. */
export function measure(node, w, h) {
  const pad = { l: 0, r: 0, t: 0, b: 0 }, tall = h > w; if (!node) return pad;
  for (const e of node.querySelectorAll('[data-pad]')) {
    const q = e.getBoundingClientRect(), at = e.dataset.pad, k = at === 'd' ? q.height > h * 0.7 ? 'r' : 'b' : at; if (!q.width || 'off' in e.dataset) continue;
    if (k === 't' || 'qle'.includes(k) && tall) pad.t = Math.max(pad.t, q.bottom); else if (k === 's' || k === 'l' && !tall) pad.l = Math.max(pad.l, q.right); else if ((k === 'r' || k === 'e') && !tall) pad.r = Math.max(pad.r, w - q.left); else if (k === 'b' || k === 'r' || k === 'p' && tall) pad.b = Math.max(pad.b, h - q.top);
  }
  return pad;
}
