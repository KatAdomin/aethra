// CENA 4 — chegada à escola. CENA 5 — aula de matemática com o quiz.
import { criarCampus, criarSala } from '../world/escola.js';
import { engine } from '../core/engine.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { entrada } from '../core/input.js';
import { ui } from '../core/ui.js';
import { Missoes } from '../core/missoes.js';
import { TAREFAS, AULA } from '../content/dialogos.js';
import { percurso } from './comum.js';
import { mix } from '../core/kit.js';
import { GRUPOS } from '../content/perguntas.js';

export async function escola(d) {
  const w = d.mundo(criarCampus()); audio.ambiente({ vento: .45, folhas: .5, passaros: .9, jovens: .9, rua: .25 }); d.depois((2500) / 1000, () => audio.musica(null, 5));
  // pequena apresentação do campus, depois o jogador assume no portão
  jogador.colocar(0, 0, 49.5, 0, .04); const olho = [0, 1.52, 49.5]; d.clarear(1.8); await d.plano([[-3.6, 5.6, 60], [3, 6.5, 0]], [[-1.6, 3.4, 54], [1, 6, 0]], 6.2, { fov: [50, 54] }); await d.plano([[-1.6, 3.4, 54], [1, 6, 0]], [olho, [0, 1.9, 39]], 2.6, { fov: [54, 68], ease: (t) => t * t * (3 - 2 * t) });
  jogador.colocar(0, 0, 49.5, 0, .04); audio.sfx('sino', [0, 9, 4]); const M = new Missoes(TAREFAS.escola.titulo, TAREFAS.escola.itens); d.controle(true); let entrou = false; w.up.push(() => { const z = engine.cam.position.z; audio.nivel('jovens', z < 20 ? 1 : .75); });
  w.interagir({ id: 'entrada', pos: [0, 2.2, .3], tam: .9, raio: 3.2, rotulo: 'Entrar', obj: true, acao: async () => { audio.sfx('porta'); entrou = true; } }); const alvo = { p: w.inter[0].p }; void alvo;
  await d.ate(() => entrou || (jogador.p.z < 5.6 && jogador.p.y > .8 && Math.abs(jogador.p.x) < 4.4 && jogador.p.z < 1.9)); M.concluir('entrar'); d.controle(false); await d.escurecer(1.4); ui.tarefas('', null); await d.espera(.9);
}

const sorteia = (l) => l[Math.floor(Math.random() * l.length)];
export async function aula(d) {
  const w = d.mundo(criarSala()), pr = w.professora; d.quem.professora = pr; audio.ambiente({ sala: .6, luz: .7, vento: .15, passaros: .4, jovens: .13, relogio: 1 }); const [kx, kz] = w.lugar, olho = [kx, 1.17, kz + .12]; jogador.fixar(...olho, -.22, .0, 1.35, .6); jogador.modo = 'olhar'; ui.preto(d.pretoV = 1);
  // aula em andamento: a professora escreve e explica (murmúrio, sem legenda)
  let aulando = true, mur = 0; pr.root.position.set(-1.6, 0, -3.42); pr.root.rotation.y = Math.PI; pr.por('escrevendo'); w.lousa('Matemática — 1º ano', ['f(x) = ax + b', 'a ≠ 0']); d.processo((dt) => { if (!aulando) return true; mur -= dt; if (mur < 0) { mur = .17 + (Math.random() < .12 ? .7 : 0); if (pr.pose === 'explicando' && pr.vel < .1) { audio.silaba(1.42, .09, pr.posCabeca().toArray()); pr.falando = true; } else pr.falando = false; } }).catch(() => { }); d.clarear(1.8); audio.sfx('giz', [-1.6, 1.6, -4]);
  await d.espera(3.2); audio.sfx('giz', [-1.6, 1.6, -4]); await d.espera(2.2); pr.por('parado'); await pr.andarPara(-1.4, -2.75, 1); pr.por('explicando'); pr.root.rotation.y = pr.root.rotation.y; await d.anima(.6, () => { pr.vira(.1, .12); }); await d.espera(5.5);
  // percebe o Kim
  aulando = false; pr.falando = false; pr.por('parado'); await d.espera(.7); const cab = engine.cam.position; pr.olhar(cab); await d.anima(.9, () => { pr.vira(Math.atan2(kx - pr.root.position.x, kz - pr.root.position.z), .1); }); await d.olharPara(pr.posCabeca(), .8);
  await d.falar([AULA.chama[0]]); w.alunos.forEach((a, i) => { if (i % 5 !== 3) { a.po = { ...a.po, escreve: false }; d.depois((150 + i * 130) / 1000, () => a.olhar(() => cab)); } }); await d.espera(.4); await d.falar(AULA.chama.slice(1));
  // levanta e vai até o quadro pelo corredor; a professora abre espaço
  const CX = -1.78, QX = -1.25, QZ = -2.55, quadro = [-1.35, 1.62, -4.12]; pr.andarPara(.95, -3.25, 1.1).catch(() => { }); jogador.parar(); jogador.p.set(olho[0], 0, olho[2]); jogador.camY = 0; jogador.alt = olho[1]; audio.sfx('arrasta', [kx, .3, kz], { v: .1 }); await d.anima(1.2, (k) => { jogador.alt = mix(olho[1], 1.52, k); jogador.p.x = mix(olho[0], CX, k); });
  await percurso(d, [[CX, -1.9], [QX, QZ]], 1.5); await d.olharPara(quadro, .9); pr.vira(Math.atan2(QX - pr.root.position.x, QZ - pr.root.position.z), 1);
  const disse = { acerto: 0, erro: 0 }; for (let i = 0; i < 3; i++) {
    const q = sorteia(GRUPOS[i]); pr.por('parado'); w.lousa(`Pergunta ${i + 1}`, [q.lousa]); audio.sfx('giz', [-1, 1.6, -4]); await d.olharPara(quadro, .5); await d.espera(.5); entrada.destravar(); let r = null; ui.quiz(q, i + 1, 3, (k) => { r = k; }); await d.ate(() => r !== null); const ok = r === q.certa; audio.sfx(ok ? 'certo' : 'errado'); await d.espera(1.1); ui.semQuiz(); entrada.travar();
    // o último acerto já emenda no 'Certo.' do fim
    if (ok && i === 2) break; const t = ok ? 'acerto' : 'erro'; await d.olharPara(pr.posCabeca(), .6); if (!ok && i === 0) audio.sfx('riso', [-1, 1.2, 0], { v: .1 }); await d.falar([['professora', AULA[t][Math.min(1, disse[t]++)], ok ? { gesto: 'sim' } : {}]]); await d.espera(.3);
  }
  await d.olharPara(pr.posCabeca(), .6); await d.falar([AULA.volta]); percurso(d, [[CX, -1.9], [CX, 1.2]], 1.35).catch(() => { });
  w.alunos.forEach((a) => a.olhar(null)); pr.olhar(null); pr.por('explicando'); await d.espera(1.2); audio.sfx('sino', [0, 3, -8], { v: .008 }); await d.espera(.9); audio.musica('narracao'); await d.narrar(...AULA.fim);
}
