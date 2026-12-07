// npcs.js — NPCs de todas as ilhas: missões, lojas, forja, viagens e moradores com rotinas
// (3.0: rotina de dia/noite, falas que mudam com a hora e o progresso, Lúmen na Ilha das Almas).
import * as THREE from './lib/three.module.min.js';
import { buildHumanoid, buildWeapon, optimizeRig } from './models.js';
import { QUESTS, ISLANDS, DUNGEONS } from './data.js';
import { calendarWindow as calendarWindowSafe } from './eco.js';
import { dampAngle, damp, disposeGeometries } from './utils.js';

function markerSprite(ch, color) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  x.font = 'bold 54px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 8; x.strokeStyle = '#3a2410'; x.strokeText(ch, 32, 34);
  x.fillStyle = color; x.fillText(ch, 32, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false }));
  s.scale.set(0.9, 0.9, 0.9);
  return s;
}
const MARK = {};

class NPC {
  constructor(mgr, def) {
    this.mgr = mgr; this.game = mgr.game; Object.assign(this, def);
    this.root = buildHumanoid(def.look);
    this.P = this.root.userData.parts;
    if (def.weapon) { const w = buildWeapon(def.weapon, def.weaponColor ?? 0xc0c8d0); this.P.weaponSocket.add(w); this.P.weaponSocket.rotation.x = def.weapon === 'staff' ? 0.1 : 1.3; }
    optimizeRig(this.root);
    const y = this.game.world.groundHeight(def.x, def.z);
    this.root.position.set(def.x, y, def.z);
    this.pos = this.root.position;
    this.baseFacing = this.facing = def.facing ?? 0;
    this.game.world.scene.add(this.root);
    if (!def.path) this.game.world.col.addCircle(def.x, def.z, 0.5);
    this.marker = new THREE.Group(); this.marker.position.y = 2.75; this.root.add(this.marker);
    this.t = Math.random() * 10; this.wp = 0;
    if (def.role !== 'villager') {
      this.game.world.addInteractable({ kind: 'npc', npc: this, pos: this.pos, radius: 3.0, label: () => `Falar com ${this.name}`, enabled: () => true, interact: () => this.game.ui.openDialog(this) });
      if (def.where) this.game.world.interactables[this.game.world.interactables.length - 1].enabled = () => !this.hidden;
    }
  }
  markerState() {
    const q = this.game.quests;
    for (const [id, d] of Object.entries(QUESTS)) if ((d.turnIn || d.giver) === this.id && q.ready(id)) return '?';
    for (const [id, d] of Object.entries(QUESTS)) if (d.giver === this.id && q.isAvailable(id)) return '!';
    return null;
  }
  update(dt, player) {
    this.t += dt;
    const P = this.P;
    if (this.where) { // 4.0: NPC da campanha que aparece/muda de lugar conforme o progresso
      const wp = this.where(this.game);
      this.hidden = !wp; this.root.visible = !!wp;
      if (!wp) return;
      if (Math.hypot(wp[0] - this.pos.x, wp[1] - this.pos.z) > 1) { this.pos.set(wp[0], this.game.world.groundHeight(wp[0], wp[1]), wp[1]); }
    }
    const dx = player.pos.x - this.pos.x, dz = player.pos.z - this.pos.z, d = Math.hypot(dx, dz);
    let moving = false;
    // Rotina 3.0: à noite os moradores voltam para casa (nightPos) e quem trabalha recolhe-se
    const night = (this.game.env?.night || 0) > 0.5;
    if (this.nightPos && this.path && night) {
      const [hx, hz] = this.nightPos, ex = hx - this.pos.x, ez = hz - this.pos.z, ed = Math.hypot(ex, ez);
      if (ed > 0.5) { const sp = this.speed || 1.6; this.pos.x += (ex / ed) * sp * dt; this.pos.z += (ez / ed) * sp * dt; this.facing = dampAngle(this.facing, Math.atan2(ex, ez), 6, dt); moving = true; this.pos.y = this.game.world.groundHeight(this.pos.x, this.pos.z); }
      this.root.visible = ed > 1.2; // entrou em casa
    } else if (this.path) { // morador andando
      this.root.visible = true;
      const [tx, tz] = this.path[this.wp];
      const ex = tx - this.pos.x, ez = tz - this.pos.z, ed = Math.hypot(ex, ez);
      if (this.pause > 0) this.pause -= dt;
      else if (d < 2.5) { /* para perto do jogador */ }
      else if (ed < 0.4) { this.wp = (this.wp + 1) % this.path.length; this.pause = 1 + Math.random() * 3; }
      else { const sp = this.speed || 1.6; this.pos.x += (ex / ed) * sp * dt; this.pos.z += (ez / ed) * sp * dt; this.facing = dampAngle(this.facing, Math.atan2(ex, ez), 6, dt); moving = true; this.pos.y = this.game.world.groundHeight(this.pos.x, this.pos.z); }
    }
    if (d < 6 && !moving) this.facing = dampAngle(this.facing, Math.atan2(dx, dz), 5, dt);
    else if (!moving && !this.path) this.facing = dampAngle(this.facing, this.baseFacing, 2, dt);
    this.root.rotation.y = this.facing;
    // animação
    const ph = this.t * (moving ? 7 : 1.6);
    if (moving) { const s = Math.sin(ph); P.legR.rotation.x = s * 0.5; P.legL.rotation.x = -s * 0.5; P.armR.rotation.x = -s * 0.4; P.armL.rotation.x = s * 0.4; }
    else {
      P.legR.rotation.x = damp(P.legR.rotation.x, 0, 8, dt); P.legL.rotation.x = damp(P.legL.rotation.x, 0, 8, dt);
      P.torso.rotation.x = Math.sin(ph) * 0.03; P.head.rotation.y = Math.sin(this.t * 0.4) * 0.25;
      P.armR.rotation.x = this.gesture && d < 6 ? -0.6 + Math.sin(this.t * 3) * 0.3 : 0.05;
      P.armL.rotation.x = 0.05; P.armR.rotation.z = -0.12; P.armL.rotation.z = 0.12;
    }
    // marcador de missão
    const m = this.markerState();
    if (m !== this._mark) {
      this.marker.clear();
      if (m) { const key = m; if (!MARK[key]) MARK[key] = markerSprite(m, m === '!' ? '#ffd23f' : '#7dff9a'); this.marker.add(MARK[key].clone()); }
      this._mark = m;
    }
    this.marker.position.y = 2.75 + Math.sin(this.t * 3) * 0.12;
  }

  // ---------------- DIÁLOGOS ----------------
  dialog() {
    const g = this.game, q = g.quests, opts = [];
    let text = this.greeting(g);
    if (this.nightLine && (g.env?.night || 0) > 0.5) text = this.nightLine + ' ' + text;
    g.events.emit('talkedTo', this.id);
    // entregas
    for (const [id, d] of Object.entries(QUESTS)) if ((d.turnIn || d.giver) === this.id && q.ready(id)) opts.push({ label: `Entregar: ${d.name}`, cls: 'quest', fn: () => { q.turnIn(id); return this.dialogText('obrigado'); } });
    // novas missões
    for (const [id, d] of Object.entries(QUESTS)) if (d.giver === this.id && q.isAvailable(id)) opts.push({ label: `Missão: ${d.name}`, cls: 'quest', fn: () => ({ text: d.text, sub: this.rewardText(d.reward), options: [{ label: 'Aceitar missão', cls: 'quest', fn: () => { q.accept(id); return { text: 'Conto com você. Volte quando terminar.', options: [] }; } }, { label: 'Agora não', fn: () => this.dialog() }] }) });
    // missões em andamento
    for (const [id, d] of Object.entries(QUESTS)) if ((d.turnIn || d.giver) === this.id && q.isActive(id) && !q.ready(id)) opts.push({ label: `Sobre: ${d.name}`, fn: () => ({ text: d.text + ' — ' + d.objectives.map((o, i) => q.objectiveText(id, i)).join(', '), options: [] }) });
    // 4.0: perguntas da campanha (escolhas gravadas pelo servidor; algumas mudam recompensas e falas)
    for (const [id, d] of Object.entries(QUESTS)) if (q.needsChoice?.(id, this.id)) opts.unshift({ label: `Responder: ${d.name}`, cls: 'quest', fn: () => ({ text: d.choice.q, options: d.choice.opts.map((o) => ({ label: o.label, cls: 'quest', fn: async () => { const ok = await q.choose(id, o.id); return ok ? { text: o.reply || 'Entendido.', sub: o.reward ? this.rewardText({ xp: 0, ...o.reward }).replace('0 XP · ', '').replace('Recompensa: 0 XP', '') : '', options: [] } : { text: 'Não foi possível registrar a resposta agora. Tente de novo.', options: [] }; } })) }) });
    for (const o of this.extra ? this.extra(g) : []) opts.push(o);
    return { text, options: opts };
  }
  rewardText(r) {
    const parts = [`${r.xp} XP`];
    if (r.gold) parts.push(`${r.gold} ouro`);
    if (r.skillPoints) parts.push(`${r.skillPoints} ponto de habilidade`);
    if (r.specPoints) parts.push(`${r.specPoints} ponto(s) de especialização`);
    if (r.items?.length) parts.push(r.items.map(([id, n]) => (n > 1 ? n + '× ' : '') + (this.game.ui.itemName?.(id) || id)).join(', '));
    return 'Recompensa: ' + parts.join(' · ');
  }
  dialogText(k) { return { text: k === 'obrigado' ? 'Excelente trabalho! A vila agradece.' : '...', options: [] }; }
}

// Nomes de todos os NPCs (para textos quando o NPC está em outra ilha)
import { NAMES44, ISLAND44, REGIONS44, defs44 } from './npcs44.js';
export const NPC_NAMES = { bram: 'Ancião Bram', lyra: 'Capitã Lyra', tessa: 'Mercadora Tessa', ivo: 'Pescador Ivo', maren: 'Barqueira Maren', oren: 'Explorador-Chefe Oren', sila: 'Herbalista Sila', dorn: 'Ferreiro Dorn', brask: 'Capitão Brask', tomas: 'Capataz Tomas', hilda: 'Mestra Hilda', ira: 'Alquimista Ira', aldren: 'Rei Aldren', elara: 'Capitã Elara', borin: 'Mestre Borin', selene: 'Selene, a Pesquisadora', tavin: 'Tavin, o Mercador', aria: 'Aria, Guardiã do Bosque', kael: 'Kael, o Explorador', veyra: 'Veyra' };
export const NPC_ISLAND = { bram: 'alvorecer', lyra: 'alvorecer', tessa: 'alvorecer', ivo: 'alvorecer', maren: 'brumas', oren: 'brumas', sila: 'brumas', dorn: 'brumas', brask: 'vulcao', tomas: 'vulcao', hilda: 'vulcao', ira: 'vulcao', sael: 'almas', lyra_lumen: 'almas', eron: 'almas', thoren: 'almas', maelis: 'almas', nym: 'almas', aldren: 'eldoria', elara: 'eldoria', borin: 'eldoria', selene: 'eldoria', tavin: 'eldoria', aria: 'eldoria', kael: 'eldoria', veyra: 'eldoria' };
Object.assign(NPC_NAMES, NAMES44); Object.assign(NPC_ISLAND, ISLAND44);

export class NPCManager {
  constructor(game) { this.game = game; this.list = []; this.layer = document.getElementById('label-layer'); this.v = new THREE.Vector3(); }
  clear() { for (const n of this.list) { n.root.parent?.remove(n.root); disposeGeometries(n.root); n.label?.remove(); } this.list = []; }
  loadRegion(region) {
    this.clear();
    if (region === 'alvorecer') this.loadAlvorecer();
    else if (region === 'brumas') this.loadBrumas();
    else if (region === 'vulcao') this.loadVulcao();
    else if (region === 'almas') this.loadAlmas();
    else if (region === 'eldoria') this.loadEldoria();
    else if (REGIONS44.includes(region)) this.load44(region);
    this.addFestival(region);
    for (const n of this.list) {
      if (n.role === 'villager') continue;
      const el = document.createElement('div'); el.className = 'npc-label'; el.textContent = n.name; this.layer.appendChild(el); n.label = el;
    }
  }
  // 4.6: o barqueiro de cada porto vende e reforma barcos; daqui também se zarpa ou se usa a viagem rápida
  travelOption(g) { return { label: 'Porto: barcos e viagens', cls: 'quest', fn: () => { g.ui.openPort(); return null; } }; }
  loadAlvorecer() {
    const game = this.game;
    const w = game.world;
    const [sx, sz] = w.shopPos; const sa = Math.atan2(0 - sx, 25 - sz);
    const [dx, dz] = w.dockPos;
    const defs = [
      { id: 'bram', name: 'Ancião Bram', role: 'intro', x: -3, z: 13.5, facing: 0.2, gesture: true,
        look: { skin: 0xe8b98a, hair: 0xdcdcdc, outfit: 0x5b4a8a, robe: true, beard: 0xeeeeee, hat: 'wizard', hatColor: 0x4a3a78, hairStyle: 1 }, weapon: 'staff', weaponColor: 0x9bffd8,
        greeting: (g) => g.state.flags.metBram ? 'Que as marés guiem seus passos, viajante.' : 'Ah, você despertou! O mar o trouxe até a nossa praia. Bem-vindo à Vila Alvorada, na Ilha do Alvorecer. Aqui ninguém nasce guerreiro ou mago — cada um escolhe seu próprio caminho.',
        extra: (g) => { g.state.flags.metBram = true; return [
          { label: 'Como sobrevivo aqui?', fn: () => ({ text: 'Lute com sua arma, esquive dos golpes e defenda-se no momento certo para um bloqueio perfeito. Ao subir de nível, distribua pontos entre Força, Agilidade, Vitalidade, Inteligência, Precisão e Espírito. Seu estilo nasce dessas escolhas — e das armas que carregar.', options: [] }) },
          { label: 'Fale sobre a ilha', fn: () => ({ text: 'A oeste fica a Floresta Sussurrante; ao norte, as montanhas e a Caverna Cristalina; a sudeste, as Ruínas de Velmor. Dizem que há segredos no alto do pico, numa clareira de fadas e numa ilhota além da costa.', options: [] }) },
        ]; } },
      { id: 'lyra', name: 'Capitã Lyra', role: 'quests', x: -9.5, z: 30.2, facing: Math.PI * 0.78,
        look: { skin: 0xf1c27d, hair: 0xb5451d, outfit: 0x6d7b8a, hairStyle: 3, cape: 0x9c2f2f, sleeve: 0x8a96a3 }, weapon: 'sword',
        greeting: () => 'Capitã Lyra, da guarda de Alvorada. Monstros rondam a ilha cada vez mais perto. Precisamos de alguém com coragem.',
        extra: () => [{ label: 'Alguma dica de combate?', fn: () => ({ text: 'Segure o ataque para um golpe pesado. Esquivar consome energia, mas te deixa intocável por um instante. E não enfrente o Guardião de Pedra antes do nível 6.', options: [] }) }] },
      { id: 'tessa', name: 'Mercadora Tessa', role: 'merchant', x: sx + Math.sin(sa) * 3.6, z: sz + Math.cos(sa) * 3.6, facing: sa,
        look: { skin: 0xd9a066, hair: 0x2b1d14, outfit: 0x2e9e6a, apron: 0xe8dcc0, hat: 'merchant', hatColor: 0x8a3a2a, hairStyle: 1 },
        greeting: () => 'Poções, armas e armaduras! E se trouxer minério e cristais, minha forja deixa seu equipamento muito mais forte.',
        extra: (g) => [
          { label: 'Comprar e vender', cls: 'shop', fn: () => { g.ui.openShop(); return null; } },
          { label: 'Forja: evoluir equipamento', cls: 'shop', fn: () => { g.ui.openForge(); return null; } },
        ] },
      { id: 'ivo', name: 'Pescador Ivo', role: 'travel', x: dx + 0.3, z: dz + 5, facing: Math.PI,
        look: { skin: 0xa86b3d, hair: 0x5a3825, outfit: 0x2f6fa3, beard: 0x5a3825, hairStyle: 0 },
        greeting: (g) => g.progression.level >= 9 ? 'As correntes acalmaram! Meu barco leva você à Ilha das Brumas — e, com experiência, até o Vulcão Rubro.' : 'Esse barco já cruzou o arquipélago inteiro. As correntes até as Brumas são perigosas: volte quando estiver no nível 9.',
        extra: (g) => [this.travelOption(g)] },
    ];
    for (const d of defs) this.list.push(new NPC(this, d));
    // moradores
    const villagers = [
      { id: 'marta', name: 'Marta', role: 'villager', x: 6, z: 18, look: { skin: 0xf6d3b3, hair: 0xe8c547, outfit: 0xd9822b, hairStyle: 1, skirt: 0x8a3a2a }, path: [[6, 18], [10, 30], [-4, 36], [-8, 20]], speed: 1.4 },
      { id: 'pip', name: 'Pip', role: 'villager', x: -5, z: 22, look: { skin: 0xd9a066, hair: 0x2b1d14, outfit: 0x7b4fa8, hairStyle: 2 }, path: [[-5, 22], [5, 22], [5, 30], [-5, 30]], speed: 2.6 },
      { id: 'guarda', name: 'Guarda', role: 'villager', x: 5, z: 50, look: { skin: 0xf1c27d, hair: 0x5a3825, outfit: 0x6d7b8a, hairStyle: 0 }, weapon: 'sword', path: [[3, 50], [3, 58], [-3, 58], [-3, 50]], speed: 1.2 },
    ];
    for (const d of villagers) { const n = new NPC(this, d); n.root.scale.setScalar(d.id === 'pip' ? 0.7 : 1); this.list.push(n); }
  }
  // ---------------- ILHA DAS BRUMAS ----------------
  loadBrumas() {
    const g0 = this.game, w = g0.world, [dx, dz] = w.dockPos;
    const defs = [
      { id: 'maren', name: 'Barqueira Maren', role: 'travel', x: dx - 2, z: dz - 4, facing: Math.PI,
        look: { skin: 0xd9a066, hair: 0x2f2f3a, outfit: 0x3f5f6a, hairStyle: 3, cape: 0x2f4f5a }, weapon: 'sword', weaponColor: 0x9fc7c9,
        greeting: () => 'A névoa engole os descuidados. Se quiser voltar ao Alvorecer, ou seguir para o Vulcão Rubro, meu barco está pronto.',
        extra: (g) => [this.travelOption(g), { label: 'Fale sobre a ilha', fn: () => ({ text: 'O Posto dos Exploradores é o único lugar seguro. A oeste, a Floresta Ancestral; ao sul do posto, o Pântano Sombrio e o Templo Submerso; a leste, o Lago Profundo, onde vive a Hidra. As Ruínas de Aeloria ficam no centro da ilha. Espectros só aparecem à noite.', options: [] }) }] },
      { id: 'oren', name: 'Explorador-Chefe Oren', role: 'quests', x: 10, z: 106, facing: 0,
        look: { skin: 0xf1c27d, hair: 0x8a6a4a, outfit: 0x4f6b5a, beard: 0x8a6a4a, hairStyle: 0, cape: 0x3a4a3a, hat: 'merchant', hatColor: 0x4a3a2a },
        greeting: () => 'Oren, chefe dos exploradores. Mapeamos esta ilha há anos e ainda não entendemos o que a névoa esconde.',
        extra: () => [{ label: 'Dicas para as Brumas', fn: () => ({ text: 'Aranhas saltam e prendem com teia; recue e ataque. Os Cavaleiros Afogados telegrafam uma onda — saia do círculo. À noite, os Espectros atacam à distância e se teleportam. E traga amigos para o Templo Submerso.', options: [] }) }] },
      { id: 'sila', name: 'Herbalista Sila', role: 'merchant', x: -6, z: 112, facing: 1.2,
        look: { skin: 0xf6d3b3, hair: 0x9bffd8, outfit: 0x5a7a4a, apron: 0xd8e8c0, hairStyle: 1, robe: true },
        greeting: () => 'Musgos, cogumelos e flores da névoa: tudo vira remédio no alambique. Posso vender suprimentos também.',
        extra: (g) => [{ label: 'Comprar e vender', cls: 'shop', fn: () => { g.ui.openShop(); return null; } }, { label: 'Usar o alambique (Alquimia)', cls: 'shop', fn: () => { g.ui.openCraft('alambique'); return null; } }] },
      { id: 'dorn', name: 'Ferreiro Dorn', role: 'merchant', x: 24, z: 114, facing: -1.4,
        look: { skin: 0xa86b3d, hair: 0x2b1d14, outfit: 0x4a4a52, apron: 0x6b4426, beard: 0x2b1d14, hairStyle: 0 }, weapon: 'axe',
        greeting: () => 'Prata da montanha e escamas do pântano fazem boas armaduras. Use minha bigorna ou deixe-me evoluir seu equipamento.',
        extra: (g) => [{ label: 'Forja: evoluir equipamento', cls: 'shop', fn: () => { g.ui.openForge(); return null; } }, { label: 'Usar a bigorna (Ferraria)', cls: 'shop', fn: () => { g.ui.openCraft('bigorna'); return null; } }] },
    ];
    for (const d of defs) this.list.push(new NPC(this, d));
    const villagers = [
      { id: 'b_vigia', name: 'Vigia', role: 'villager', x: 0, z: 100, look: { skin: 0xf1c27d, hair: 0x5a3825, outfit: 0x4f6b5a, hairStyle: 0 }, weapon: 'sword', path: [[0, 100], [20, 100], [20, 124], [0, 124]], speed: 1.3 },
      { id: 'b_cart', name: 'Cartógrafa', role: 'villager', x: 14, z: 118, look: { skin: 0xd9a066, hair: 0xb5651d, outfit: 0x7a6a4a, hairStyle: 3 }, path: [[14, 118], [8, 110], [4, 118]], speed: 1.1 },
    ];
    for (const d of villagers) this.list.push(new NPC(this, d));
  }
  // ---------------- ILHA DO VULCÃO RUBRO ----------------
  loadVulcao() {
    const g0 = this.game, w = g0.world, [dx, dz] = w.dockPos, [fx, fz] = w.forgePos;
    const defs = [
      { id: 'brask', name: 'Capitão Brask', role: 'travel', x: dx - 2, z: dz - 4, facing: Math.PI,
        look: { skin: 0xa86b3d, hair: 0x2b1d14, outfit: 0x6a3a2a, beard: 0x2b1d14, hairStyle: 2, cape: 0x4a2a1a }, weapon: 'axe',
        greeting: () => 'Bem-vindo a Cinzaforte! O calor aqui derrete os fracos. Quando quiser voltar, é só falar comigo.',
        extra: (g) => [this.travelOption(g), { label: 'Fale sobre a ilha', fn: () => ({ text: 'Ao norte fica a Cratera, onde dorme Ignarok, o Dragão Rubro. O Rio de Lava corta o oeste — não pise nele. As Minas Abandonadas ficam a leste e as Ruínas de Pyros a nordeste. Os Portões do Coração levam ao interior do vulcão.', options: [] }) }] },
      { id: 'tomas', name: 'Capataz Tomas', role: 'quests', x: 4, z: 100, facing: 0.3,
        look: { skin: 0xf1c27d, hair: 0x5a5a5a, outfit: 0x5a4a3a, beard: 0x6a6a6a, apron: 0x6b4426, hairStyle: 0 },
        greeting: () => 'Tomas. Cuido do que restou dos mineradores de Cinzaforte. Desde que o dragão acordou, nada mais é seguro.',
        extra: () => [{ label: 'Dicas para o Vulcão', fn: () => ({ text: 'Salamandras cospem fogo em cone — saia da frente delas. Diabretes voam e atacam de longe. O Colosso de Obsidiana racha ao meio e queima tudo ao redor. Para Ignarok, chame todo mundo que puder.', options: [] }) }] },
      { id: 'hilda', name: 'Mestra Hilda', role: 'merchant', x: fx + 2, z: fz + 7, facing: Math.PI,
        look: { skin: 0xd9a066, hair: 0xc0392b, outfit: 0x4a3a3a, apron: 0x3a2a1e, hairStyle: 3 }, weapon: 'axe', weaponColor: 0xffb347,
        greeting: () => 'A Grande Forja está sob meu comando. Obsidiana, rubis e um braço firme — é disso que as melhores armas nascem.',
        extra: (g) => [{ label: 'Comprar e vender', cls: 'shop', fn: () => { g.ui.openShop(); return null; } }, { label: 'Forja: evoluir equipamento', cls: 'shop', fn: () => { g.ui.openForge(); return null; } }, { label: 'Usar a bigorna (Ferraria)', cls: 'shop', fn: () => { g.ui.openCraft('bigorna'); return null; } }] },
      { id: 'ira', name: 'Alquimista Ira', role: 'merchant', x: 12, z: 106, facing: -0.8,
        look: { skin: 0xf6d3b3, hair: 0xe8c547, outfit: 0x7b4fa8, robe: true, hat: 'wizard', hatColor: 0x5a2a6a, hairStyle: 1 }, weapon: 'staff', weaponColor: 0xff7a2a,
        greeting: () => 'Flores de brasa e cinza viva: com elas faço elixires que nem o dragão aguenta.',
        extra: (g) => [{ label: 'Usar o alambique (Alquimia)', cls: 'shop', fn: () => { g.ui.openCraft('alambique'); return null; } }, { label: 'Usar a fogueira (Culinária)', cls: 'shop', fn: () => { g.ui.openCraft('fogueira'); return null; } }] },
    ];
    for (const d of defs) this.list.push(new NPC(this, d));
    const villagers = [
      { id: 'v_mineiro', name: 'Mineiro', role: 'villager', x: -8, z: 104, look: { skin: 0x9a7a6a, hair: 0x2a2a2a, outfit: 0x5a4a3a, beard: 0x3a3a3a, hairStyle: 0 }, path: [[-8, 104], [-16, 112], [6, 116], [8, 104]], speed: 1.2 },
      { id: 'v_aprendiz', name: 'Aprendiz', role: 'villager', x: -14, z: 102, look: { skin: 0xd9a066, hair: 0x2b1d14, outfit: 0x8a4a2a, hairStyle: 2 }, path: [[-14, 102], [-10, 108], [-16, 106]], speed: 1.6 },
    ];
    for (const d of villagers) this.list.push(new NPC(this, d));
  }
  // ---------------- ILHA DAS ALMAS PERDIDAS (3.0) ----------------
  loadAlmas() {
    const g0 = this.game, w = g0.world, [dx, dz] = w.dockPos;
    const spec = (g) => ({ label: 'Redefinir especializações', cls: 'shop', fn: () => {
      const cost = 500 + g.progression.level * 60;
      return { text: `Posso desfazer os caminhos que você escolheu (Combatente, Arcanista, Guardião). Custa ${cost} de ouro; os pontos voltam para você gastar de novo.`, options: [
        { label: `Redefinir (${cost} ouro)`, cls: 'quest', fn: () => { g.eco.run('respecNpc', {}, { key: 'respec' }); return null; } }, { label: 'Agora não', fn: () => null }] };
    } });
    const defs = [
      { id: 'sael', name: 'Barqueira Sael', role: 'travel', x: dx - 2, z: dz - 4, facing: Math.PI,
        look: { skin: 0xd9c0a8, hair: 0xdfe6ee, outfit: 0x3a5a7a, hairStyle: 1, cape: 0x2a3a5a }, weapon: 'staff', weaponColor: 0x9fe8ff, nightLine: 'As almas cantam mais alto à noite.',
        greeting: () => 'Poucos barcos chegam até aqui. Quando quiser voltar ao resto do arquipélago, é só pedir.',
        extra: (g) => [this.travelOption(g), { label: 'Fale sobre a ilha', fn: () => ({ text: 'Lúmen é a última vila acesa. Ao norte ficam as Ruínas de Eryndor e o Coração da Ilha; a oeste, a Floresta dos Antigos e o Cemitério dos Reis; a leste, o Lago das Almas e, mais adiante, o Abismo Cristalino. A Biblioteca e o Santuário de Aurelion ficam além do Coração. Ao anoitecer, a névoa sobe — fique perto das lanternas.', options: [] }) }] },
      { id: 'lyra_lumen', name: 'Lyra, Guardiã de Lúmen', role: 'quests', x: -4, z: 98, facing: 0.4, gesture: true,
        look: { skin: 0xf1d8c0, hair: 0xe8f4ff, outfit: 0xd8d0c0, hairStyle: 1, cape: 0x3a5a8a, robe: true }, weapon: 'staff', weaponColor: 0xffe8a0,
        greeting: (g) => g.quests.isComplete('q_a_aurelion') ? 'Sinto Aurelion em paz. A luz de Lúmen nunca brilhou tanto — graças a você.' : 'Lúmen guarda a luz que sobrou de Eryndor. Enquanto as lanternas queimarem, as almas não nos levam.',
        extra: () => [{ label: 'O que aconteceu com Eryndor?', fn: () => ({ text: 'Eryndor foi um reino que tentou prender as almas dos mortos no Coração da Ilha para nunca morrer. O cristal se partiu e as almas ficaram presas aqui, entre o sono e a vigília.', options: [] }) }] },
      { id: 'eron', name: 'Eron, o Arqueólogo', role: 'quests', x: 16, z: 90, facing: -0.6,
        look: { skin: 0xc8a080, hair: 0x5a4a3a, outfit: 0x7a6a4a, beard: 0x5a4a3a, hairStyle: 0, hat: 'merchant', hatColor: 0x6a5a3a }, nightLine: '(Eron lê à luz de uma lanterna.)',
        greeting: (g) => `Eron. Cada pedra desta ilha conta uma história. Você já registrou ${(g.x3?.lore || []).length} descobertas no seu diário.`,
        extra: (g) => [{ label: 'Onde procurar descobertas?', fn: () => ({ text: 'Inscrições, diários, estátuas e relíquias aparecem como um brilho azul no chão. O Diário (aba Descobertas) guarda tudo, e algumas relíquias rendem recompensas especiais.', options: [] }) }] },
      { id: 'thoren', name: 'Thoren, o Ferreiro', role: 'merchant', x: 30, z: 98, facing: -1.6,
        look: { skin: 0xa86b3d, hair: 0xdcdcdc, outfit: 0x4a4a52, apron: 0x6b4426, beard: 0xdcdcdc, hairStyle: 0 }, weapon: 'axe', weaponColor: 0x9fe8ff,
        greeting: () => 'Prata de Lúmen e cristal prismático. Com eles faço armas que cortam até espíritos.',
        extra: (g) => [{ label: 'Comprar e vender', cls: 'shop', fn: () => { g.ui.openShop(); return null; } }, { label: 'Forja: evoluir equipamento', cls: 'shop', fn: () => { g.ui.openForge(); return null; } }, { label: 'Usar a bigorna (Ferraria)', cls: 'shop', fn: () => { g.ui.openCraft('bigorna'); return null; } }] },
      { id: 'maelis', name: 'Maelis, a Mercadora', role: 'merchant', x: -16, z: 116, facing: 2.4,
        look: { skin: 0xf6d3b3, hair: 0x7b4fa8, outfit: 0x8a3a5a, hairStyle: 3, skirt: 0x5a2a3a }, nightLine: 'Já ia fechar a banca, mas para você eu abro.',
        greeting: () => 'Compro, vendo e conheço todos os preços do arquipélago. No Mercado (online) você vê o histórico de cada item.',
        extra: (g) => [{ label: 'Comprar e vender', cls: 'shop', fn: () => { g.ui.openShop(); return null; } }, { label: 'Mercado do Arquipélago (online)', cls: 'shop', fn: () => { g.ui.openPanel('social'); g.ui.socialTab = 'market'; g.ui.renderPanel(); return null; } }] },
      { id: 'nym', name: 'Nym, a Vidente', role: 'quests', x: -10, z: 88, facing: 0.8,
        look: { skin: 0xd8e8ff, hair: 0x9bffd8, outfit: 0x3a4a6a, hairStyle: 1, robe: true, hat: 'wizard', hatColor: 0x2a3a5a }, weapon: 'staff', weaponColor: 0x9bffd8,
        greeting: (g) => 'Eu ouço o que as almas sussurram. ' + (g.progression.specPoints?.() > 0 ? 'Você tem pontos de especialização esperando (aba Especializações).' : 'Os caminhos de Combatente, Arcanista e Guardião se abrem para quem é forte o bastante.'),
        extra: (g) => [spec(g), { label: 'Usar o Altar de Encantamento', cls: 'shop', fn: () => { g.ui.openCraft('altar_encanto'); return null; } }] },
    ];
    for (const d of defs) this.list.push(new NPC(this, d));
    const villagers = [
      { id: 'a_acendedor', name: 'Acendedor de Lanternas', role: 'villager', x: -10, z: 104, look: { skin: 0xd9c0a8, hair: 0x5a5a5a, outfit: 0x4a5a7a, hairStyle: 0 }, path: [[-10, 104], [10, 104], [14, 110], [0, 92], [-14, 98]], speed: 1.1, nightPos: [-20, 88] },
      { id: 'a_pescadora', name: 'Pescadora', role: 'villager', x: 6, z: 130, look: { skin: 0xc8a080, hair: 0x2b1d14, outfit: 0x2f6fa3, hairStyle: 3 }, path: [[6, 130], [2, 140], [8, 146], [6, 130]], speed: 1.2, nightPos: [12, 122] },
      { id: 'a_crianca', name: 'Criança', role: 'villager', x: 2, z: 108, look: { skin: 0xf1c27d, hair: 0xe8c547, outfit: 0xd9822b, hairStyle: 2 }, path: [[2, 108], [-6, 100], [6, 98], [8, 108]], speed: 2.4, nightPos: [20, 108] },
    ];
    for (const d of villagers) { const n = new NPC(this, d); if (d.id === 'a_crianca') n.root.scale.setScalar(0.7); this.list.push(n); }
  }
  // ---------------- CONTINENTE DE ELDORIA (4.0) ----------------
  loadEldoria() {
    const g0 = this.game, w = g0.world, [dx, dz] = w.dockPos || [4, 300];
    const ch = (g, id) => g.quests.choiceOf(id);
    const done = (g, id) => g.quests.isComplete(id);
    const shop = (g) => ({ label: 'Comprar e vender', cls: 'shop', fn: () => { g.ui.openShop(); return null; } });
    const defs = [
      { id: 'elara', name: 'Capitã Elara', role: 'travel', x: dx - 3, z: dz - 6, facing: Math.PI,
        look: { skin: 0xc8956a, hair: 0x8a3a2a, outfit: 0x3a5a8a, hairStyle: 3, cape: 0x8a2a2a }, weapon: 'sword', weaponColor: 0xd8dce4,
        greeting: (g) => !done(g, 'q_s03') ? 'Um barco do sul? Faz um século que isso não acontece. Sou Elara, capitã da guarda do porto. O que traz você a Eldoria?'
          : done(g, 'q_s20') ? 'Eldoria inteira fala de você. Se precisar de um barco, ele é seu.'
          : ch(g, 'q_s06') === 'poupar' ? 'O desertor que você poupou virou guia dos mercadores. Nem todo mundo merece uma segunda chance — ele mereceu.'
          : ch(g, 'q_s06') === 'prender' ? 'O desertor foi julgado em Arvend. A lei foi cumprida. Ainda assim… penso nos que ele deixou para trás.'
          : 'A estrada até Valedouro é segura de dia. À noite, os lobos descem dos campos.',
        extra: (g) => [this.travelOption(g), { label: 'Fale sobre Eldoria', fn: () => ({ text: 'Do porto, a estrada sobe para Valedouro, a capital. A leste ficam os Campos Dourados e a Estrada dos Mercadores, que vai até o Vale das Flores. No centro, a Fortaleza de Arvend. A oeste, o Lago Sereno, o Bosque das Fadas e a Floresta dos Gigantes. Ao norte, as Ruínas de Calther, a Torre do Horizonte, a Mina dos Anões e as Montanhas de Gelo. E além das montanhas… o Trono da Coroa Antiga.', options: [] }) }] },
      { id: 'aldren', name: 'Rei Aldren', role: 'quests', x: 0, z: 186, facing: 0, gesture: true,
        look: { skin: 0xe0b890, hair: 0xd8d8d8, outfit: 0x7a2a3a, beard: 0xd8d8d8, hairStyle: 0, cape: 0x5a1a2a, robe: true, hat: 'crown', hatColor: 0xffd36b }, weapon: 'sword', weaponColor: 0xffe08a,
        greeting: (g) => !done(g, 'q_s04') ? 'Sou Aldren, rei de Valedouro. Estrangeiros com o símbolo de Eryndor não aparecem todo dia.'
          : done(g, 'q_s20') ? 'O selo está fechado e Valedouro está de pé. Enquanto eu for rei, você terá um lugar nesta mesa.'
          : ch(g, 'q_s04') === 'carta' ? 'Veyra… Achei que ela tinha morrido com o resto da Ordem. Se ela escreveu a você, as coisas estão piores do que eu temia.'
          : 'Os Campos Dourados alimentam metade do continente. Se eles caírem, Eldoria cai junto.',
        extra: (g) => [{ label: 'O que é a Coroa Antiga?', fn: () => ({ text: 'Antes de Valedouro, Eldoria tinha um único rei e um único trono, no norte, além das montanhas. Quando o primeiro rei morreu, a coroa se partiu e o trono foi abandonado. Ninguém sabe por quê — os arquivos de Calther talvez saibam.', options: [] }) }] },
      { id: 'borin', name: 'Mestre Borin', role: 'merchant', x: -62, z: -160, facing: 0.6,
        look: { skin: 0xc8906a, hair: 0xa84a2a, outfit: 0x5a4a3a, apron: 0x6b4426, beard: 0xc85a2a, hairStyle: 0 }, weapon: 'axe', weaponColor: 0x8ab0c8,
        greeting: (g) => done(g, 'q_s15') ? 'A chave que forjei abriu o caminho do Trono. Os anões não esquecem quem ajuda a forja.' : 'Borin, mestre da Mina dos Anões. Minério Anão não se vende a qualquer um — mas armas e consertos, sim.',
        extra: (g) => [shop(g), { label: 'Forja: evoluir equipamento', cls: 'shop', fn: () => { g.ui.openForge(); return null; } }, { label: 'Usar a bigorna (Ferraria)', cls: 'shop', fn: () => { g.ui.openCraft('bigorna'); return null; } }] },
      { id: 'selene', name: 'Selene, a Pesquisadora', role: 'quests', x: 168, z: -88, facing: 2.6,
        look: { skin: 0xf0d0b8, hair: 0x2a2a3a, outfit: 0x5a4a8a, hairStyle: 1, robe: true, hat: 'merchant', hatColor: 0x3a2a5a }, weapon: 'staff', weaponColor: 0x7fd8ff, nightLine: '(Selene copia runas à luz de um cristal.)',
        greeting: (g) => ch(g, 'q_s10') === 'estudar' ? 'A seiva negra reage às runas de Calther como se as reconhecesse. Estou perto de entender.'
          : ch(g, 'q_s10') === 'destruir' ? 'Às vezes penso no que aquela seiva poderia ter me ensinado. Mas você talvez tenha razão.'
          : 'Selene. Estudo as Ruínas de Calther há onze anos. As gárgulas, infelizmente, não gostam de visitas.',
        extra: (g) => [{ label: 'Usar o alambique (Alquimia)', cls: 'shop', fn: () => { g.ui.openCraft('alambique'); return null; } }, { label: 'O que é Calther?', fn: () => ({ text: 'Uma cidade de arquivistas. Guardavam tudo: nomes, mapas, juramentos. As runas deles são parentes das runas de Eryndor — parentes próximos demais para ser coincidência.', options: [] }) }] },
      { id: 'tavin', name: 'Tavin, o Mercador', role: 'merchant', x: 8, z: 220, path: [[8, 220], [30, 184], [58, 124], [100, 86], [58, 124], [30, 184]], speed: 1.3,
        look: { skin: 0xd9a066, hair: 0x3a2a1a, outfit: 0xa86a2a, hairStyle: 0, hat: 'merchant', hatColor: 0x7a4a2a, beard: 0x3a2a1a }, nightPos: [18, 214],
        greeting: (g) => done(g, 'q_e_tavin') ? 'Graças a você, minhas carroças passam pela Estrada sem medo. Quer ver o que trouxe hoje?' : 'Tavin, mercador de tudo e de todos! Bem… de quase tudo. Os salteadores levaram metade da minha carga.',
        extra: (g) => [shop(g), { label: 'Mercado (online)', cls: 'shop', fn: () => { g.ui.openPanel('social'); g.ui.socialTab = 'market'; g.ui.renderPanel(); return null; } }] },
      { id: 'aria', name: 'Aria, Guardiã do Bosque', role: 'quests', x: -238, z: 66, facing: 1.2, gesture: true,
        look: { skin: 0xe8f0d8, hair: 0x9bff7a, outfit: 0x3a7a4a, hairStyle: 1, robe: true, cape: 0x2a5a3a }, weapon: 'staff', weaponColor: 0x9bff7a,
        greeting: (g) => done(g, 'q_s09') ? 'O Rei das Raízes descansa e as fadas voltam a brilhar, uma por uma. Obrigada.' : 'Silêncio, por favor. As fadas estão doentes, e a floresta inteira sente.',
        extra: () => [{ label: 'O que corrompe as fadas?', fn: () => ({ text: 'Uma sombra que sobe pelas raízes. Começou na Floresta dos Gigantes, no coração da árvore mais antiga. As fadas que bebem do orvalho dela perdem a cor — e depois a razão.', options: [] }) }] },
      { id: 'kael', name: 'Kael, o Explorador', role: 'quests', x: 14, z: 78, facing: -0.8,
        look: { skin: 0xb07a50, hair: 0x1a1a1a, outfit: 0x4a6a3a, hairStyle: 2, cape: 0x6a4a2a }, weapon: 'sword', weaponColor: 0xc0c8d0,
        greeting: (g) => done(g, 'q_e_kael2') ? 'Duas apostas, duas derrotas. Da próxima vez, escolho um desafio que eu consiga ganhar.' : 'Kael! Já subi em cada pico e entrei em cada caverna deste continente. Bom… quase todas. Aposta alguma coisa?',
        extra: () => [{ label: 'Dicas de exploração', fn: () => ({ text: 'O Pico do Primeiro Rei fica no ponto mais alto das Montanhas de Gelo. Há uma cachoeira escondida a noroeste do Lago Sereno e uma ponte antiga entre o Lago e Valedouro. E alguém abandonou um acampamento a leste dos Campos — com pressa.', options: [] }) }] },
      { id: 'veyra', name: 'Veyra', role: 'quests', x: 186, z: -118, facing: 0,
        where: (g) => (!done(g, 'q_s13') ? null : done(g, 'q_s17') ? [-204, -228] : [186, -118]),
        look: { skin: 0xe8d8e8, hair: 0x2a1a3a, outfit: 0x2a2a4a, hairStyle: 1, robe: true, cape: 0x5a2a7a, hat: 'wizard', hatColor: 0x2a1a3a }, weapon: 'staff', weaponColor: 0xc78bff,
        greeting: (g) => done(g, 'q_s20') ? (ch(g, 'q_s18') === 'fico' ? 'Você ficou até o fim. Eu não vou esquecer.' : 'O rei veio. Depois de tudo, ele veio. Obrigada por avisá-lo.')
          : ch(g, 'q_s14') === 'exigir' ? 'Contei ao rei o que sei. Ele não me perdoou — mas está ouvindo.'
          : 'Eu escrevi a carta. Sou a última da Ordem que selou o Primeiro Eco. E o selo está rachando.',
        extra: () => [{ label: 'O que é o Primeiro Eco?', fn: () => ({ text: 'A primeira coisa que existiu neste mundo — e a primeira a querer que nada mais existisse. Eryndor e Calther, juntas, a prenderam sob o Trono. Os chefes que despertam nas ilhas são ecos dela, vazando pelas rachaduras.', options: [] }) }] },
    ];
    for (const d of defs) this.list.push(new NPC(this, d));
    const villagers = [
      { id: 'e_guarda1', name: 'Guarda de Valedouro', role: 'villager', x: -12, z: 214, look: { skin: 0xd9a066, hair: 0x3a2a1a, outfit: 0x3a5a8a, hairStyle: 0 }, path: [[-12, 214], [12, 214], [12, 196], [-12, 196]], speed: 1.2, nightPos: [-20, 222] },
      { id: 'e_fazendeira', name: 'Fazendeira', role: 'villager', x: 112, z: 160, look: { skin: 0xc8a080, hair: 0xe8c547, outfit: 0x8a6a2a, hairStyle: 3 }, path: [[112, 160], [126, 172], [140, 160], [126, 150]], speed: 1.0, nightPos: [20, 200] },
      { id: 'e_crianca', name: 'Criança', role: 'villager', x: 4, z: 204, look: { skin: 0xf1c27d, hair: 0x5a3a1a, outfit: 0x2f8f6a, hairStyle: 2 }, path: [[4, 204], [-8, 200], [6, 194], [10, 206]], speed: 2.4, nightPos: [16, 212] },
      { id: 'e_minerador', name: 'Minerador Anão', role: 'villager', x: -74, z: -164, look: { skin: 0xc8906a, hair: 0x5a3a2a, outfit: 0x4a4a52, beard: 0x5a3a2a, hairStyle: 0 }, path: [[-74, -164], [-80, -176], [-66, -178]], speed: 1.0, nightPos: [-70, -172] },
    ];
    for (const d of villagers) { const n = new NPC(this, d); if (d.id === 'e_crianca' || d.id === 'e_minerador') n.root.scale.setScalar(d.id === 'e_crianca' ? 0.7 : 0.8); this.list.push(n); }
  }
  // 4.4: Marés Partidas, Sahrim, Aeris e Nexus (definições em npcs44.js)
  load44(region) {
    const { defs, villagers } = defs44(this, region);
    for (const d of defs) this.list.push(new NPC(this, d));
    for (const d of villagers) { const n = new NPC(this, d); if (/crianca/.test(d.id)) n.root.scale.setScalar(0.7); this.list.push(n); }
  }
  // Festival das Lanternas (evento de calendário, hora do servidor): Aya aparece no porto de cada ilha
  addFestival(region) {
    const g = this.game, w = g.world; if (!w || w.isDungeon || !w.dockPos) return;
    const [dx, dz] = w.dockPos;
    const d = { id: 'aya', name: 'Aya das Lanternas', role: 'festival', x: dx + 3, z: dz - 8, facing: Math.PI,
      look: { skin: 0xf6d3b3, hair: 0xff6a9a, outfit: 0xff9ac8, hairStyle: 1, hat: 'merchant', hatColor: 0xffc46b },
      greeting: (g2) => { const on = calendarWindowSafe('lanternas', g2.net?.serverNow?.() || Date.now()); return on.active ? 'O Festival das Lanternas começou! Acenda uma lanterna comigo e receba a bênção do arquipélago.' : `O próximo Festival das Lanternas começa em ${Math.max(1, Math.round((on.start - (g2.net?.serverNow?.() || Date.now())) / 60000))} min (horário do servidor).`; },
      extra: (g2) => [{ label: 'Acender uma lanterna', cls: 'quest', fn: () => { g2.eco.run('festival', {}, { key: 'festival' }); return null; } }] };
    const n = new NPC(this, d);
    n.festival = true;
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc46b }));
    lantern.position.set(0.5, 1.7, 0.3); n.root.add(lantern);
    this.list.push(n);
  }
  get(id) { return this.list.find((n) => n.id === id); }
  nameOf(id) { return this.get(id)?.name || NPC_NAMES[id] || id; }
  update(dt, player, camera) {
    const w = window.innerWidth, h = window.innerHeight;
    for (const n of this.list) {
      const d = Math.hypot(player.pos.x - n.pos.x, player.pos.z - n.pos.z);
      if (d < 90) n.update(dt, player);
      if (n.label) {
        if (d > 22 || n.hidden) { n.label.style.display = 'none'; continue; }
        const v = this.v.set(n.pos.x, n.pos.y + 2.35, n.pos.z).project(camera);
        if (v.z > 1) { n.label.style.display = 'none'; continue; }
        n.label.style.display = 'block';
        n.label.style.transform = `translate(${(v.x * 0.5 + 0.5) * w}px, ${(-v.y * 0.5 + 0.5) * h}px) translate(-50%,-100%)`;
      }
    }
  }
  hideLabels() { for (const n of this.list) if (n.label) n.label.style.display = 'none'; }
}
