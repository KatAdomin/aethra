// Como cada modo aparece: cena, marcadores, textos do painel e reação aos eventos. As regras ficam em shared/modes/.
//
//   class { constructor(game)            monta a cena do modo
//     update(t, dt, o, focus)            um quadro; o = estado do modo (snapshot de shared/modes)
//     pips(o)      -> [{ cls, k, kc, t }]          losangos no topo (t = texto dentro)
//     clock(o)     -> segundos ou null
//     text(o)      -> frase abaixo do placar
//     track(o)     -> { k, stops, mark, cls } ou null   barra de percurso
//     marks(o)     -> [{ p, up, cls, t, near }]    marcadores na tela
//     event(e)     -> true se tratou o evento
//   }
import { Altar, Zones } from './points.js';
import { Escort } from './escort.js';
import { Elimination } from './elimination.js';
import { Capture } from './capture.js';
import { Rounds } from './rounds.js';
import { Call } from './call.js';
import { Training } from './training.js';

export const VIEWS = { altar: Altar, zones: Zones, escort: Escort, elimination: Elimination, capture: Capture, rounds: Rounds, call: Call, training: Training };
