// Senhas: o servidor guarda só o resumo (scrypt, com um sal por conta), nunca a senha.
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const COST = { N: 16384, r: 8, p: 1 }, SIZE = 32, AT_ONCE = 2, LINE = 60;   // cada conta de resumo usa 16 MB por uns 50 ms: duas por vez cabem em uma hospedagem pequena
let busy = 0; const line = [];
const next = () => { busy--; line.shift()?.(); };
/** Resumo da senha, na fila. null: fila cheia. */
async function stir(pass, salt) {
  if (busy >= AT_ONCE) { if (line.length >= LINE) return null; await new Promise(r => line.push(r)); } busy++;
  try { return await new Promise((ok, no) => scrypt(pass.normalize('NFC'), salt, SIZE, COST, (e, k) => e ? no(e) : ok(k))); } finally { next(); }
}
/** { s, h } para guardar na conta, ou null se o servidor está cheio de pedidos. */
export async function seal(pass) { const s = randomBytes(16), h = await stir(pass, s); return h && { s: s.toString('base64'), h: h.toString('base64') }; }
const NOBODY = { s: randomBytes(16).toString('base64'), h: randomBytes(SIZE).toString('base64') };
/** Confere a senha: true, false ou null (fila cheia). Sem conta, gasta o mesmo tempo, para a demora não contar se o nome existe. */
export async function check(pass, lock) { const { s, h } = lock || NOBODY, k = await stir(pass, Buffer.from(s, 'base64')); return k && timingSafeEqual(k, Buffer.from(h, 'base64')) && !!lock; }

/** Freio de tentativas por conta: depois de 5 erros seguidos, cada novo erro dobra a espera, de 30 s até 15 min. Quem já está dentro não é afetado. */
export class Brake {
  constructor() { this.map = new Map(); }
  /** Segundos que faltam para poder tentar de novo. */
  wait(id, now = Date.now()) { const b = this.map.get(id); return b && b.until > now ? Math.ceil((b.until - now) / 1000) : 0; }
  miss(id, now = Date.now()) { const b = this.map.get(id) || { n: 0, until: 0, at: now }; if (now - b.at > 3600e3) b.n = 0; b.n++; b.at = now; if (b.n >= 5) b.until = now + Math.min(900, 30 * 2 ** (b.n - 5)) * 1000; this.map.set(id, b); if (this.map.size > 5000) for (const [k, x] of this.map) if (now - x.at > 3600e3) this.map.delete(k); }
  clear(id) { this.map.delete(id); }
}
