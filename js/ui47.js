// ui47.js — Modelo de teste (4.7).
// 1) Criar personagem: com o modelo de teste ligado, a tela mostra nome, raça, corpo, pele, cores, cor do cabelo e
//    penteado (4.11: corpo e cores; 4.13: raça e cabelo moldados no modelo novo). A roupa do boneco antigo e a arma
//    inicial ficam no padrão e escondidas, não apagadas: desligando o teste elas voltam.
// 2) Configurações → "Modelo de teste": liga/desliga o modelo e toca cada animação do arquivo para conferir.
import { UI } from './interface.js';
import { HERO_CLIPS, HERO_MADE, heroFailed } from './hero.js';
const FAM = { espada: 'Espada', machado: 'Machado e armas pesadas', cajado: 'Cajado', arco: 'Arco', besta: 'Besta', punho: 'Punhos', dupla: 'Par de lâminas', haste: 'Hastes e foices', esgrima: 'Esgrima', katana: 'Katana', chicote: 'Chicote', musica: 'Instrumentos', escudo: 'Escudo', especial: 'Ataques especiais', defesa: 'Defesa', esquiva: 'Esquiva', montaria: 'Montada' };

const P = UI.prototype;
const heroOn = (g) => g.settings.heroTest !== false;

const origCreate = P.openCreate;
P.openCreate = function (slot, online = false) {
  origCreate.call(this, slot, online);
  const on = heroOn(this.game), box = document.getElementById('create');
  box.classList.toggle('hero-test', on);
  let note = document.getElementById('c-hero-note');
  if (!note) { note = document.createElement('p'); note.id = 'c-hero-note'; note.className = 'muted small'; box.querySelector('.cpanel h2').after(note); }
  note.textContent = on ? 'Personagem de teste: você começa com o modelo novo. Escolha o nome, a raça, o corpo, as cores e o cabelo.' : '';
  if (on) { this.app = { skin: 1, hairColor: 1, hairStyle: 0, outfit: 0, race: 'humano', body: 0, cTop: 11, cBottom: 16, cShoes: 19 }; this.startWeapon = 'espada_treino'; }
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
        ${Object.keys(FAM).map((f) => { const l = HERO_MADE.filter((c) => c[2] === f && p.hero.made?.[c[0]]); return l.length ? `<h4 class="hero-fam">${FAM[f]}</h4><div class="chips hero-clips">${l.map(([id, n]) => `<button class="chip ${p.hero.forced === id ? 'on' : ''}" data-hclip="${id}">${n}</button>`).join('')}</div>` : ''; }).join('')}
        <p class="muted small">Automático: parada, andando, correndo e pulo do arquivo; nos golpes, na defesa (segure defender), na esquiva e na montaria entram as animações feitas à mão, no tempo certo de cada golpe. As de montaria, vistas por aqui a pé, aparecem sentadas no ar.</p>`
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
