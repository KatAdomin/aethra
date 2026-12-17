// Regras da mesa: salas, permissões e ações. Roda no servidor (Node) e também direto no navegador
// (modo de teste do artefato). Quem usa passa "hooks" para gerar ids, rolar dados, validar imagens
// e avisar os jogadores.
//
// hooks = {
//   uid(), secret(), randomInt(sides) -> 1..sides,
//   imgUrl(value, code) -> url válida ou null,
//   isOnline(code, pid), broadcastState(room), sendLog(room, entry), sendTok(room, token, fromPid),
//   kick(room, pid), save()
// }
import { rollFormula } from './dice.js';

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
const need = (cond, msg) => { if (!cond) throw new Refuse(msg); };

export function createEngine(hooks) {
  const { uid } = hooks;

  function newRoom(code, system) {
    const now = Date.now();
    return {
      code, created: now, lastActive: now, masterId: null, system: str(system, 30) || 'generico',
      players: {}, sheets: {}, scenes: {}, tokens: {}, activeSceneId: null, log: [], templates: [], uploadBytes: 0,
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
  function viewFor(room, pid) {
    const isM = pid === room.masterId;
    const sheets = Object.values(room.sheets).filter(s => isM || s.ownerId === pid || s.public);
    const tokens = Object.values(room.tokens)
      .filter(t => (isM || !t.hidden) && (isM || t.sceneId === room.activeSceneId))
      .map(t => {
        const s = t.sheetId ? room.sheets[t.sheetId] : null;
        return {
          ...t,
          name: s ? s.name : t.name,
          image: (s && s.portrait) || t.image,
          ownerId: s ? s.ownerId : null,
          movable: isM || !!(s && s.ownerId === pid && s.tokenMovable),
        };
      });
    const scenes = Object.values(room.scenes).filter(sc => isM || sc.id === room.activeSceneId);
    return {
      code: room.code,
      masterId: room.masterId,
      system: room.system,
      you: pid,
      players: Object.values(room.players).map(p => ({ id: p.id, name: p.name, color: p.color, online: hooks.isOnline(room.code, p.id) })),
      sheets,
      scenes,
      tokens,
      activeSceneId: room.activeSceneId,
      templates: isM ? room.templates : [],
    };
  }

  function canSeeEntry(room, e, pid) {
    return !e.private || pid === room.masterId || e.from === pid || e.to === pid;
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
      sections: arr(s.sections).slice(0, 40).map(sec => ({
        id: str(sec?.id, 24) || uid(),
        title: str(sec?.title, 80),
        fields: arr(sec?.fields).slice(0, 100).map(cleanField),
      })),
      updated: Date.now(),
    };
  }

  // Jogador dono da ficha: pode trocar a imagem e, se o mestre deixar, o nome e os valores
  // dos campos que já existem. A estrutura (campos, fórmulas, permissões) é só do mestre.
  function mergeOwnerEdit(room, old, s) {
    const next = JSON.parse(JSON.stringify(old));
    if (s.portrait !== undefined) next.portrait = hooks.imgUrl(s.portrait, room.code);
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

  // ---------- ações ----------
  const actions = {
    chat(room, pid, m) {
      const text = str(m.text, 2000);
      if (!text) return;
      const to = m.to && room.players[m.to] && m.to !== pid ? m.to : null;
      addLog(room, { type: 'chat', from: pid, name: room.players[pid].name, color: room.players[pid].color, text, private: !!to, to });
    },

    roll(room, pid, m) {
      let r;
      try { r = rollFormula(str(m.formula, 200), hooks.randomInt); }
      catch (e) { throw new Refuse(e.message); }
      addLog(room, {
        type: 'roll', from: pid, name: room.players[pid].name, color: room.players[pid].color,
        label: str(m.label, 100), formula: r.formula, total: r.total, detail: r.detail, dice: r.dice,
        outcome: r.outcome, private: !!m.hidden, to: null,
      });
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
      room.scenes[sc.id] = sc;
      if (!room.activeSceneId) room.activeSceneId = sc.id;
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

    'player.kick'(room, pid, m, isM) {
      need(isM, 'Só o mestre remove jogadores');
      need(m.id !== room.masterId && room.players[m.id], 'Jogador não encontrado');
      delete room.players[m.id];
      for (const s of Object.values(room.sheets)) if (s.ownerId === m.id) s.ownerId = null;
      hooks.kick(room, m.id);
    },
  };

  // Movimento de token: rápido e frequente, vai direto para os outros sem reenviar o estado inteiro.
  // Devolve uma mensagem de erro quando não é permitido.
  function moveToken(room, pid, m) {
    const isM = pid === room.masterId;
    const t = room.tokens[m.id];
    if (!t) return null;
    const s = t.sheetId ? room.sheets[t.sheetId] : null;
    if (!(isM || (s && s.ownerId === pid && s.tokenMovable && t.sceneId === room.activeSceneId))) {
      return 'O mestre não liberou mover esse token';
    }
    const sc = room.scenes[t.sceneId];
    t.x = num(m.x, t.x, 0, sc ? sc.width : 20000);
    t.y = num(m.y, t.y, 0, sc ? sc.height : 20000);
    hooks.sendTok(room, t, pid);
    if (m.final) hooks.save();
    return null;
  }

  // Executa uma ação de quem já está na sala. Devolve o resultado (para respostas "ok")
  // ou lança Refuse com a mensagem para o jogador.
  function act(room, pid, m) {
    const fn = actions[m.t];
    if (!fn) return undefined;
    room.lastActive = Date.now();
    const res = fn(room, pid, m, pid === room.masterId);
    if (m.t !== 'chat' && m.t !== 'roll') { hooks.broadcastState(room); hooks.save(); }
    return res || {};
  }

  return { newRoom, newPlayer, viewFor, canSeeEntry, addLog, act, moveToken };
}
