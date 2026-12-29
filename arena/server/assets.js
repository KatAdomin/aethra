// Modelos e imagens que faltarem na pasta do servidor são buscados no repositório, conferidos e guardados.
// Vale para o pacote leve, que sai sem eles, e para qualquer envio que tenha perdido arquivos no caminho.
// A lista (files.json) é criada por tools/pacote.sh e aponta para uma versão fixa. Sem ela, aqui não acontece nada.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
const wait = ms => new Promise(r => setTimeout(r, ms)), hash = b => createHash('sha256').update(b).digest('hex');
export class Assets {
  constructor(root, { list = path.join(root, 'server/files.json'), log = console.log, pause = 1000 } = {}) {
    this.root = root; this.log = log; this.pause = pause; this.from = []; this.files = new Map(); this.busy = new Map();
    try { const j = JSON.parse(fs.readFileSync(list, 'utf8')); this.from = j.from; for (const f of j.files) this.files.set(f.p, f); } catch { /* sem lista: todos os arquivos já vieram */ }
  }
  has(f) { try { return fs.statSync(path.join(this.root, f.p)).size === f.n; } catch { return false; } }
  /** Garante um arquivo. Quem pedir o mesmo ao mesmo tempo espera a mesma busca. Devolve true se ele está na pasta. */
  need(p, tries = 3) {
    const f = this.files.get(p); if (!f) return Promise.resolve(false); if (this.has(f)) return Promise.resolve(true); let w = this.busy.get(p);
    if (!w) { w = this.get(f, tries).then(() => true, e => { this.log(`Não consegui buscar ${p}: ${e.message}`); return false; }).finally(() => this.busy.delete(p)); this.busy.set(p, w); } return w;
  }
  async get(f, tries) {
    let why; for (let i = 0; i < tries; i++) try {
      if (i) await wait(this.pause * i); const r = await fetch(this.from[i % this.from.length] + f.p, { signal: AbortSignal.timeout(45000) }); if (!r.ok) throw new Error(`resposta ${r.status}`);
      const b = Buffer.from(await r.arrayBuffer()); if (hash(b) !== f.h) throw new Error('arquivo diferente do esperado');
      const to = path.join(this.root, f.p); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to + '.tmp', b); fs.renameSync(to + '.tmp', to); return;
    } catch (e) { why = e; }
    throw new Error(why?.cause?.code || why?.message);
  }
  /** Busca por trás tudo o que falta, quatro por vez, com o jogo já no ar. O que falhar é tentado de novo depois. */
  async fill(again = 60000) {
    const todo = [...this.files.values()].filter(f => !this.has(f)), all = todo.length; if (!all) return 0; this.log(`Buscando ${all} arquivos do jogo. Ele já pode ser aberto enquanto isso.`);
    let n = 0; const line = async () => { for (let f; (f = todo.shift());) if (await this.need(f.p, 6) && (++n % 10 === 0 || n === all)) this.log(`${n} de ${all}`); }; await Promise.all([line(), line(), line(), line()]);
    if (n < all && again) setTimeout(() => this.fill(again), again).unref(); return all - n;
  }
}
