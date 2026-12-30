// Modos de jogo. Cada arquivo descreve um modo inteiro: textos, tempo, regras, metas dos bots e o que vai para a tela.
// Para criar outro: um arquivo aqui, uma linha em MODES, os dados dele em `layouts` do mapa e a parte visual em client/src/modes/.
//
//   id, name, desc, help    textos
//   online                  aparece nas partidas pela rede
//   config                  o que muda em CONFIG
//   duel                    um contra um, aberto por outro caminho: não entra nas listas nem no sorteio
//   held(o)                 ninguém sai da base agora (opcional)
//   init(m)                 estado do começo da rodada; fica em m.obj (score é obrigatório)
//   start(m)                a disputa começou
//   step(m, dt)             um passo; chama m.finish(equipe) para encerrar (-1 = empate)
//   onKill(m, p, by)        alguém caiu
//   onJoin(m, p)            alguém entrou com a disputa em andamento
//   goal(m, p)              para onde um bot deve ir: { x, y, z, r }; com rush, vai direto, sem parar para lutar
//   snapshot(m)             o que o navegador recebe em `o`: s (pontos), g (meta), t (tempo), lk (trava) e o resto do modo
import altar from './altar.js';
import zones from './zones.js';
import escort from './escort.js';
import elimination from './elimination.js';
import capture from './capture.js';
import rounds from './rounds.js';
import call from './call.js';
import training from './training.js';

export const MODES = { altar, zones, escort, elimination, capture, rounds, call, training };
export const MODE_IDS = Object.keys(MODES).filter(id => MODES[id].online && !MODES[id].duel);
export const validMode = id => typeof id === 'string' && MODE_IDS.includes(id) ? id : null;
