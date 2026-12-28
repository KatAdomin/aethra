// Peças de amizade e equipe usadas em mais de um lugar do lobby: linha de pessoa, ações e avisos.
// Aqui nada é inventado: tudo vem de `link.social`, que o servidor envia a cada mudança.
import { esc } from '../dom.js';
import { avatar } from '../cosmetics/badges.js';
import { toast } from '../toast.js';
import { CHARACTERS, displayName } from '../../../shared/characters/index.js';
import { CONFIG } from '../../../shared/config.js';

const AT = { lobby: 'No lobby', train: 'Treinando', playing: 'Em partida', off: 'Offline' };
export function ago(t) {
  const m = Math.floor((Date.now() - t) / 60000); if (m < 1) return 'agora há pouco'; if (m < 60) return `há ${m} min`; const h = Math.floor(m / 60); if (h < 24) return `há ${h} h`; const d = Math.floor(h / 24); return d === 1 ? 'ontem' : d < 30 ? `há ${d} dias` : new Date(t).toLocaleDateString('pt-BR');
}
export const status = p => p.at === 'off' && p.seen ? `Offline, ${ago(p.seen)}` : AT[p.at];
export const button = (label, act, data = {}, cls = '') => `<button class="btn sm ${cls}" data-act="${act}" ${Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')} data-f="${esc(act + Object.values(data).join())}">${label}</button>`;
/** Linha com ícone, nome, situação e botões. Tocar no nome abre o perfil (tratado no lobby). */
export const person = (p, { sub, acts = '', more = '', tag = 'li' } = {}) => `<${tag} class="pal" data-at="${p.at || ''}" style="--c:${CHARACTERS[p.hero]?.colors.main || '#6fd3ff'}"><${p.id ? `button class="id" data-who="${p.id}" data-f="who${p.id}" title="Ver perfil"` : 'div class="id"'}>${avatar(p)}<span><b>${esc(p.name)}</b><small>${sub ?? (p.at ? `<i></i>${status(p)}` : esc(displayName(p.hero)))}</small></span></${p.id ? 'button' : 'div'}><div class="acts">${acts}</div>${more}</${tag}>`;

/** Troca o conteúdo sem perder o foco do teclado nem redesenhar à toa. */
export function swap(node, html) { if (node.drawn === html) return; node.drawn = html; const f = node.contains(document.activeElement) ? document.activeElement.dataset.f : null; node.innerHTML = html; if (f) node.querySelector(`[data-f="${CSS.escape(f)}"]`)?.focus({ preventScroll: true }); }

/** Equipe com mais alguém dentro (sozinho não conta). */
export const crew = app => { const p = app.link.social?.party; return p?.members.length > 1 ? p : null; };
export const isFull = p => p?.members.length >= CONFIG.teamSize;
export const leads = app => { const p = crew(app); return !p || p.lead === app.link.me?.id; };
/** Botão de convidar, ou o motivo de não dar. */
export function inviteButton(app, f) {
  const p = app.link.social?.party; if (p?.members.some(m => m.id === f.id)) return '<em>Na equipe</em>'; if (p?.sent.some(m => m.id === f.id)) return button('Cancelar convite', 'party:uninvite', { id: f.id }); if (f.at === 'off' || isFull(p)) return ''; return button('Convidar', 'party:invite', { id: f.id });
}

/** Cliques em [data-act="tipo:ação"]: viram uma mensagem para o servidor. */
export function onAct(app, node) {
  node.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return; const [t, act] = b.dataset.act.split(':'); if (t === 'ui') return;
    if (b.dataset.sure && !b.classList.contains('sure')) { const was = b.textContent; b.classList.add('sure'); b.textContent = b.dataset.sure; setTimeout(() => { if (b.isConnected) { b.classList.remove('sure'); b.textContent = was; } }, 3500); return; }
    if (!app.link.send({ t, do: act, id: b.dataset.id, p: b.dataset.p })) toast('Sem conexão com o servidor.', { kind: 'bad' });
  });
}

const NOTES = {
  request: [n => `${n} quer fazer amizade com você.`], sent: [n => `Pedido enviado para ${n}.`, 'good'], accepted: [n => `${n} aceitou seu pedido de amizade.`, 'good'], friends: [n => `${n} entrou na sua lista de amigos.`, 'good'],
  invite: [n => `${n} chamou você para a equipe.`], invited: [n => `Convite enviado para ${n}.`, 'good'], refused: [n => `${n} recusou o convite para a equipe.`], joined: [n => `${n} entrou na equipe.`, 'good'], left: [n => `${n} saiu da equipe.`], out: [n => `${n} não está mais na equipe.`], kicked: [n => `${n} tirou você da equipe.`], lead: [() => 'Agora você lidera a equipe.', 'good'],
};
/** Avisos do servidor. Durante a partida só aparece o que espera resposta, e sem botão. */
export function notify(app, m) {
  const def = NOTES[m.k], asks = m.k === 'request' || m.k === 'invite'; if (!def || !m.who) return; const text = def[0](m.who.name);
  if (app.game) { if (asks) toast(`${text} Responda no lobby.`, { time: 5000 }); return; }
  toast(text, { kind: def[1] || '', time: asks ? 12000 : 4200, action: m.k === 'request' ? { label: 'Ver', run: () => app.lobby.go('friends') } : m.k === 'invite' ? { label: 'Entrar', run: () => app.link.send({ t: 'party', do: 'accept', p: m.p }) } : null });
}
