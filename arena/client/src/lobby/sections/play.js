import { $, el, esc } from '../../dom.js';
import { CONFIG } from '../../../../shared/config.js';
import { MAPS } from '../../../../shared/maps/map01.js';

/** Campo de código usado em Jogar e Equipe. */
export const codeForm = code => `<form class="code-form"><label>Código da sala<input name="code" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="000000" value="${esc(code || '')}"></label><button class="btn">Entrar</button><p class="err" role="alert"></p></form>`;
export function bindCode(node, app) {
  $('.code-form', node)?.addEventListener('submit', e => { e.preventDefault(); const c = $('[name=code]', node).value.trim(); if (!/^\d{6}$/.test(c)) { $('.err', node).textContent = 'O código tem 6 números.'; $('[name=code]', node).focus(); return; } app.online('code', c); });
}
export default {
  id: 'play', label: 'Jogar', icon: 'play', title: 'Jogar', rig: 'wide',
  render(app, lobby) {
    const n = el(`<div><article class="mode"><h3>Domínio</h3><p>${CONFIG.teamSize} contra ${CONFIG.teamSize} em ${esc(MAPS.map01.name)}. Controle o altar no centro até marcar ${CONFIG.objective.target} pontos. Bots completam as vagas.</p></article>
      ${app.offline ? '' : '<button class="btn main wide" data-a="quick">Partida rápida</button>'}<button class="btn wide ${app.offline ? 'main' : ''}" data-a="train">Treinar contra bots</button>
      ${app.offline ? '<p class="note">Esta é a versão de teste, sem servidor. As partidas online funcionam no jogo hospedado.</p>' : `<h4>Sala com código</h4><p class="note">Crie uma sala fechada e mande o convite para os amigos, ou entre em uma que já existe.</p><button class="btn wide" data-a="create">Criar sala</button>${codeForm(lobby.code)}`}
      <button class="link" data-a="help">Como jogar</button></div>`);
    n.addEventListener('click', e => { const k = e.target.closest('[data-a]')?.dataset.a; if (k === 'train') app.train(); else if (k === 'help') app.openHelp(); else if (k) app.online(k); });
    bindCode(n, app); return n;
  },
};
