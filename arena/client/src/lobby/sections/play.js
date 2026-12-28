import { $, el, esc } from '../../dom.js';
import { icon } from '../../icons.js';
import { CONFIG } from '../../../../shared/config.js';
import { CATALOG, FOR, mapName } from '../../../../shared/maps/index.js';
import { MODES, MODE_IDS, validMode } from '../../../../shared/modes/index.js';

const ANY = { name: 'Qualquer modo', desc: 'Entra na partida que tiver mais gente. Sem nenhuma aberta, um modo é sorteado.' };
const LIST = ['any', ...MODE_IDS];
export const modeName = id => (validMode(id) ? MODES[id] : ANY).name;
/** Onde a próxima partida acontece, para a tela inicial. */
export const placeName = app => { const id = validMode(app.settings.mode); return id ? mapName(app.mapFor(id) || FOR[id][0]) : 'Mapa conforme o modo'; };
/** Campo de código usado em Jogar e Equipe. */
export const codeForm = code => `<form class="code-form"><label>Código da sala<input name="code" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="000000" value="${esc(code || '')}"></label><button class="btn">Entrar</button><p class="err" role="alert"></p></form>`;
export function bindCode(node, app) {
  $('.code-form', node)?.addEventListener('submit', e => { e.preventDefault(); const c = $('[name=code]', node).value.trim(); if (!/^\d{6}$/.test(c)) { $('.err', node).textContent = 'O código tem 6 números.'; $('[name=code]', node).focus(); return; } app.online('code', c); });
}
export default {
  id: 'play', label: 'Jogar', icon: 'play', title: 'Jogar', rig: 'wide',
  render(app, lobby) {
    const sel = validMode(app.settings.mode) || 'any', n = el(`<div><fieldset class="modes"><legend class="sr">Modo de jogo</legend>${LIST.map(id => `<label><input type="radio" name="mode" value="${id}" ${id === sel ? 'checked' : ''}>${icon(id)}<b>${esc(modeName(id))}</b></label>`).join('')}</fieldset><p class="note about" aria-live="polite"></p><fieldset class="maps"></fieldset>
      ${app.offline ? '' : '<button class="btn main wide" data-a="quick">Partida rápida</button>'}<button class="btn wide ${app.offline ? 'main' : ''}" data-a="bots">Jogar contra bots</button>
      <h4>Treinamento</h4><p class="note">${esc(MODES.training.desc)}</p><button class="btn wide" data-a="train">Treinar</button>
      ${app.offline ? '<p class="note">Esta é a versão de teste, sem servidor. As partidas online funcionam no jogo hospedado.</p>' : `<h4>Sala com código</h4><p class="note">Crie uma sala fechada com o modo e o mapa escolhidos e mande o convite para os amigos, ou entre em uma que já existe.</p><button class="btn wide" data-a="create">Criar sala</button>${codeForm(lobby.code)}`}
      <button class="link" data-a="help">Como jogar</button></div>`);
    const tell = () => { const id = validMode(app.settings.mode), m = id ? MODES[id] : app.offline ? { desc: 'Um modo é sorteado a cada partida.' } : ANY; $('.about', n).textContent = `${m.desc} ${CONFIG.teamSize} contra ${CONFIG.teamSize}.`; };
    // os mapas dependem do modo; o primeiro é o recomendado e vale enquanto ninguém escolhe outro
    const maps = () => {
      const id = validMode(app.settings.mode), f = $('.maps', n), cur = id && (app.mapFor(id) || FOR[id][0]); f.hidden = !id; if (!id) return;
      f.innerHTML = `<legend>Mapa</legend>${FOR[id].map((k, i) => `<label><input type="radio" name="map" value="${i ? k : 'auto'}" ${k === cur ? 'checked' : ''}><img src="assets/maps/${k}.webp" alt=""><b>${esc(mapName(k))}</b></label>`).join('')}<p class="note" aria-live="polite">${esc(CATALOG[cur].desc)}${cur === FOR[id][0] ? ' Recomendado para este modo.' : ''}</p>`;
    }; tell(); maps();
    n.addEventListener('change', e => { if (e.target.name === 'mode') { app.setMode(e.target.value); tell(); maps(); } else if (e.target.name === 'map') { app.setMap(e.target.value); maps(); $('.maps :checked', n).focus(); } });
    n.addEventListener('click', e => { const k = e.target.closest('[data-a]')?.dataset.a; if (k === 'train') app.train(); else if (k === 'bots') app.bots(); else if (k === 'help') app.openHelp(); else if (k) app.online(k); });
    bindCode(n, app); return n;
  },
};
