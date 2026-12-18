// Regras da mesa: salas, permissões e ações. Roda no servidor (Node) e também direto no navegador
// (modo de teste do artefato). Quem usa passa "hooks" para gerar ids, rolar dados, validar imagens
// e avisar os jogadores.
//
// hooks = {
//   uid(), secret(), randomInt(sides) -> 1..sides,
//   imgUrl(value, code) -> url válida ou null, modelUrl(value, code) -> url de modelo .glb ou null,
//   isOnline(code, pid), broadcastState(room), sendLog(room, entry), sendTok(room, token, fromPid),
//   kick(room, pid), save()
// }
import { rollFormula, fillFormula } from './dice.js';
import { seatYaw } from './seats.js';
import { validTheme, themeName } from './themes.js';
import { buildGame, gameName, BOARDS, G } from './games.js';
import { tableObjects } from './objects-rules.js';
import { cleanMini } from './minispec.js';
import { cleanLayout } from './mapmodel.js';

export const LOG_LIMIT = 300;
const COLORS = ['#e6b450', '#5ab0f0', '#e06c75', '#98c379', '#c678dd', '#56b6c2', '#f08d49', '#d19a66', '#61afef', '#ff79c6'];
const FIELD_TYPES = new Set(['text', 'number', 'textarea', 'resource', 'check']);

export const str = (v, max = 200) => (typeof v === 'string' ? v : v == null ? '' : String(v)).slice(0, max).trim();
export const num = (v, def = 0, min = -1e9, max = 1e9) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n * 100) / 100)) : def;
};
const arr = (v) => (Array.isArray(v) ? v : []);

export class Refuse extends Error {}
const RANGED = ['arco', 'pistola', 'varinha', 'cajado'];
const need = (cond, msg) => { if (!cond) throw new Refuse(msg); };

export function createEngine(hooks) {
  const { uid } = hooks;
  const objs = tableObjects({ hooks, uid, str, num, need, addLog });   // baralhos, cartas, marcadores, anotações

  // Salas criadas antes destas funções não têm os campos novos.
  // Lugares ao redor da mesa: o mestre fica na cabeceira (0); cada jogador ganha o menor lugar livre.
  const MAX_SEATS = 12;
  function assignSeats(room) {
    const ps = Object.values(room.players);
    const taken = new Set();
    const m = room.players[room.masterId];
    if (m) { if (!Number.isInteger(m.seat)) m.seat = 0; taken.add(m.seat); }
    for (const p of ps) {
      if (p === m) continue;
      if (Number.isInteger(p.seat) && !taken.has(p.seat)) { taken.add(p.seat); continue; }
      let i = 1;
      while (taken.has(i)) i++;
      p.seat = i; taken.add(i);
    }
  }

  function normalize(room) {
    if (!room.requests) room.requests = {};
    objs.normalizeObjects(room);
    assignSeats(room);
    for (const s of Object.values(room.sheets)) if (!Array.isArray(s.effects)) s.effects = [];
    return room;
  }

  function newRoom(code, system, theme) {
    const now = Date.now();
    return {
      code, created: now, lastActive: now, masterId: null, system: str(system, 30) || 'generico', theme: validTheme(theme),
      players: {}, sheets: {}, scenes: {}, tokens: {}, activeSceneId: null, log: [], templates: [], uploadBytes: 0,
      requests: {}, round: 1,
    };
  }

  function newPlayer(room, name) {
    const used = new Set(Object.values(room.players).map(p => p.color));
    const p = {
      id: uid(),
      name: str(name, 32) || 'Aventureiro',
      secret: hooks.secret(),
      color: COLORS.find(c => !used.has(c)) || COLORS[Object.keys(room.players).length % COLORS.length],
    };
    room.players[p.id] = p;
    return p;
  }

  // O que cada pessoa enxerga: o mestre vê tudo; jogadores veem as próprias fichas,
  // fichas públicas, tokens visíveis e só o mapa ativo.
  const visibleEffects = (s, isM) => (s.effects || []).filter(e => isM || !e.secret);

  function viewFor(room, pid) {
    normalize(room);
    const isM = pid === room.masterId;
    const sheets = Object.values(room.sheets).filter(s => isM || s.ownerId === pid || s.public)
      .map(s => (isM ? s : { ...s, effects: visibleEffects(s, false) }));
    const tokens = Object.values(room.tokens)
      .filter(t => (isM || !t.hidden) && (isM || t.sceneId === room.activeSceneId))
      .map(t => {
        const s = t.sheetId ? room.sheets[t.sheetId] : null;
        return {
          ...t,
          name: s ? s.name : t.name,
          image: (s && s.portrait) || t.image,
          // miniatura 3D (só vale enquanto a foto for a mesma de quando o boneco foi feito)
          mini: s && s.mini3d && s.mini && s.portrait && s.mini.src === s.portrait ? s.mini : null,
          ownerId: s ? s.ownerId : null,
          movable: isM || !!(s && s.ownerId === pid && s.tokenMovable),
          effects: s ? visibleEffects(s, isM).map(e => ({ name: e.name, kind: e.kind, secret: !!e.secret })) : [],
        };
      });
    const scenes = Object.values(room.scenes).filter(sc => isM || sc.id === room.activeSceneId);
    return {
      code: room.code,
      masterId: room.masterId,
      system: room.system,
      you: pid,
      players: Object.values(room.players).map(p => ({ id: p.id, name: p.name, color: p.color, online: hooks.isOnline(room.code, p.id), diceLocked: !!p.diceLocked, seat: p.seat, diceColor: p.diceColor || null })),
      requests: Object.values(room.requests).filter(r => isM || r.to === pid).map(r => ({ ...r, fieldLabel: requestFieldLabel(room, r) })),
      round: room.round || 1,
      combat: !!room.combat,
      mapAi: !!hooks.mapAiEnabled?.(),
      sheets,
      scenes,
      tokens,
      activeSceneId: room.activeSceneId,
      templates: isM ? room.templates : [],
      screen: room.screen !== false,
      theme: validTheme(room.theme),
      masterNotes: isM ? (room.masterNotes || '') : '',
      ...objs.viewObjects(room, pid, isM),
    };
  }

  function canSeeEntry(room, e, pid) {
    return !e.private || pid === room.masterId || e.from === pid || e.to === pid;
  }

  // Como os dados são lançados na mesa 3D (o mesmo para todo mundo). Vem do gesto de quem rolou
  // (posição e velocidade da mão, em unidades da cena) ou, sem gesto, sai do lugar da pessoa para o meio.
  // A semente é sempre sorteada aqui. O resultado não depende disso: ele já foi sorteado antes.
  function makeThrow(t, seat) {
    const c = (v, lim) => Math.round(Math.max(-lim, Math.min(lim, v)) * 100) / 100;
    const seed = hooks.randomInt(2147483646);
    if (t && typeof t === 'object' && [t.x, t.z, t.vx, t.vz].every(Number.isFinite)) {
      return { seed, x: c(t.x, 60), z: c(t.z, 60), vx: c(t.vx, 40), vz: c(t.vz, 40), hand: true };
    }
    const yaw = seatYaw(seat || 0), dx = Math.sin(yaw), dz = Math.cos(yaw);
    const sp = 12 + hooks.randomInt(50) / 10, side = (hooks.randomInt(41) - 21) / 10, drift = (hooks.randomInt(31) - 16) / 10;
    return {
      seed, x: c(dx * 11 - dz * side, 60), z: c(dz * 8 + dx * side, 60),
      vx: c(-dx * sp - dz * drift, 40), vz: c(-dz * sp + dx * drift, 40),
    };
  }

  function addLog(room, entry) {
    entry.id = uid();
    entry.time = Date.now();
    room.log.push(entry);
    if (room.log.length > LOG_LIMIT) room.log.splice(0, room.log.length - LOG_LIMIT);
    hooks.sendLog(room, entry);
    hooks.save();
  }

  // ---------- limpeza do que chega ----------
  function cleanField(f) {
    const type = FIELD_TYPES.has(f?.type) ? f.type : 'text';
    const out = { id: str(f?.id, 24) || uid(), label: str(f?.label, 80), type };
    if (type === 'number') { out.value = num(f.value); out.roll = str(f.roll, 120); }
    else if (type === 'resource') { out.value = num(f.value); out.max = num(f.max, 10); }
    else if (type === 'check') out.value = !!f.value;
    else out.value = str(f?.value, type === 'textarea' ? 8000 : 300);
    return out;
  }

  function cleanSheet(room, s, old) {
    return {
      id: old ? old.id : uid(),
      name: str(s.name, 80) || 'Ficha',
      system: str(s.system, 60),
      ownerId: room.players[s.ownerId] ? s.ownerId : null,
      portrait: hooks.imgUrl(s.portrait, room.code),
      playerCanEdit: !!s.playerCanEdit,
      tokenMovable: !!s.tokenMovable,
      public: !!s.public,
      mini3d: !!s.mini3d,
      mini: old ? old.mini || null : null,      // só muda pela ação mini.set
      sections: arr(s.sections).slice(0, 40).map(sec => ({
        id: str(sec?.id, 24) || uid(),
        title: str(sec?.title, 80),
        fields: arr(sec?.fields).slice(0, 100).map(cleanField),
      })),
      // efeitos mudam só por effect.save/effect.remove (uma ficha aberta com dados velhos não apaga nada)
      effects: old ? (old.effects || []) : arr(s.effects).slice(0, 30).map(e => ({ ...cleanEffect(e), id: uid() })),
      updated: Date.now(),
    };
  }

  // Efeito (buff/debuff) numa ficha. mod entra nas rolagens da ficha cujo campo combina com "target"
  // ("all" = todas). rounds vazio = sem duração; com número, diminui a cada "Próxima rodada".
  function cleanEffect(e) {
    const rounds = e?.rounds === '' || e?.rounds == null ? null : num(e.rounds, null, 0, 999);
    return {
      id: str(e?.id, 24) || uid(),
      name: str(e?.name, 60) || 'Efeito',
      desc: str(e?.desc, 1000),
      kind: e?.kind === 'debuff' ? 'debuff' : 'buff',
      mod: Math.trunc(num(e?.mod, 0, -99, 99)),
      target: str(e?.target, 80) || 'all',
      rounds: rounds === null ? null : Math.trunc(rounds),
      secret: !!e?.secret,
    };
  }

  // Jogador dono da ficha: pode trocar a imagem e, se o mestre deixar, o nome e os valores
  // dos campos que já existem. A estrutura (campos, fórmulas, permissões) é só do mestre.
  function mergeOwnerEdit(room, old, s) {
    const next = JSON.parse(JSON.stringify(old));
    if (s.portrait !== undefined) next.portrait = hooks.imgUrl(s.portrait, room.code);
    if (s.mini3d !== undefined) next.mini3d = !!s.mini3d;
    if (old.playerCanEdit) {
      if (s.name !== undefined) next.name = str(s.name, 80) || old.name;
      const incoming = new Map();
      for (const sec of arr(s.sections)) for (const f of arr(sec?.fields)) if (f && f.id) incoming.set(f.id, f);
      for (const sec of next.sections) {
        sec.fields = sec.fields.map(f => {
          const inc = incoming.get(f.id);
          if (!inc) return f;
          const c = cleanField({ ...f, value: inc.value, max: inc.max });
          return { ...f, value: c.value, ...(f.type === 'resource' ? { max: c.max } : {}) };
        });
      }
    }
    next.updated = Date.now();
    return next;
  }

  function cleanTemplate(t) {
    return {
      id: str(t?.id, 24) || uid(),
      name: str(t?.name, 60) || 'Modelo',
      sections: arr(t?.sections).slice(0, 40).map(sec => ({
        title: str(sec?.title, 80),
        fields: arr(sec?.fields).slice(0, 100).map(f => { const c = cleanField(f); delete c.id; return c; }),
      })),
    };
  }

  // Monta a fórmula de um campo da ficha com os valores atuais e os efeitos que valem para ele.
  function sheetRoll(sheet, fieldId) {
    let field = null;
    for (const sec of sheet.sections) for (const f of sec.fields) if (f.id === fieldId) field = f;
    need(field && field.type === 'number' && field.roll, 'Esse campo não tem rolagem');
    const lookup = (name) => {
      const n = name.toLowerCase();
      for (const sec of sheet.sections) for (const f of sec.fields) if (f.label.toLowerCase() === n) return f.value;
      return 0;
    };
    let formula = fillFormula(field.roll, field.value, lookup);
    const applied = [];
    for (const e of sheet.effects || []) {
      if (!e.mod) continue;
      if (e.target !== 'all' && e.target.toLowerCase() !== field.label.toLowerCase()) continue;
      formula += e.mod > 0 ? ` + ${e.mod}` : ` - ${-e.mod}`;
      applied.push({ name: e.secret ? 'efeito oculto' : e.name, mod: e.mod, kind: e.kind, secret: !!e.secret });
    }
    return { formula, applied, label: `${sheet.name} · ${field.label}` };
  }

  function requestFieldLabel(room, r) {
    if (!r.sheetId) return '';
    const s = room.sheets[r.sheetId];
    if (!s) return '';
    for (const sec of s.sections) for (const f of sec.fields) if (f.id === r.fieldId) return `${s.name} · ${f.label}`;
    return '';
  }

  // ---------- ações ----------
  const actions = {
    chat(room, pid, m) {
      const text = str(m.text, 2000);
      if (!text) return;
      const to = m.to && room.players[m.to] && m.to !== pid ? m.to : null;
      addLog(room, { type: 'chat', from: pid, name: room.players[pid].name, color: room.players[pid].color, text, private: !!to, to });
    },

    roll(room, pid, m, isM) {
      const player = room.players[pid];
      let req = null;
      if (m.requestId) {
        req = room.requests[m.requestId];
        need(req && req.to === pid, 'Esse pedido de rolagem não existe mais');
      } else need(isM || !player.diceLocked, 'O mestre bloqueou seus dados por enquanto');

      // De onde vem a fórmula: pedido do mestre, campo da ficha (com efeitos) ou digitada.
      let formula, label = str(m.label, 100), applied = [];
      const fromSheet = req ? (req.sheetId ? { sheetId: req.sheetId, fieldId: req.fieldId } : null)
        : (m.sheetId ? { sheetId: m.sheetId, fieldId: m.fieldId } : null);
      if (fromSheet) {
        const sheet = room.sheets[fromSheet.sheetId];
        need(sheet, 'Ficha não encontrada');
        need(isM || sheet.ownerId === pid, 'Essa ficha não é sua');
        const sr = sheetRoll(sheet, fromSheet.fieldId);
        formula = sr.formula; label = sr.label; applied = sr.applied;
      } else formula = req ? req.formula : str(m.formula, 200);
      if (req) label = req.label || label;

      let r;
      try { r = rollFormula(formula, hooks.randomInt); }
      catch (e) { throw new Refuse(e.message); }
      let outcome = r.outcome;
      if (req && req.dc != null && !outcome) {
        const ok = r.total >= req.dc;
        outcome = { success: ok, text: ok ? 'Passou' : 'Não passou', target: req.dc };
      }
      if (req) delete room.requests[req.id];
      const hidden = req ? !!req.hidden || !!m.hidden : !!m.hidden;
      addLog(room, {
        type: 'roll', from: pid, name: player.name, color: player.color, diceColor: player.diceColor || undefined,
        label, formula: r.formula, total: r.total, detail: r.detail, dice: r.dice,
        outcome, private: hidden, to: null, throw: makeThrow(m.throw, player.seat),
        effects: applied.length ? applied : undefined,
        request: req ? { label: req.label, dc: req.dc } : undefined,
      });
      if (req) { hooks.broadcastState(room); }
    },

    // ----- controle do mestre sobre os jogadores -----
    'player.dice'(room, pid, m, isM) {
      need(isM, 'Só o mestre controla os dados');
      const p = room.players[m.id];
      need(p && m.id !== room.masterId, 'Jogador não encontrado');
      p.diceLocked = !!m.locked;
      addLog(room, { type: 'system', text: p.diceLocked ? `O mestre bloqueou os dados de ${p.name}.` : `O mestre liberou os dados de ${p.name}.` });
    },

    // escudo do mestre: anotações que só ele vê e se o escudo aparece na mesa 3D
    'master.notes'(room, pid, m, isM) {
      need(isM, 'Só o mestre');
      room.masterNotes = str(m.text, 8000);
    },
    'master.screen'(room, pid, m, isM) {
      need(isM, 'Só o mestre');
      room.screen = !!m.on;
    },
    // cenário em volta da mesa 3D (casa, taverna, navio pirata, floresta)
    'room.theme'(room, pid, m, isM) {
      need(isM, 'Só o mestre');
      const t = validTheme(m.theme);
      need(t === m.theme, 'Cenário desconhecido');
      if (t === validTheme(room.theme)) return;
      room.theme = t;
      addLog(room, { type: 'system', text: `O mestre mudou o cenário para ${themeName(t)}.` });
    },
    // cor dos dados de cada um (null = a cor do jogador)
    'player.diceColor'(room, pid, m) {
      const c = m.color == null ? null : str(m.color, 7).toLowerCase();
      need(c === null || /^#[0-9a-f]{6}$/.test(c), 'Cor inválida');
      room.players[pid].diceColor = c;
    },

    'request.create'(room, pid, m, isM) {
      need(isM, 'Só o mestre pede rolagens');
      const to = room.players[m.to];
      need(to && m.to !== room.masterId, 'Jogador não encontrado');
      need(Object.keys(room.requests).length < 100, 'Pedidos demais pendentes');
      const req = { id: uid(), to: m.to, label: str(m.label, 80), hidden: !!m.hidden, created: Date.now(),
        dc: m.dc === '' || m.dc == null ? null : Math.trunc(num(m.dc, 0, -999, 9999)) };
      if (m.sheetId) {
        const s = room.sheets[m.sheetId];
        need(s && s.ownerId === m.to, 'Essa ficha não é desse jogador');
        sheetRoll(s, m.fieldId);      // confere se o campo rola
        req.sheetId = s.id; req.fieldId = str(m.fieldId, 24);
        if (!req.label) req.label = requestFieldLabel(room, req).split(' · ').pop();
      } else {
        const f = str(m.formula, 200);
        try { rollFormula(f, () => 1); } catch (e) { throw new Refuse(e.message); }
        req.formula = f;
        if (!req.label) req.label = f;
      }
      room.requests[req.id] = req;
      addLog(room, { type: 'system', text: `O mestre pediu para ${to.name} rolar: ${req.label}${req.dc != null ? ` (dificuldade ${req.dc})` : ''}.` });
    },

    'request.cancel'(room, pid, m, isM) {
      need(isM, 'Só o mestre cancela pedidos');
      delete room.requests[m.id];
    },

    'effect.save'(room, pid, m, isM) {
      need(isM, 'Só o mestre mexe nos efeitos');
      const s = room.sheets[m.sheetId];
      need(s, 'Ficha não encontrada');
      const e = cleanEffect(m.effect);
      const i = s.effects.findIndex(x => x.id === e.id);
      if (i >= 0) s.effects[i] = e;
      else {
        need(s.effects.length < 30, 'Efeitos demais nessa ficha');
        s.effects.push(e);
        if (!e.secret && s.ownerId) {
          addLog(room, { type: 'system', text: `${s.name} recebeu ${e.kind === 'debuff' ? 'o debuff' : 'o buff'} "${e.name}"${e.mod ? ` (${e.mod > 0 ? '+' : ''}${e.mod})` : ''}.` });
        }
      }
    },

    'effect.remove'(room, pid, m, isM) {
      need(isM, 'Só o mestre mexe nos efeitos');
      const s = room.sheets[m.sheetId];
      need(s, 'Ficha não encontrada');
      s.effects = s.effects.filter(e => e.id !== m.id);
    },

    'round.next'(room, pid, m, isM) {
      need(isM, 'Só o mestre avança a rodada');
      room.round = (room.round || 1) + 1;
      const ended = [];
      for (const s of Object.values(room.sheets)) {
        s.effects = (s.effects || []).filter(e => {
          if (e.rounds == null) return true;
          e.rounds -= 1;
          if (e.rounds <= 0) { ended.push(`${e.name} (${s.name})`); return false; }
          return true;
        });
      }
      addLog(room, { type: 'system', text: `Rodada ${room.round}.${ended.length ? ' Acabou: ' + ended.join(', ') + '.' : ''}` });
    },

    'sheet.create'(room, pid, m, isM) {
      need(isM, 'Só o mestre cria fichas');
      need(Object.keys(room.sheets).length < 300, 'Limite de fichas atingido');
      const s = cleanSheet(room, m.sheet || {}, null);
      room.sheets[s.id] = s;
      return { created: s.id };
    },

    'sheet.update'(room, pid, m, isM) {
      const old = room.sheets[m.sheet?.id];
      need(old, 'Ficha não encontrada');
      if (isM) room.sheets[old.id] = cleanSheet(room, m.sheet, old);
      else {
        need(old.ownerId === pid, 'Essa ficha não é sua');
        room.sheets[old.id] = mergeOwnerEdit(room, old, m.sheet);
      }
    },

    // Miniatura 3D: o navegador do dono lê a foto (minifree.js) ou o dono ajusta no editor; aqui só confere e guarda
    'mini.set'(room, pid, m, isM) {
      need(typeof m.sheetId === 'string' && Object.prototype.hasOwnProperty.call(room.sheets, m.sheetId), 'Ficha não encontrada');
      const s = room.sheets[m.sheetId];
      need(isM || s.ownerId === pid, 'Essa ficha não é sua');
      need(s.portrait, 'Coloque uma imagem na ficha primeiro');
      const mini = cleanMini(m.spec);
      need(mini, 'Boneco inválido');
      const first = !(s.mini3d && s.mini && s.mini.src === s.portrait);
      s.mini = { ...mini, src: s.portrait };
      s.mini3d = true;
      if (first) addLog(room, { type: 'system', text: `🧙 A miniatura 3D de ${s.name} ficou pronta${mini.descricao ? ': ' + mini.descricao : ''}.` });
    },

    'sheet.delete'(room, pid, m, isM) {
      need(isM, 'Só o mestre apaga fichas');
      delete room.sheets[m.id];
      for (const t of Object.values(room.tokens)) if (t.sheetId === m.id) delete room.tokens[t.id];
    },

    'template.save'(room, pid, m, isM) {
      need(isM, 'Só o mestre salva modelos');
      const t = cleanTemplate(m.template);
      room.templates = room.templates.filter(x => x.id !== t.id);
      room.templates.push(t);
      if (room.templates.length > 40) room.templates.shift();
    },

    'template.delete'(room, pid, m, isM) {
      need(isM, 'Só o mestre apaga modelos');
      room.templates = room.templates.filter(x => x.id !== m.id);
    },

    'scene.create'(room, pid, m, isM) {
      need(isM, 'Só o mestre envia mapas');
      need(Object.keys(room.scenes).length < 60, 'Limite de mapas atingido');
      const image = hooks.imgUrl(m.image, room.code);
      need(image, 'Imagem inválida');
      const sc = {
        id: uid(), name: str(m.name, 80) || 'Mapa', image,
        width: num(m.width, 1000, 1, 20000), height: num(m.height, 1000, 1, 20000),
        gridSize: 70, showGrid: true, snap: true, gridColor: 'rgba(0,0,0,0.35)',
      };
      // mapa a partir de um modelo 3D: a imagem é a foto de cima dele e o 3D explorável já vem ligado
      const model = m.model !== undefined ? hooks.modelUrl?.(m.model, room.code) : null;
      need(m.model === undefined || model, 'Modelo 3D inválido');
      if (model) {
        sc.model = model; sc.explore3d = true;
        sc.gridSize = num(m.gridSize, 70, 8, 600);
      }
      room.scenes[sc.id] = sc;
      if (!room.activeSceneId) room.activeSceneId = sc.id;
    },

    // jogo pronto: um mapa novo com o tabuleiro (desenhado no navegador) e tudo arrumado em cima
    'game.setup'(room, pid, m, isM) {
      need(isM, 'Só o mestre monta jogos');
      need(Object.keys(room.scenes).length < 60, 'Limite de mapas atingido');
      const players = Object.values(room.players).sort((a, b) => (a.seat ?? 99) - (b.seat ?? 99));
      const spec = buildGame(str(m.game, 20), players);
      need(spec, 'Jogo desconhecido');
      const b = BOARDS[spec.board];
      const sc = { id: uid(), name: spec.sceneName, image: null, board: spec.board, width: b.cols * G, height: b.rows * G,
        gridSize: G, showGrid: false, snap: true, gridColor: 'rgba(0,0,0,0.35)' };
      objs.addSetup(room, sc, spec, pid);        // confere o limite de objetos antes de mexer na sala
      room.scenes[sc.id] = sc;
      room.activeSceneId = sc.id;
      addLog(room, { type: 'system', text: `O mestre montou ${gameName(m.game)} na mesa.`, sfx: spec.decks.length ? 'shuffle' : 'drop' });
      return { sceneId: sc.id };
    },

    'scene.update'(room, pid, m, isM) {
      need(isM, 'Só o mestre muda mapas');
      const sc = room.scenes[m.id];
      need(sc, 'Mapa não encontrado');
      const p = m.patch || {};
      if (p.name !== undefined) sc.name = str(p.name, 80) || sc.name;
      if (p.gridSize !== undefined) sc.gridSize = num(p.gridSize, 70, 8, 600);
      if (p.showGrid !== undefined) sc.showGrid = !!p.showGrid;
      if (p.snap !== undefined) sc.snap = !!p.snap;
      if (p.gridColor !== undefined && /^rgba?\([\d.,\s]+\)$|^#[0-9a-f]{3,8}$/i.test(p.gridColor)) sc.gridColor = p.gridColor;
      if (p.explore3d !== undefined && sc.image) {
        const was = !!sc.explore3d;
        sc.explore3d = !!p.explore3d;
        if (sc.explore3d && !was && sc.id === room.activeSceneId) addLog(room, { type: 'system', text: `🏞 O mestre abriu o mapa "${sc.name}" em 3D: toque em 🏞 para entrar e andar com o seu personagem.`, sfx: 'bell' });
      }
    },

    // o que tem no mapa para o 3D (objetos da IA e pincel do mestre)
    'scene.layout'(room, pid, m, isM) {
      need(isM, 'Só o mestre monta o mapa 3D');
      const sc = typeof m.id === 'string' && Object.prototype.hasOwnProperty.call(room.scenes, m.id) ? room.scenes[m.id] : null;
      need(sc && sc.image, 'Mapa não encontrado');
      const old = sc.layout || {};
      const nl = m.layout && typeof m.layout === 'object' ? m.layout : {};
      const okPaint = typeof nl.paint === 'string' && /^([.WFAMBL]\d*)*$/.test(nl.paint);
      const l = cleanLayout({ ai: old.ai, at: old.at, ...nl, paint: okPaint ? nl.paint : old.paint }, sc);
      need(l, 'Dados do mapa 3D inválidos');
      sc.layout = l;
    },

    // combate no mapa 3D: liga o botão de atacar
    'combat.set'(room, pid, m, isM) {
      need(isM, 'Só o mestre começa e termina o combate');
      const on = !!m.on;
      if (on === !!room.combat) return;
      room.combat = on;
      addLog(room, { type: 'system', text: on ? '⚔ O combate começou! No mapa 3D, chegue perto e ataque.' : '🏳 O combate terminou.', sfx: on ? 'bell' : 'ping' });
    },

    // ataque no mapa 3D: confere distância e rola o ataque da ficha (com buffs) ou 1d20
    attack(room, pid, m, isM) {
      need(room.combat, 'Ainda não começou um combate');
      const t = typeof m.tokenId === 'string' && Object.prototype.hasOwnProperty.call(room.tokens, m.tokenId) ? room.tokens[m.tokenId] : null;
      const v = typeof m.targetId === 'string' && Object.prototype.hasOwnProperty.call(room.tokens, m.targetId) ? room.tokens[m.targetId] : null;
      need(t && v && t.id !== v.id, 'Alvo não encontrado');
      need(t.sceneId === room.activeSceneId && v.sceneId === t.sceneId, 'Alvo em outro mapa');
      const s = t.sheetId ? room.sheets[t.sheetId] : null;
      need(isM || (s && s.ownerId === pid && s.tokenMovable), 'Esse personagem não é seu');
      need(isM || !v.hidden, 'Alvo não encontrado');
      need(isM || !room.players[pid]?.diceLocked, 'O mestre bloqueou seus dados por enquanto');
      const now = Date.now();
      need(now - (attackAt.get(t.id) || 0) > 900, 'Calma! Espere um instante para atacar de novo');
      const sc = room.scenes[t.sceneId];
      const ranged = !!(s && s.mini3d && s.mini && RANGED.includes(s.mini.arma));
      const reach = (ranged ? 12 : 1.9) * (sc ? sc.gridSize : 70);
      need(Math.hypot(t.x - v.x, t.y - v.y) <= reach, ranged ? 'Alvo longe demais' : 'Chegue mais perto para atacar');
      attackAt.set(t.id, now);
      const vs = v.sheetId ? room.sheets[v.sheetId] : null;
      const an = s ? s.name : t.name || 'Alguém', vn = vs ? vs.name : v.name || 'alvo';
      let formula = '1d20', applied = [], field = '';
      if (s) {
        const want = ranged ? /pontaria|ataque à distância|distância|arco|tiro|acerto/i : /ataque|luta|corpo a corpo|acerto|briga|combate/i;
        let f = null;
        for (const sec of s.sections) for (const x of sec.fields) if (!f && x.type === 'number' && x.roll && want.test(x.label)) f = x;
        if (f) { const sr = sheetRoll(s, f.id); formula = sr.formula; applied = sr.applied; field = f.label; }
      }
      let r;
      try { r = rollFormula(formula, hooks.randomInt); }
      catch (e) { throw new Refuse(e.message); }
      const player = room.players[pid];
      addLog(room, {
        type: 'roll', from: pid, name: player.name, color: player.color, diceColor: player.diceColor || undefined,
        label: `⚔ ${an} ataca ${vn}${field ? ' (' + field + ')' : ''}`, formula: r.formula, total: r.total, detail: r.detail, dice: r.dice,
        outcome: r.outcome, private: false, to: null, throw: makeThrow(null, player.seat),
        effects: applied.length ? applied : undefined,
        attack: { from: t.id, to: v.id, ranged },
      });
      return { total: r.total };
    },

    'scene.activate'(room, pid, m, isM) {
      need(isM, 'Só o mestre troca o mapa');
      need(m.id === null || room.scenes[m.id], 'Mapa não encontrado');
      room.activeSceneId = m.id;
    },

    'scene.delete'(room, pid, m, isM) {
      need(isM, 'Só o mestre apaga mapas');
      delete room.scenes[m.id];
      for (const t of Object.values(room.tokens)) if (t.sceneId === m.id) delete room.tokens[t.id];
      if (room.activeSceneId === m.id) room.activeSceneId = null;
      objs.normalizeObjects(room);      // tira junto as peças, cartas e baralhos desse mapa
    },

    'token.add'(room, pid, m, isM) {
      const sc = room.scenes[m.sceneId];
      need(sc, 'Mapa não encontrado');
      const sheet = m.sheetId ? room.sheets[m.sheetId] : null;
      if (!isM) {
        // Jogador só coloca o próprio personagem, no mapa ativo, se o mestre deixou mover.
        need(sheet && sheet.ownerId === pid && sheet.tokenMovable && sc.id === room.activeSceneId, 'Peça ao mestre para colocar seu token');
        need(!Object.values(room.tokens).some(t => t.sheetId === sheet.id && t.sceneId === sc.id), 'Seu token já está no mapa');
      }
      need(sheet || hooks.imgUrl(m.image, room.code) || str(m.name), 'Token sem imagem');
      need(Object.keys(room.tokens).length < 1000, 'Limite de tokens atingido');
      const t = {
        id: uid(), sceneId: sc.id, sheetId: sheet ? sheet.id : null,
        name: str(m.name, 60), image: hooks.imgUrl(m.image, room.code),
        x: num(m.x, sc.width / 2, 0, sc.width), y: num(m.y, sc.height / 2, 0, sc.height),
        size: num(m.size, 1, 0.25, 12), hidden: isM ? !!m.hidden : false,
      };
      room.tokens[t.id] = t;
    },

    'token.update'(room, pid, m, isM) {
      need(isM, 'Só o mestre muda tokens');
      const t = room.tokens[m.id];
      need(t, 'Token não encontrado');
      const p = m.patch || {};
      if (p.size !== undefined) t.size = num(p.size, 1, 0.25, 12);
      if (p.hidden !== undefined) t.hidden = !!p.hidden;
      if (p.name !== undefined) t.name = str(p.name, 60);
      if (p.image !== undefined) t.image = hooks.imgUrl(p.image, room.code);
    },

    'token.remove'(room, pid, m, isM) {
      const t = room.tokens[m.id];
      if (!t) return;
      const s = t.sheetId ? room.sheets[t.sheetId] : null;
      need(isM || (s && s.ownerId === pid && s.tokenMovable), 'Só o mestre tira tokens do mapa');
      delete room.tokens[m.id];
    },

    // Trocar de lugar na mesa. O jogador troca o próprio lugar por um livre; o mestre move qualquer um
    // (se o lugar estiver ocupado, os dois trocam).
    'seat.set'(room, pid, m, isM) {
      const p = room.players[str(m.id, 40) || pid];
      if (!p) throw new Refuse('Jogador não encontrado');
      if (!isM && p.id !== pid) throw new Refuse('Só o mestre muda o lugar dos outros');
      const seat = Math.round(num(m.seat, -1, 0, MAX_SEATS - 1));
      if (seat < 0) throw new Refuse('Lugar inválido');
      const other = Object.values(room.players).find(o => o !== p && o.seat === seat);
      if (other && !isM) throw new Refuse('Esse lugar está ocupado');
      if (other) other.seat = p.seat;
      p.seat = seat;
    },

    'player.kick'(room, pid, m, isM) {
      need(isM, 'Só o mestre remove jogadores');
      need(m.id !== room.masterId && room.players[m.id], 'Jogador não encontrado');
      delete room.players[m.id];
      for (const s of Object.values(room.sheets)) if (s.ownerId === m.id) s.ownerId = null;
      for (const r of Object.values(room.requests || {})) if (r.to === m.id) delete room.requests[r.id];
      hooks.kick(room, m.id);
    },
  };

  // Movimento de token: rápido e frequente, vai direto para os outros sem reenviar o estado inteiro.
  // Devolve uma mensagem de erro quando não é permitido.
  const holds = new Map();   // token -> { pid, until }: quem está segurando (não é salvo)
  const attackAt = new Map();   // token -> hora do último ataque (não é salvo)
  function holderOf(room, tokenId) {
    const h = holds.get(tokenId);
    if (!h || h.until < Date.now() || !room.players[h.pid]) { holds.delete(tokenId); return null; }
    return h.pid;
  }

  function moveToken(room, pid, m) {
    const moved = objs.moveObject(room, pid, m);     // baralho, carta, marcador ou anotação
    if (moved !== undefined) return moved;
    const isM = pid === room.masterId;
    const t = room.tokens[m.id];
    if (!t) return null;
    const holder = holderOf(room, t.id);
    if (holder && holder !== pid) return { held: room.players[holder].name };
    const s = t.sheetId ? room.sheets[t.sheetId] : null;
    if (!(isM || (s && s.ownerId === pid && s.tokenMovable && t.sceneId === room.activeSceneId))) {
      return 'O mestre não liberou mover esse token';
    }
    const sc = room.scenes[t.sceneId];
    t.x = num(m.x, t.x, 0, sc ? sc.width : 20000);
    t.y = num(m.y, t.y, 0, sc ? sc.height : 20000);
    if (m.final) holds.delete(t.id);
    else holds.set(t.id, { pid, until: Date.now() + 1500 });
    hooks.sendTok(room, t, pid);
    if (m.final) hooks.save();
    return null;
  }

  // Executa uma ação de quem já está na sala. Devolve o resultado (para respostas "ok")
  // ou lança Refuse com a mensagem para o jogador.
  function act(room, pid, m) {
    const fn = actions[m.t] || objs.actions[m.t];
    if (!fn) return undefined;
    normalize(room);
    room.lastActive = Date.now();
    const res = fn(room, pid, m, pid === room.masterId);
    if (m.t !== 'chat' && m.t !== 'roll') { hooks.broadcastState(room); hooks.save(); }
    return res || {};
  }

  return { newRoom, newPlayer, viewFor, canSeeEntry, addLog, act, moveToken };
}
