// Como a página fala com o servidor: textos em JSON, fotos do mundo em bytes e a versão do protocolo em todo pedido de lugar.
import { PROTOCOL } from '../shared/config.js'; import { unpack } from '../shared/codec.js';
export const read = d => typeof d === 'string' ? JSON.parse(d) : d[0] === 123 ? JSON.parse(d) : unpack(d.buffer.slice(d.byteOffset, d.byteOffset + d.length));
export const write = m => JSON.stringify(m.t === 'join' ? { v: PROTOCOL, ...m } : m);
