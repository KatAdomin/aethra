// Objetos da mesa: baralhos e cartas (com mão privada), marcadores e anotações, e a biblioteca do mestre.
// Roda junto com engine.js (no servidor e na versão de teste). As posições ficam em pixels do mapa,
// iguais às dos tokens, então funcionam no mapa 2D e na mesa 3D.
//
// room.library  id -> modelo guardado pelo mestre: { kind: 'deck' | 'counter' | 'note', ... }
// room.objects  id -> objeto na mesa: marcador, anotação ou baralho (com a ordem das cartas)
// room.cards    id -> carta: no baralho, na mão de alguém ou na mesa (virada para cima ou para baixo)

import { PIECE_SHAPES, CROC_TEETH } from './games.js';

export const OBJ_LIMIT = 300;
export const DECK_LIMIT = 120;
export const LIB_LIMIT = 80;
const HEX = /^#[0-9a-f]{6}$/i;
const FACE = /^[a-z0-9:+-]{1,24}$/i;      // desenho pronto de carta (jogos prontos), feito no navegador

export function tableObjects({ hooks, uid, str, num, need, addLog }) {
  const color = (v, def) => (typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : def);
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  function cleanCard(c, code) {
    return {
      title: str(c?.title, 60) || 'Carta',
      text: str(c?.text, 400),
      image: hooks.imgUrl(c?.image, code) || null,
      color: color(c?.color, null),
      ...(typeof c?.face === 'string' && FACE.test(c.face) ? { face: c.face } : {}),
    };
  }

  function cleanLib(item, code) {
    const kind = item?.kind;
    need(kind === 'deck' || kind === 'counter' || kind === 'note', 'Tipo de objeto inválido');
    if (kind === 'deck') {
      const cards = (Array.isArray(item.cards) ? item.cards : []).slice(0, DECK_LIMIT).map(c => cleanCard(c, code));
      need(cards.length > 0, 'O baralho precisa de pelo menos uma carta');
      return { kind, name: str(item.name, 60) || 'Baralho', back: color(item.back, '#7a2e2e'), cards };
    }
    if (kind === 'counter') return { kind, name: str(item.name, 40) || 'Marcador', value: num(item.value, 0, -99999, 99999), color: color(item.color, '#c0392b') };
    return { kind, name: str(item.name, 60), text: str(item.text, 1000), color: color(item.color, '#f4e3a1') };
  }

  // Salas antigas e limpeza: tira objetos de mapas apagados, cartas de baralhos apagados e
  // devolve ao baralho as cartas da mão de quem saiu da sala.
  function normalizeObjects(room) {
    if (!room.library) room.library = {};
    if (!room.objects) room.objects = {};
    if (!room.cards) room.cards = {};
    if (!Number.isFinite(room.cardZ)) room.cardZ = 0;
    for (const o of Object.values(room.objects)) if (!room.scenes[o.sceneId]) removeObject(room, o.id);
    for (const c of Object.values(room.cards)) {
      const deck = room.objects[c.deckId];
      if (!deck) { delete room.cards[c.id]; continue; }
      if (c.where === 'hand' && !room.players[c.owner]) toDeck(room, c);
      if (c.where === 'table' && !room.scenes[c.sceneId]) toDeck(room, c);
    }
  }

  function removeObject(room, id) {
    const o = room.objects[id];
    if (!o) return;
    if (o.kind === 'deck') for (const c of Object.values(room.cards)) if (c.deckId === id) delete room.cards[c.id];
    delete room.objects[id];
  }

  function toDeck(room, c) {
    const deck = room.objects[c.deckId];
    if (!deck) { delete room.cards[c.id]; return; }
    c.where = 'deck'; c.owner = null; c.faceUp = false; c.sceneId = null;
    deck.order = deck.order.filter(id => id !== c.id);
    deck.order.unshift(c.id);            // volta por baixo
  }

  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = hooks.randomInt(i + 1) - 1;
      [list[i], list[j]] = [list[j], list[i]];
    }
  }

  // ---------- o que cada um vê ----------
  function viewObjects(room, pid, isM) {
    const inScene = (sceneId) => isM || sceneId === room.activeSceneId;
    const objects = [];
    for (const o of Object.values(room.objects)) {
      if (!inScene(o.sceneId)) continue;
      if (o.kind === 'note' && o.vis === 'me' && o.author !== pid) continue;
      if (o.kind === 'deck') {
        const { order, ...rest } = o;
        objects.push({ ...rest, count: order.length, movable: isM || !!o.shared, canDraw: isM || !!o.shared });
      } else if (o.kind === 'counter') objects.push({ ...o, movable: isM || !!o.shared, editable: isM || !!o.shared });
      else if (o.kind === 'piece') {
        const { bad, ...rest } = o;        // o dente que morde é segredo de todos (até do mestre)
        objects.push({ ...rest, movable: isM || !!o.shared, editable: isM || !!o.shared });
      }
      else objects.push({ ...o, movable: isM || o.author === pid, editable: isM || o.author === pid });
    }
    const hand = [];
    const handCount = {};
    for (const c of Object.values(room.cards)) {
      const deck = room.objects[c.deckId];
      const back = deck ? deck.back : '#7a2e2e', deckName = deck ? deck.name : '';
      if (c.where === 'hand') {
        handCount[c.owner] = (handCount[c.owner] || 0) + 1;
        if (c.owner === pid) hand.push({ ...c, kind: 'card', back, deckName });
      } else if (c.where === 'table' && inScene(c.sceneId)) {
        // carta virada para baixo: só o mestre sabe o que é
        if (c.faceUp || isM) objects.push({ ...c, kind: 'card', back, deckName, peek: !c.faceUp, movable: true });
        else objects.push({ id: c.id, kind: 'card', deckId: c.deckId, sceneId: c.sceneId, x: c.x, y: c.y, z: c.z, faceUp: false, back, deckName, movable: true });
      }
    }
    hand.sort((a, b) => (a.at || 0) - (b.at || 0));
    return { objects, hand, handCount, library: isM ? Object.values(room.library) : [] };
  }

  // ---------- mover (rápido, como os tokens) ----------
  // Devolve undefined se o id não é um objeto; null se moveu; ou a mensagem de erro.
  function moveObject(room, pid, m) {
    const isM = pid === room.masterId;
    const o = room.objects[m.id];
    const c = !o && room.cards[m.id];
    if (!o && !(c && c.where === 'table')) return undefined;
    const it = o || c;
    const sc = room.scenes[it.sceneId];
    if (!sc) return null;
    if (!isM && it.sceneId !== room.activeSceneId) return 'Esse objeto não está no mapa ativo';
    if (o && !(isM || (o.kind === 'note' ? o.author === pid : o.shared))) return 'O mestre não liberou mexer nisso';
    const pad = Math.max(sc.width, sc.height) * 0.02;
    it.x = num(m.x, it.x, -pad, sc.width + pad);
    it.y = num(m.y, it.y, -pad, sc.height + pad);
    if ((c || o.kind === 'piece') && m.final) it.z = ++room.cardZ;
    hooks.sendTok(room, { id: it.id, x: it.x, y: it.y, hidden: o && o.kind === 'note' && o.vis === 'me' }, pid);
    if (m.final) { if (c || o.kind === 'piece') hooks.broadcastState(room); hooks.save(); }
    return null;
  }

  // ---------- ações ----------
  const sceneFor = (room, m, isM) => {
    const id = isM && m.sceneId ? m.sceneId : room.activeSceneId;
    const sc = room.scenes[id];
    need(sc, 'Coloque um mapa na mesa primeiro');
    return sc;
  };
  const pos = (sc, m) => ({ x: num(m.x, sc.width / 2, 0, sc.width), y: num(m.y, sc.height / 2, 0, sc.height) });
  const countObjects = (room) => Object.keys(room.objects).length;
  const getDeck = (room, id) => { const d = room.objects[id]; need(d && d.kind === 'deck', 'Baralho não encontrado'); return d; };
  const canDraw = (d, isM) => isM || !!d.shared;
  const name = (room, pid) => room.players[pid]?.name || 'Alguém';
  const myCard = (room, pid, id) => { const c = room.cards[id]; need(c && c.where === 'hand' && c.owner === pid, 'Essa carta não está na sua mão'); return c; };
  const tableCard = (room, pid, id, isM) => {
    const c = room.cards[id];
    need(c && c.where === 'table' && (isM || c.sceneId === room.activeSceneId), 'Carta não encontrada na mesa');
    return c;
  };

  function draw(room, deck, to, n) {
    const got = [];
    for (let i = 0; i < n && deck.order.length; i++) {
      const c = room.cards[deck.order.pop()];
      if (!c) continue;
      c.where = 'hand'; c.owner = to; c.faceUp = false; c.sceneId = null; c.at = Date.now() + i;
      got.push(c);
    }
    return got;
  }

  const actions = {
    // ----- biblioteca do mestre -----
    'lib.save'(room, pid, m, isM) {
      need(isM, 'Só o mestre mexe na biblioteca');
      const item = cleanLib(m.item, room.code);
      const id = m.item?.id && room.library[m.item.id] ? m.item.id : null;
      if (!id) need(Object.keys(room.library).length < LIB_LIMIT, 'A biblioteca está cheia');
      const out = { ...item, id: id || uid() };
      room.library[out.id] = out;
      return { id: out.id };
    },
    'lib.delete'(room, pid, m, isM) {
      need(isM, 'Só o mestre mexe na biblioteca');
      delete room.library[m.id];
    },

    // ----- colocar na mesa -----
    'obj.place'(room, pid, m, isM) {
      need(isM, 'Só o mestre coloca objetos da biblioteca');
      const item = room.library[m.libId];
      need(item, 'Objeto não encontrado na biblioteca');
      const sc = sceneFor(room, m, isM);
      need(countObjects(room) < OBJ_LIMIT, 'Objetos demais na mesa');
      const base = { id: uid(), sceneId: sc.id, ...pos(sc, m), libId: item.id };
      if (item.kind === 'deck') {
        const deck = { ...base, kind: 'deck', name: item.name, back: item.back, shared: m.shared !== false, order: [] };
        room.objects[deck.id] = deck;
        for (const card of item.cards) {
          const c = { id: uid(), deckId: deck.id, ...card, where: 'deck', owner: null, faceUp: false, sceneId: null, x: 0, y: 0 };
          room.cards[c.id] = c;
          deck.order.push(c.id);
        }
        shuffle(deck.order);
        addLog(room, { type: 'system', text: `${name(room, pid)} colocou o baralho "${deck.name}" na mesa (${plural(deck.order.length, 'carta', 'cartas')}, embaralhado).` , sfx: 'shuffle' });
        return { id: deck.id };
      }
      const o = item.kind === 'counter'
        ? { ...base, kind: 'counter', name: item.name, value: item.value, color: item.color, shared: !!m.shared }
        : { ...base, kind: 'note', title: item.name, text: item.text, color: item.color, vis: 'all', author: pid };
      room.objects[o.id] = o;
      return { id: o.id };
    },

    // marcador ou anotação direto na mesa (anotação: qualquer um; marcador: só o mestre)
    'obj.create'(room, pid, m, isM) {
      const sc = sceneFor(room, m, isM);
      need(countObjects(room) < OBJ_LIMIT, 'Objetos demais na mesa');
      const base = { id: uid(), sceneId: sc.id, ...pos(sc, m) };
      let o;
      if (m.kind === 'counter') {
        need(isM, 'Só o mestre cria marcadores');
        o = { ...base, kind: 'counter', name: str(m.name, 40) || 'Marcador', value: num(m.value, 0, -99999, 99999), color: color(m.color, '#c0392b'), shared: !!m.shared };
      } else if (m.kind === 'note') {
        o = { ...base, kind: 'note', title: str(m.title, 60), text: str(m.text, 1000), color: color(m.color, '#f4e3a1'), vis: m.vis === 'me' ? 'me' : 'all', author: pid };
      } else need(false, 'Tipo de objeto inválido');
      room.objects[o.id] = o;
      return { id: o.id };
    },

    'obj.update'(room, pid, m, isM) {
      const o = room.objects[m.id];
      need(o, 'Objeto não encontrado');
      need(isM || o.sceneId === room.activeSceneId, 'Objeto não encontrado');
      const p = m.patch || {};
      if (o.kind === 'counter') {
        need(isM || o.shared, 'O mestre não liberou mexer nesse marcador');
        if (p.add !== undefined) o.value = num(o.value + num(p.add, 0, -1000, 1000), 0, -99999, 99999);
        if (p.value !== undefined) o.value = num(p.value, o.value, -99999, 99999);
        if (p.name !== undefined) o.name = str(p.name, 40) || o.name;
        if (p.color !== undefined) o.color = color(p.color, o.color);
        if (isM && p.shared !== undefined) o.shared = !!p.shared;
      } else if (o.kind === 'note') {
        need(isM || o.author === pid, 'Só quem escreveu muda essa anotação');
        if (p.title !== undefined) o.title = str(p.title, 60);
        if (p.text !== undefined) o.text = str(p.text, 1000);
        if (p.color !== undefined) o.color = color(p.color, o.color);
        if (p.vis !== undefined && o.author === pid) o.vis = p.vis === 'me' ? 'me' : 'all';
      } else if (o.kind === 'piece') {
        need(isM || o.shared, 'O mestre não liberou mexer nessa peça');
        if (p.crown !== undefined) o.crown = !!p.crown;
        if (p.down !== undefined && o.shape === 'tile') o.down = !!p.down;
        if (p.pegs !== undefined && o.shape === 'car') o.pegs = Math.round(num(p.pegs, o.pegs || 1, 1, 6));
        if (isM && p.shared !== undefined) o.shared = !!p.shared;
      } else {
        need(isM, 'Só o mestre muda o baralho');
        if (p.name !== undefined) o.name = str(p.name, 60) || o.name;
        if (p.shared !== undefined) o.shared = !!p.shared;
      }
    },

    'obj.remove'(room, pid, m, isM) {
      const o = room.objects[m.id];
      if (!o) return;
      need(isM || (o.kind === 'note' && o.author === pid), 'Só o mestre tira isso da mesa');
      if (o.kind === 'deck') addLog(room, { type: 'system', text: `O baralho "${o.name}" saiu da mesa.` });
      removeObject(room, o.id);
    },

    // ----- baralho -----
    'deck.shuffle'(room, pid, m, isM) {
      const d = getDeck(room, m.id);
      need(canDraw(d, isM), 'O mestre não liberou esse baralho');
      shuffle(d.order);
      addLog(room, { type: 'system', text: `${name(room, pid)} embaralhou "${d.name}".` , sfx: 'shuffle' });
    },
    'deck.draw'(room, pid, m, isM) {
      const d = getDeck(room, m.id);
      need(isM || d.sceneId === room.activeSceneId, 'Baralho não encontrado');
      need(canDraw(d, isM), 'O mestre não liberou esse baralho');
      need(d.order.length, 'O baralho acabou');
      const got = draw(room, d, pid, Math.round(num(m.n, 1, 1, 10)));
      addLog(room, { type: 'system', text: `${name(room, pid)} comprou ${plural(got.length, 'carta', 'cartas')} de "${d.name}".` , sfx: 'card' });
      return { ids: got.map(c => c.id) };
    },
    'deck.deal'(room, pid, m, isM) {
      need(isM, 'Só o mestre distribui cartas');
      const d = getDeck(room, m.id);
      const n = Math.round(num(m.n, 1, 1, 20));
      const to = m.to === 'all' ? Object.keys(room.players).filter(id => id !== room.masterId) : [m.to].filter(id => room.players[id]);
      need(to.length, 'Ninguém para receber');
      const given = [];
      for (let i = 0; i < n; i++) for (const id of to) { if (d.order.length) { draw(room, d, id, 1); given.push(id); } }
      need(given.length, 'O baralho acabou');
      const who = m.to === 'all' ? 'cada jogador' : name(room, to[0]);
      addLog(room, { type: 'system', text: `O mestre deu ${plural(m.to === 'all' ? n : given.length, 'carta', 'cartas')} de "${d.name}" para ${who}.` , sfx: 'card' });
    },
    'deck.flip'(room, pid, m, isM) {
      const d = getDeck(room, m.id);
      need(isM || d.sceneId === room.activeSceneId, 'Baralho não encontrado');
      need(canDraw(d, isM), 'O mestre não liberou esse baralho');
      need(d.order.length, 'O baralho acabou');
      const c = room.cards[d.order.pop()];
      const sc = room.scenes[d.sceneId];
      const g = sc.gridSize || 70;
      Object.assign(c, { where: 'table', owner: null, faceUp: true, sceneId: d.sceneId,
        x: num(d.x + g * 1.9, d.x, 0, sc.width), y: num(d.y, d.y, 0, sc.height), z: ++room.cardZ });
      addLog(room, { type: 'system', text: `${name(room, pid)} virou "${c.title}" do baralho "${d.name}".` , sfx: 'flip' });
    },
    'deck.gather'(room, pid, m, isM) {
      need(isM, 'Só o mestre recolhe as cartas');
      const d = getDeck(room, m.id);
      for (const c of Object.values(room.cards)) if (c.deckId === d.id && c.where !== 'deck') toDeck(room, c);
      shuffle(d.order);
      addLog(room, { type: 'system', text: `O mestre recolheu todas as cartas de "${d.name}" e embaralhou.` , sfx: 'shuffle' });
    },

    // o mestre tira as cartas da mão de todo mundo (inclusive a dele) e devolve aos baralhos
    'cards.recall'(room, pid, m, isM) {
      need(isM, 'Só o mestre recolhe as cartas de todos');
      const decks = new Set();
      let n = 0;
      for (const c of Object.values(room.cards)) {
        if (c.where !== 'hand') continue;
        decks.add(c.deckId);
        toDeck(room, c);
        n++;
      }
      need(n, 'Ninguém está com cartas na mão');
      for (const id of decks) if (room.objects[id]) shuffle(room.objects[id].order);
      addLog(room, { type: 'system', text: `O mestre recolheu ${plural(n, 'carta', 'cartas')} da mão de todos e embaralhou.`, sfx: 'shuffle' });
      return { n };
    },

    // ----- peças especiais dos jogos prontos -----
    // Quem é?: levanta todos os rostos do mesmo tabuleiro (mesma cor) de uma vez
    'tiles.raise'(room, pid, m, isM) {
      const o = room.objects[m.id];
      need(o && o.kind === 'piece' && o.shape === 'tile' && (isM || o.sceneId === room.activeSceneId), 'Peça não encontrada');
      need(isM || o.shared, 'O mestre não liberou mexer nessa peça');
      for (const t of Object.values(room.objects)) if (t.shape === 'tile' && t.sceneId === o.sceneId && t.color === o.color) t.down = false;
    },
    // Jacaré Mordedor: aperta um dente; o dente sorteado fecha a boca
    'croc.press'(room, pid, m, isM) {
      const o = room.objects[m.id];
      need(o && o.shape === 'croc' && (isM || o.sceneId === room.activeSceneId), 'Jacaré não encontrado');
      need(isM || o.shared, 'O mestre não liberou o jacaré');
      need(!o.bit, 'O jacaré já mordeu! Abra a boca dele de novo.');
      const t = Math.round(num(m.tooth, -1, -1, CROC_TEETH - 1));
      need(t >= 0, 'Dente inválido');
      if (o.teeth[t]) return { already: true };
      o.teeth[t] = true;
      if (t === o.bad) {
        o.bit = true; o.biter = name(room, pid); o.bites = (o.bites || 0) + 1;
        addLog(room, { type: 'system', text: `🐊 NHAC! O jacaré mordeu ${o.biter} no dente ${t + 1}!`, sfx: 'bite' });
        return { bit: true };
      }
      const left = o.teeth.filter(x => !x).length;
      addLog(room, { type: 'system', text: `${name(room, pid)} apertou o dente ${t + 1}… ufa! (${plural(left, 'dente sobrando', 'dentes sobrando')})`, sfx: 'tooth' });
      return { bit: false };
    },
    'croc.reset'(room, pid, m, isM) {
      const o = room.objects[m.id];
      need(o && o.shape === 'croc' && (isM || o.sceneId === room.activeSceneId), 'Jacaré não encontrado');
      need(isM || o.shared, 'O mestre não liberou o jacaré');
      resetCroc(o);
      addLog(room, { type: 'system', text: `${name(room, pid)} abriu a boca do jacaré. Um novo dente foi sorteado em segredo.`, sfx: 'flip' });
    },

    // ----- cartas -----
    'card.play'(room, pid, m, isM) {
      const c = myCard(room, pid, m.id);
      const sc = sceneFor(room, m, isM);
      Object.assign(c, { where: 'table', owner: null, faceUp: m.faceUp !== false, sceneId: sc.id, ...pos(sc, m), z: ++room.cardZ });
      addLog(room, { type: 'system', text: c.faceUp ? `${name(room, pid)} jogou "${c.title}" na mesa.` : `${name(room, pid)} jogou uma carta virada para baixo.` , sfx: 'card' });
    },
    'card.flip'(room, pid, m, isM) {
      const c = tableCard(room, pid, m.id, isM);
      c.faceUp = !c.faceUp;
      c.z = ++room.cardZ;
      if (c.faceUp) addLog(room, { type: 'system', text: `${name(room, pid)} revelou "${c.title}".` , sfx: 'flip' });
    },
    'card.take'(room, pid, m, isM) {
      const c = tableCard(room, pid, m.id, isM);
      const was = c.faceUp ? `"${c.title}"` : 'uma carta virada';
      Object.assign(c, { where: 'hand', owner: pid, faceUp: false, sceneId: null, at: Date.now() });
      addLog(room, { type: 'system', text: `${name(room, pid)} pegou ${was} da mesa.` , sfx: 'card' });
    },
    'card.return'(room, pid, m, isM) {
      const c = room.cards[m.id];
      need(c, 'Carta não encontrada');
      if (c.where === 'hand') need(c.owner === pid || isM, 'Essa carta não está na sua mão');
      else need(c.where === 'table' && (isM || c.sceneId === room.activeSceneId), 'Carta não encontrada');
      toDeck(room, c);
    },
    'card.give'(room, pid, m, isM) {
      const c = myCard(room, pid, m.id);
      need(room.players[m.to] && m.to !== pid, 'Para quem?');
      c.owner = m.to; c.at = Date.now();
      addLog(room, { type: 'system', text: `${name(room, pid)} deu uma carta para ${name(room, m.to)}.` , sfx: 'card' });
    },
  };

  function resetCroc(o) {
    o.teeth = Array(CROC_TEETH).fill(false);
    o.bad = hooks.randomInt(CROC_TEETH) - 1;
    o.bit = false; o.biter = '';
  }

  // Monta um jogo pronto (games.js) num mapa: peças, baralhos (embaralhados; pode distribuir e virar a
  // primeira), cartas já na mesa, marcadores e anotações.
  function addSetup(room, sc, spec, pid) {
    const inside = (o) => ({ x: num(o.x, sc.width / 2, 0, sc.width), y: num(o.y, sc.height / 2, 0, sc.height) });
    const base = (o) => ({ id: uid(), sceneId: sc.id, ...inside(o) });
    const adding = (spec.pieces || []).length + (spec.decks || []).length + (spec.counters || []).length + (spec.notes || []).length + (spec.tableCards?.length ? 1 : 0);
    need(countObjects(room) + adding <= OBJ_LIMIT, 'Objetos demais na mesa. Apague o mapa de algum jogo antigo (aba Mapas) e tente de novo.');
    for (const p of spec.pieces || []) {
      if (!PIECE_SHAPES.includes(p.shape)) continue;
      const o = { ...base(p), kind: 'piece', shape: p.shape, color: p.color === 'white' || p.color === 'black' ? p.color : color(p.color, '#c0392b'),
        label: str(p.label, 20), snap: !!p.snap, crown: false, shared: true, z: ++room.cardZ };
      if (p.shape === 'tile') { o.face = typeof p.face === 'string' && FACE.test(p.face) ? p.face : ''; o.down = false; }
      if (p.shape === 'car') o.pegs = Math.round(num(p.pegs, 1, 1, 6));
      if (p.shape === 'croc') resetCroc(o);
      room.objects[o.id] = o;
    }
    const players = Object.keys(room.players);
    for (const d of spec.decks || []) {
      const deck = { ...base(d), kind: 'deck', name: str(d.name, 60) || 'Baralho', back: color(d.back, '#7a2e2e'), shared: true, order: [] };
      room.objects[deck.id] = deck;
      for (const card of (d.cards || []).slice(0, DECK_LIMIT)) {
        const c = { id: uid(), deckId: deck.id, ...cleanCard(card, room.code), where: 'deck', owner: null, faceUp: false, sceneId: null, x: 0, y: 0 };
        room.cards[c.id] = c;
        deck.order.push(c.id);
      }
      shuffle(deck.order);
      if (d.dealAll) for (let i = 0; i < d.dealAll; i++) for (const id of players) draw(room, deck, id, 1);
      if (d.flipFirst && deck.order.length) {
        const c = room.cards[deck.order.pop()];
        Object.assign(c, { where: 'table', owner: null, faceUp: true, sceneId: sc.id, ...inside(d.flipFirst), z: ++room.cardZ });
      }
    }
    if (spec.tableCards?.length) {
      // cartas soltas na mesa (as escrituras): ficam num baralho próprio, que começa vazio
      const deck = { id: uid(), sceneId: sc.id, x: num(spec.tableDeck?.x, 0, 0, sc.width), y: num(spec.tableDeck?.y, 0, 0, sc.height), kind: 'deck', name: str(spec.tableDeckName, 60) || 'Escrituras', back: '#5a4632', shared: true, order: [] };
      room.objects[deck.id] = deck;
      for (const card of spec.tableCards.slice(0, DECK_LIMIT)) {
        const c = { id: uid(), deckId: deck.id, ...cleanCard(card, room.code), where: 'table', owner: null, faceUp: card.faceUp !== false, sceneId: sc.id, ...inside(card), z: ++room.cardZ };
        room.cards[c.id] = c;
      }
    }
    for (const k of spec.counters || []) {
      const o = { ...base(k), kind: 'counter', name: str(k.name, 40) || 'Marcador', value: num(k.value, 0, -99999, 99999), color: color(k.color, '#c0392b'), shared: k.shared !== false };
      room.objects[o.id] = o;
    }
    for (const n of spec.notes || []) {
      const o = { ...base(n), kind: 'note', title: str(n.title, 60), text: str(n.text, 1000), color: color(n.color, '#f4e3a1'), vis: 'all', author: pid };
      room.objects[o.id] = o;
    }
  }

  return { normalizeObjects, viewObjects, moveObject, actions, addSetup };
}
