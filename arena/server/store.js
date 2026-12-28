// Armazenamento em arquivo: um JSON regravado de forma atômica (arquivo temporário + troca de nome).
// A interface (get/set/delete/values/flush) é pequena de propósito, para trocar por um banco de dados sem mexer em quem usa.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data'));

export class FileStore {
  constructor(name, dir = DATA_DIR) {
    this.file = path.join(dir, `${name}.json`); this.map = new Map(); this.timer = null; this.dirty = false; this.durable = true;
    try { fs.mkdirSync(dir, { recursive: true }); fs.accessSync(dir, fs.constants.W_OK); } catch (e) { this.durable = false; console.error(`Sem permissão para gravar em ${dir}: os perfis duram só até o servidor reiniciar. (${e.code})`); }
    let raw = null; try { raw = fs.readFileSync(this.file, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    if (raw !== null) try { this.map = new Map(Object.entries(JSON.parse(raw))); } catch {
      const keep = `${this.file}.corrompido-${Date.now()}`; fs.renameSync(this.file, keep); console.error(`${this.file} estava ilegível e foi guardado como ${keep}.`);
    }
  }
  get(k) { return this.map.get(k); }
  has(k) { return this.map.has(k); }
  values() { return this.map.values(); }
  get size() { return this.map.size; }
  set(k, v) { this.map.set(k, v); this.touch(); }
  delete(k) { this.map.delete(k); this.touch(); }
  /** Agenda a gravação: várias mudanças seguidas viram uma só. */
  touch() { this.dirty = true; if (this.durable) this.timer ??= setTimeout(() => this.flush(), 1500); }
  flush() {
    clearTimeout(this.timer); this.timer = null; if (!this.dirty || !this.durable) return;
    try { fs.writeFileSync(`${this.file}.tmp`, JSON.stringify(Object.fromEntries(this.map)), { mode: 0o600 }); fs.renameSync(`${this.file}.tmp`, this.file); this.dirty = false; }
    catch (e) { console.error(`Não consegui gravar ${this.file}: ${e.message}`); this.timer = setTimeout(() => this.flush(), 15000); }
  }
}
