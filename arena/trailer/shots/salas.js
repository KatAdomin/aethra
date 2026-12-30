// prova rápida dos cenários vazios
import { show, V } from './tvkit.js'; import * as T from './sets.js'; const o = {};
for (const k of ['jornal', 'tempo', 'cozinha', 'tribunal', 'vendas', 'massinha', 'bambu', 'varanda', 'karaoke', 'ginastica', 'auditorio', 'sala']) o['salas.' + k] = show(0, 10, { lead: 'character35', hideLead: true, body: [[0, {}]], build(S) { T[k](S); }, cam: [{ t: 0, p: [0, 1.75, k === 'sala' ? 5.6 : 6.2], l: [0, k === 'tribunal' ? 2.7 : 1.9, 0], f: 42 }] });
export default o;
