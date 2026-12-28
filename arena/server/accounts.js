// Contas: identidade do jogador. Não há senha: o navegador guarda um segredo (token) e o servidor só o resumo dele.
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { FileStore } from './store.js';
import { CHARACTERS, CHARACTER_IDS } from '../shared/characters/index.js';

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', DAY = 86400e3, MAX = 50000, IDLE_DAYS = 90, PER_MINUTE = 120;
const digest = t => createHash('sha256').update(t).digest('hex');
export const cleanName = s => String(s ?? '').replace(/[^\p{L}\p{N} _.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16).trim() || 'Jogador';
export const validHero = id => typeof id === 'string' && Object.hasOwn(CHARACTERS, id);

export class Accounts {
  constructor(store = new FileStore('accounts')) {
    this.store = store; this.byToken = new Map(); this.made = []; const old = Date.now() - IDLE_DAYS * DAY;
    // conta criada só por abrir a página, que nunca jogou nem voltou, sai depois de 90 dias
    for (const a of [...store.values()]) if (!a.joins && a.seen < old) store.delete(a.id); else this.byToken.set(a.key, a);
  }
  find(token) { return typeof token === 'string' && token.length < 100 ? this.byToken.get(digest(token)) : undefined; }
  create({ name, hero }) {
    const now = Date.now(); this.made = this.made.filter(t => now - t < 60000); if (this.made.length >= PER_MINUTE || this.store.size >= MAX) return null; this.made.push(now);
    let id; do id = Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join(''); while (this.store.has(id));
    const token = randomBytes(24).toString('base64url'), a = { id, key: digest(token), name: cleanName(name), hero: validHero(hero) ? hero : CHARACTER_IDS[0], created: now, seen: now, joins: 0 };
    this.store.set(id, a); this.byToken.set(a.key, a); return { account: a, token };
  }
  update(a, { name, hero }) { if (name !== undefined) a.name = cleanName(name); if (validHero(hero)) a.hero = hero; this.store.touch(); }
  seen(a) { a.seen = Date.now(); this.store.touch(); }
  played(a) { a.joins++; this.store.touch(); }
  /** O que o próprio jogador recebe. Nunca inclui `key`. */
  own(a) { return { id: a.id, name: a.name, hero: a.hero, created: a.created, saved: this.store.durable }; }
  flush() { this.store.flush(); }
}
