// ui47.js — Modelo de teste (4.7).
// 1) Criar personagem: com o modelo de teste ligado, a tela pede só o nome (raça, pele, cabelo, roupa e arma inicial
//    ficam no padrão e as opções ficam escondidas, não apagadas: desligando o teste elas voltam).
// 2) Configurações → "Modelo de teste": liga/desliga o modelo e toca cada animação do arquivo para conferir.
import { UI } from './interface.js';
import { HERO_CLIPS, heroFailed } from './hero.js';

const P = UI.prototype;
const heroOn = (g) => g.settings.heroTest !== false;

const origCreate = P.openCreate;
P.openCreate = function (slot, online = false) {
  origCreate.call(this, slot, online);
  const on = heroOn(this.game), box = document.getElementById('create');
  box.classList.toggle('hero-test', on);
  let note = document.getElementById('c-hero-note');
  if (!note) { note = document.createElement('p'); note.id = 'c-hero-note'; note.className = 'muted small'; box.querySelector('.cpanel h2').after(note); }
  note.textContent = on ? 'Personagem de teste: você começa com o modelo novo. Só escolha o nome.' : '';
  if (on) { this.app = { skin: 1, hairColor: 1, hairStyle: 0, outfit: 0, race: 'humano' }; this.startWeapon = 'espada_treino'; }
};

const origSettings = P.pSettings;
P.pSettings = function (body) {
  origSettings.call(this, body);
  const g = this.game, on = heroOn(g), p = g.player, ready = !!p?.hero, err = heroFailed();
  const box = document.createElement('div'); box.className = 'box hero-box'; box.style.marginTop = '10px';
  box.innerHTML = `<h3>Modelo de teste</h3>
    <div class="set"><label>Usar o modelo novo<small>Todos os personagens aparecem com o modelo de teste. Desligado = boneco antigo com a aparência escolhida.</small></label><button class="toggle ${on ? 'on' : ''}" id="hero-tog" aria-label="Usar o modelo novo"></button></div>
    ${on ? (err ? '<p class="red">O arquivo do modelo não carregou. Confira se a pasta assets/models foi enviada.</p>'
      : ready ? `<p class="muted">Toque numa animação para ver. Ela fica repetindo até você andar, atacar ou esquivar (aí volta ao automático).</p>
        <div class="chips hero-clips">${HERO_CLIPS.map(([id, n]) => `<button class="chip ${p.hero.forced === id ? 'on' : ''}" data-hclip="${id}">${n}</button>`).join('')}<button class="chip ${p.hero.forced ? '' : 'on'}" data-hclip="">Automático</button></div>
        <p class="muted small">Automático: parada, andando, correndo (segure correr), pulo, investida nos ataques e na esquiva.</p>`
      : '<p class="muted">Carregando o modelo…</p>') : ''}`;
  body.appendChild(box);
  box.querySelector('#hero-tog').onclick = () => {
    g.settings.heroTest = !on; g.save.saveSettings();
    if (p) p.setAppearance(p.appearance || {}); // refaz o personagem (com ou sem o modelo)
    for (const r of g.net?.remotes?.values?.() || []) r.setAppearance(r.appearance || {});
    g.audio.play('click'); this.renderPanel();
  };
  this.bindAll(box, '[data-hclip]', (el) => {
    if (!p?.heroForce(el.dataset.hclip)) return;
    g.audio.play('click');
    if (el.dataset.hclip && g.running) { this.closePanel(); this.toast(`Animação: ${el.textContent}. Ande para voltar ao automático.`); }
    else this.renderPanel();
  });
};
