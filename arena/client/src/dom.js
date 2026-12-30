// Peças pequenas de interface usadas pelo lobby e pelas telas da partida.
import { CHARACTERS, CHARACTER_IDS, ROLES, displayName, shortName } from '../../shared/characters/index.js';
import { modelOf } from '../../shared/cosmetics.js'; import { icon } from './icons.js';

export const KEYS = ['Shift', 'E', 'F', 'Q'];
export const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const portrait = (id, skin) => new URL(`../assets/${modelOf(id, skin)}.webp`, import.meta.url).href;
export function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
const comma = n => String(n).replace('.', ',');

/** Fileira para escolher personagem. look(personagem) diz o que cada um está usando; can(personagem), se já foi liberado. block: os bloqueados não respondem. */
export const cards = (sel, look, can = () => true, block) => `<div class="cards" role="radiogroup" aria-label="Personagens">${CHARACTER_IDS.map(id => `<button class="card${can(id) ? '' : ' shut'}" role="radio" aria-checked="${id === sel}" ${block && !can(id) ? 'disabled' : ''} aria-label="${esc(displayName(id))}, ${ROLES[CHARACTERS[id].role]}${can(id) ? '' : ', bloqueado'}" data-h="${id}" style="--c:${CHARACTERS[id].colors.main}"><img src="${portrait(id, look?.(id).skin)}" alt="">${can(id) ? '' : icon('lock')}<span>${esc(shortName(id))}</span><small>${ROLES[CHARACTERS[id].role]}</small></button>`).join('')}</div>`;
export const markCard = (node, id) => node.querySelectorAll('.card').forEach(c => c.setAttribute('aria-checked', c.dataset.h === id));

/** Ficha do personagem: atributos, ataque e habilidades. */
export function kit(id, touch) {
  const d = CHARACTERS[id], how = (b, i) => i ? touch ? (b.ultimate ? 'Suprema' : 'Habilidade') : KEYS[i - 1] + (b.ultimate ? ' · Suprema' : '') : touch ? 'Ataque' : 'Clique';
  const pr = d.primary, pace = pr.clip ? ` · ${pr.clip} tiros · recarga ${comma(pr.reload)} s` : ` · golpe a cada ${comma(pr.interval.toFixed(1))} s`;
  return `<h3>${esc(displayName(id))}</h3><p class="role">${ROLES[d.role]} · ${esc(d.tag)}</p>
    <dl><div><dt>Vida</dt><dd>${d.health}</dd></div><div><dt>Velocidade</dt><dd>${comma(d.speed.toFixed(1))}</dd></div><div><dt>Dificuldade</dt><dd>${'●'.repeat(d.difficulty)}${'○'.repeat(3 - d.difficulty)}</dd></div></dl>
    <ul><li class="perk">${icon(d.passive.icon)}<span><b>${esc(d.passive.name)}</b><em>Passiva</em><i>${esc(d.passive.desc)}</i></span></li>${[d.primary, ...d.abilities].map((b, i) => `<li><button data-d="${i}">${icon(b.icon)}<span><b>${esc(b.name)}</b><em>${how(b, i)}${i && !b.ultimate ? ` · ${comma(b.cooldown)} s` : ''}${i ? '' : pace}</em><i>${esc(b.desc)}</i></span></button></li>`).join('')}</ul>`;
}

export async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* sem permissão: tenta o jeito antigo */ }
  const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* fica false */ } t.remove(); return ok;
}

/** Margens da tela ocupadas pela interface, para a câmera enquadrar o personagem no espaço que sobra.
 *  data-pad: t topo, b base, l esquerda e e direita (viram topo quando a tela está em pé), r direita (vira base), p base e q topo só com a tela em pé. */
export function measure(node, w, h) {
  const pad = { l: 0, r: 0, t: 0, b: 0 }, tall = h > w; if (!node) return pad;
  for (const e of node.querySelectorAll('[data-pad]')) {
    const q = e.getBoundingClientRect(), k = e.dataset.pad; if (!q.width || 'off' in e.dataset) continue;
    if (k === 't' || 'qle'.includes(k) && tall) pad.t = Math.max(pad.t, q.bottom); else if (k === 'l' && !tall) pad.l = Math.max(pad.l, q.right); else if ((k === 'r' || k === 'e') && !tall) pad.r = Math.max(pad.r, w - q.left); else if (k === 'b' || k === 'r' || k === 'p' && tall) pad.b = Math.max(pad.b, h - q.top);
  }
  return pad;
}
