// Foto do mundo em bytes: o que muda sempre (posições, vida, estado de quem recebe) vai em números de tamanho fixo e o resto,
// que varia de forma, em JSON. O mesmo arquivo serve ao servidor e ao navegador; mudar a ordem aqui pede subir PROTOCOL.
//   [me: tamanho u16 + bytes] [comum: tamanho u32 + bytes] [só desta pessoa: JSON, ou nada]
import { newMoveState } from './physics.js'; import { CHARACTER_IDS } from './characters/index.js';
const ST = Object.keys(newMoveState()), text = new TextEncoder(), read = new TextDecoder(), P = 30;                          // ST tem menos de 32 campos: um bit para cada
const i16 = v => Math.max(-32768, Math.min(32767, Math.round(v))), u16 = v => Math.max(0, Math.min(65535, Math.round(v)));

/** Parte igual para todos: s = Match.sharedSnapshot() mais o que for do momento (ev, r). */
export function packShared({ t, k, p, ...rest }) {
  if (!rest.e?.length) delete rest.e; if (!rest.ev?.length) delete rest.ev;
  const json = text.encode(JSON.stringify(rest)), out = new Uint8Array(5 + p.length * P + json.length), d = new DataView(out.buffer); d.setUint32(0, k); d.setUint8(4, p.length); let o = 5;
  for (const q of p) { d.setUint32(o, q[0]); for (let i = 1; i < 7; i++) d.setInt16(o + 2 + i * 2, i16(q[i] * 100)); d.setInt16(o + 16, i16(q[7] * 1000)); d.setInt16(o + 18, i16(q[8] * 1000)); d.setUint16(o + 20, u16(q[9])); d.setUint16(o + 22, u16(q[10])); d.setUint32(o + 24, q[11]); d.setUint8(o + 28, q[12]); d.setUint8(o + 29, q[13]); o += P; }
  out.set(json, o); return out;
}
/** Parte de uma pessoa só: Match.privateSnapshot(id). Quase tudo no estado do movimento é zero, então só vai o que não é. */
export function packMe(me) {
  if (!me) return new Uint8Array(0); const prize = me.prize ? text.encode(me.prize) : [], some = ST.filter(k => +me.st[k]); let mask = 0, o = 8; ST.forEach((k, i) => { if (+me.st[k]) mask |= 1 << i; });
  const out = new Uint8Array(30 + some.length * 4 + prize.length), d = new DataView(out.buffer); d.setUint32(0, me.q); d.setUint32(4, mask >>> 0); for (const k of some) { d.setFloat32(o, me.st[k]); o += 4; } for (const c of me.cd) { d.setUint16(o, u16(c * 100)); o += 2; } for (const v of [me.dead, me.stun, me.emp, me.rl]) { d.setUint16(o, u16(v * 100)); o += 2; }
  d.setUint8(o, CHARACTER_IDS.indexOf(me.nh) + 1); d.setUint8(o + 1, me.am); me.pk.forEach((v, i) => d.setUint8(o + 2 + i, v)); d.setUint8(o + 5, prize.length); out.set(prize, o + 6); return out;
}
/** Junta as partes em uma mensagem. extra: { ev, r } só desta pessoa. */
export function pack(shared, me, extra) {
  const x = extra ? text.encode(JSON.stringify(extra)) : new Uint8Array(0), out = new Uint8Array(6 + me.length + shared.length + x.length), d = new DataView(out.buffer);
  d.setUint16(0, me.length); out.set(me, 2); d.setUint32(2 + me.length, shared.length); out.set(shared, 6 + me.length); out.set(x, 6 + me.length + shared.length); return out;
}
/** Bytes -> a mesma forma que a simulação local entrega. */
export function unpack(buffer) {
  const all = new Uint8Array(buffer), d = new DataView(buffer), L = d.getUint16(0), at = 6 + L, N = d.getUint32(2 + L); let o = at + 5; const n = d.getUint8(at + 4), p = [];
  for (let i = 0; i < n; i++, o += P) { const q = [d.getUint32(o)]; for (let j = 1; j < 7; j++) q.push(d.getInt16(o + 2 + j * 2) / 100); q.push(d.getInt16(o + 16) / 1000, d.getInt16(o + 18) / 1000, d.getUint16(o + 20), d.getUint16(o + 22), d.getUint32(o + 24), d.getUint8(o + 28), d.getUint8(o + 29)); p.push(q); }
  const s = { t: 's', k: d.getUint32(at), p, e: [], ev: [], ...JSON.parse(read.decode(all.subarray(o, at + N))) }, end = at + N;
  if (end < all.length) { const x = JSON.parse(read.decode(all.subarray(end))); if (x.r) s.r = x.r; if (x.ev) s.ev = x.ev.concat(s.ev); }
  if (L) { o = 2; const me = s.me = { q: d.getUint32(o), st: {}, cd: [] }, mask = d.getUint32(o + 4); o += 8; ST.forEach((k, i) => { if (mask >>> i & 1) { me.st[k] = d.getFloat32(o); o += 4; } else me.st[k] = 0; }); for (let i = 0; i < 4; i++, o += 2) me.cd.push(d.getUint16(o) / 100); for (const k of ['dead', 'stun', 'emp', 'rl']) { me[k] = d.getUint16(o) / 100; o += 2; } me.nh = CHARACTER_IDS[d.getUint8(o) - 1] || null; me.am = d.getUint8(o + 1); me.pk = [2, 3, 4].map(i => d.getUint8(o + i)); const w = d.getUint8(o + 5); if (w) me.prize = read.decode(all.subarray(o + 6, o + 6 + w)); }
  return s;
}
