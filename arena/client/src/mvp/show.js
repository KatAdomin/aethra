// A cena de MVP na tela: carrega, roda no lugar do jogo ou do lobby, mostra quem foi e o que fez, e devolve a vez.
import { openStage } from './stage.js';
import { el, esc } from '../dom.js';
import { highlights } from '../../../shared/mvp.js';

/** Se a cena demorar mais que isto para carregar, o placar não espera (s). */
const LATE = 5, EARLY = 0.8;
const KEYS = ['Space', 'Enter', 'Escape'];

export class MvpShow {
  constructor(root, app) {
    this.app = app; this.stage = null; this.job = 0; this.end = null;
    this.node = el('<section id="mvp" aria-label="Melhor da partida" hidden><i class="bar"></i><i class="bar"></i><div class="who"><b class="tag">MVP</b><p><strong></strong><span></span></p></div><ul class="feats"></ul><button class="skip">Pular<kbd>Espaço</kbd></button></section>'); root.append(this.node); this.root = root;
    this.node.querySelector('.skip').addEventListener('click', e => { e.stopPropagation(); this.skip(); });
    // antes de qualquer outro atalho: enquanto a cena roda, o teclado só serve para pular
    addEventListener('keydown', e => { if (!this.stage) return; e.preventDefault(); e.stopImmediatePropagation(); if (KEYS.includes(e.code) && !e.repeat && this.stage.real > EARLY) this.skip(); }, true);
  }
  /** Tem uma cena na tela ou a caminho dela. */
  get on() { return !!this.end; }
  /** who: { hero, skin, name, mine, stats }. wait: quanto a tela atual ainda fica (s). Resolve quando a cena termina, é pulada ou não carrega. */
  play(who, wait = 0) {
    this.stop(); const job = ++this.job, s = this.app.settings; return new Promise(done => {
      this.end = done; const quiet = !s.shake || matchMedia('(prefers-reduced-motion: reduce)').matches, late = setTimeout(() => { if (job === this.job && !this.stage) this.stop(); }, (wait + LATE) * 1000), pause = new Promise(r => setTimeout(r, wait * 1000));
      openStage(this.app.screen, who.hero, who.skin, { quiet }).then(async st => { if (job !== this.job) return st.dispose(); st.warm(); await pause; if (job !== this.job) return st.dispose(); clearTimeout(late); this.begin(st, who); }).catch(e => { console.warn('cena de MVP', who.hero, e); clearTimeout(late); if (job === this.job) this.stop(); });
    });
  }
  begin(st, who) {
    this.stage = st; const n = this.node, q = s => n.querySelector(s); n.style.setProperty('--c', st.def.colors.main); q('strong').textContent = who.name || 'Cena de MVP'; q('.who span').textContent = st.script.title; q('.tag').textContent = who.mine ? 'Você é o MVP' : 'MVP';
    q('.feats').innerHTML = who.stats ? highlights(who.stats).map(([v, t]) => `<li><b>${v.toLocaleString('pt-BR')}</b>${esc(t)}</li>`).join('') : ''; n.classList.remove('still'); n.classList.toggle('tap', !!this.app.input.touch); n.hidden = false; this.root.classList.add('mvping'); st.onStill = () => n.classList.add('still');
  }
  skip() { if (this.stage) this.stop(); }
  stop() { this.job++; const st = this.stage, end = this.end; this.stage = this.end = null; this.node.hidden = true; this.root.classList.remove('mvping'); st?.dispose(); end?.(); }
  /** Um quadro. Devolve false quando não há cena, e quem chamou desenha o de sempre. */
  frame(dt, w, h) {
    const st = this.stage; if (!st) return false; try { st.update(dt, w, h); if (st.done) { this.stop(); return false; } st.render(); return true; } catch (e) { console.warn('cena de MVP', e); this.stop(); return false; }
  }
}
