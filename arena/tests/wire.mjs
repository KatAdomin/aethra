// Como a página fala com o servidor: textos em JSON, fotos do mundo em bytes e a versão do protocolo em todo pedido de lugar.
import { PROTOCOL } from '../shared/config.js'; import { unpack } from '../shared/codec.js';
export const read = d => typeof d === 'string' ? JSON.parse(d) : d[0] === 123 ? JSON.parse(d) : unpack(d.buffer.slice(d.byteOffset, d.byteOffset + d.length));
let made = 0; const nick = n => { const s = String(n ?? '').replace(/[^\p{L}\p{N} _.\-]/gu, '').replace(/\s+/g, ' ').trim(); return s.length > 2 ? s : `${s || 'Teste'} ${++made}`; };
// chegar sem token é criar conta com nome e senha; os testes que só precisam de alguém no lobby continuam escrevendo 'hello'
export const write = m => JSON.stringify(m.t === 'join' ? { v: PROTOCOL, ...m } : m.t === 'hello' && !m.token && !m.bare ? { ...m, t: 'signup', name: nick(m.name), pass: 'senha-de-teste' } : m);
